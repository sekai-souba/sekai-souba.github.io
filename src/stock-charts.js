// The provider's own chart renders the data. No market-data API or quote storage.
const $=s=>document.querySelector(s)
const wall=$('#wall'),filter=$('#filter'),toolbar=$('#toolbar'),alertBox=$('#warning')
const normalize=s=>s.normalize('NFKC').toLowerCase().replace(/[\s・-]/gu,'')
const entries=[...wall.querySelectorAll('article')].map(card=>({
 card,code:card.dataset.code,chart:card.querySelector('.chart'),key:normalize(card.querySelector('h2').textContent)
}))
const active=new Map(),waiting=new Set()
const boxes=[...document.querySelectorAll('[name=study]')],all=$('#all'),ma=$('#ma')
// Inputs of the provider's documented addIndicator(). The order is the order of the lower panels.
const studies={
 ma5:{type:'Sma',len:5,outColor:'#ffc65c'},
 ma25:{type:'Sma',len:25,outColor:'#77afff'},
 ma75:{type:'Sma',len:75,outColor:'#d995fa'},
 bb:{type:'Bb',length:20,mult:2,upperColor:'#9db2c4',middleColor:'#9db2c4',lowerColor:'#9db2c4',backgroundfillColor:'rgba(157,178,196,.1)'},
 volume:{type:'Volume',volColor1:'#26a69a',volColor2:'#ef5350',vol_smaColor:'rgba(0,0,0,0)'},
 rsi:{type:'Rsi',length:14,rsi_valueColor:'#6fd3ff'},
 // PPO with a 1-day fast line is the distance of the close from its 25-day EMA, in percent.
 bias:{type:'Ppo',fastLength:1,slowLength:25,signalLength:1,ppoColor:'#ff9f5a',signalColor:'#ff9f5a'}
}
const panels=['volume','rsi','bias'],applied=new WeakMap()
const chosen=()=>Object.keys(studies).filter(id=>boxes.some(b=>b.value===id&&b.checked))
const pause=ms=>new Promise(done=>setTimeout(done,ms))
async function draw(tag){
 const state=applied.get(tag)??{ids:[],shown:''}
 applied.set(tag,state)
 if(state.busy)return
 state.busy=true
 try{
  for(let i=0;i<150&&tag.isConnected&&!tag._chart?.addIndicator;i++)await pause(200)
  if(!tag.isConnected)return
  if(!tag._chart?.addIndicator){$('#nostudy').hidden=false;return}
  // A change made while drawing is picked up by the next round.
  while(tag.isConnected&&state.shown!==chosen().join()){
   const want=chosen()
   for(const id of state.ids)tag._chart.removeIndicator(id)
   state.ids=[]
   for(const id of want){
    const added=await tag._chart.addIndicator({...studies[id]})
    if(added===null)$('#nostudy').hidden=false
    else state.ids.push(added)
   }
   state.shown=want.join()
  }
 }catch{
  if(tag.isConnected)$('#nostudy').hidden=false
 }finally{state.busy=false}
}
function choose(){
 const on=chosen(),means=boxes.filter(b=>b.value.startsWith('ma'))
 const mark=(box,group)=>{const n=group.filter(b=>b.checked).length;box.checked=n===group.length;box.indeterminate=n>0&&n<group.length}
 mark(ma,means);mark(all,boxes)
 wall.style.setProperty('--panels',panels.filter(id=>on.includes(id)).length)
 for(const name of document.querySelectorAll('#names span'))name.hidden=!on.includes(name.dataset.for)
 $('#names').hidden=!panels.some(id=>on.includes(id))
 for(const chart of active.keys())draw(chart.firstElementChild)
}
const clock=new Intl.DateTimeFormat('ja-JP',{timeZone:'Asia/Tokyo',hour:'2-digit',minute:'2-digit',second:'2-digit'})
const tick=()=>{$('#clock').textContent=clock.format(new Date())+' JST'}
tick();setInterval(tick,1000)
let ready=false
function mount(chart){
 const tag=document.createElement('vunelix-advanced-chart')
 tag.dataset.symbol='TSE:'+chart.parentElement.dataset.code
 tag.dataset.period='1D'
 tag.dataset.chartType='candles'
 tag.dataset.theme='dark'
 tag.dataset.showToolbar=String(toolbar.checked)
 for(const option of ['sidebar','search','symbol-info','high-low','ask-bid','timeframes','range','indicator-labels']){
  tag.setAttribute('data-show-'+option,'false')
 }
 tag.dataset.enableCache='false'
 chart.replaceChildren(tag)
 draw(tag)
}
function flush(){
 if(!ready)return
 for(const chart of waiting){
  if(active.size>=48)break
  waiting.delete(chart)
  if(!chart.parentElement.hidden){mount(chart);active.set(chart,true)}
 }
}
const near=new IntersectionObserver(changes=>{
 for(const {target,isIntersecting} of changes){
  if(isIntersecting&&!target.parentElement.hidden){
   if(!active.has(target))waiting.add(target)
  }else{
   waiting.delete(target)
   if(active.delete(target))target.replaceChildren()
  }
 }
 flush()
},{rootMargin:'160px 0px'})
for(const {chart} of entries)near.observe(chart)
for(const button of document.querySelectorAll('[data-cols]'))button.onclick=()=>{
 wall.dataset.columns=button.dataset.cols
 for(const b of document.querySelectorAll('[data-cols]'))b.setAttribute('aria-pressed',String(b===button))
}
filter.oninput=()=>{
 let count=0
 const query=normalize(filter.value)
 for(const {card,key,chart} of entries){
  card.hidden=!key.includes(query)
  if(!card.hidden)count++
  else{
   waiting.delete(chart)
   if(active.delete(chart))chart.replaceChildren()
  }
 }
 $('output').textContent=count+' / '+entries.length+' 銘柄'
 $('#empty').hidden=count>0
 window.scrollTo(0,0)
}
toolbar.onchange=()=>{
 $('#help').hidden=!toolbar.checked
 for(const chart of active.keys())mount(chart)
}
for(const box of boxes)box.onchange=choose
ma.onchange=()=>{for(const b of boxes)if(b.value.startsWith('ma'))b.checked=ma.checked;choose()}
all.onchange=()=>{for(const b of boxes)b.checked=all.checked;choose()}
choose()
$('#retry').onclick=()=>location.reload()
const module=document.createElement('script')
module.type='module'
module.src='https://vunelix.com/assets/bundles/js/widgets/charts/vunelix-advanced-chart.js'
function failed(){if(!ready){alertBox.hidden=false;wall.hidden=true}}
module.onerror=failed
const deadline=setTimeout(failed,30000)
customElements.whenDefined('vunelix-advanced-chart').then(()=>{
 clearTimeout(deadline)
 ready=true;alertBox.hidden=true;wall.hidden=false
 flush()
})
document.head.append(module)
