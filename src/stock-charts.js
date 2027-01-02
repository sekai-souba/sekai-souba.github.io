// The provider's own chart renders the data. No market-data API or quote storage.
const $=s=>document.querySelector(s)
const wall=$('#wall'),filter=$('#filter'),toolbar=$('#toolbar'),alertBox=$('#warning')
const normalize=s=>s.normalize('NFKC').toLowerCase().replace(/[\s・-]/gu,'')
const entries=[...wall.querySelectorAll('article')].map(card=>({
 card,code:card.dataset.code,sector:card.dataset.sector,chart:card.querySelector('.chart'),key:normalize(card.querySelector('h2').textContent)
}))
// active: loaded charts, oldest first; the value says whether the chart is in view.
const active=new Map(),waiting=new Set()
const boxes=[...document.querySelectorAll('[name=study]')],all=$('#all'),ma=$('#ma')
const frames=[...document.querySelectorAll('[name=frame]')],sector=$('#sector'),grouped=$('#grouped')
const periods={
 '1D':{name:'日足',unit:'日',means:[5,25,75]},
 '1W':{name:'週足',unit:'週',means:[13,26,52]},
 '1M':{name:'月足',unit:'カ月',means:[12,24,60]}
}
const spans=()=>frames.filter(b=>b.checked).map(b=>b.value)
// Inputs of the provider's documented addIndicator(). The order is the order of the lower panels.
const studies=([short,middle,long])=>({
 ma5:{type:'Sma',len:short,outColor:'#ffc65c'},
 ma25:{type:'Sma',len:middle,outColor:'#77afff'},
 ma75:{type:'Sma',len:long,outColor:'#d995fa'},
 bb:{type:'Bb',length:20,mult:2,upperColor:'#9db2c4',middleColor:'#9db2c4',lowerColor:'#9db2c4',backgroundfillColor:'rgba(157,178,196,.1)'},
 volume:{type:'Volume',volColor1:'#26a69a',volColor2:'#ef5350',vol_smaColor:'rgba(0,0,0,0)'},
 rsi:{type:'Rsi',length:14,rsi_valueColor:'#6fd3ff'},
 // PPO with a fast line of one bar is the distance of the close from its EMA, in percent.
 bias:{type:'Ppo',fastLength:1,slowLength:middle,signalLength:1,ppoColor:'#ff9f5a',signalColor:'#ff9f5a'}
})
const panels=['volume','rsi','bias'],applied=new WeakMap()
const chosen=()=>boxes.filter(b=>b.checked).map(b=>b.value)
const pause=ms=>new Promise(done=>setTimeout(done,ms))
async function draw(tag){
 const state=applied.get(tag)??{ids:[],shown:''}
 applied.set(tag,state)
 if(state.busy)return
 state.busy=true
 const inputs=studies(periods[tag.dataset.period].means)
 try{
  for(let i=0;i<100&&tag.isConnected&&!tag._chart?.addIndicator;i++)await pause(200)
  if(!tag.isConnected)return
  if(!tag._chart){$('#refused').hidden=false;return}
  $('#refused').hidden=true
  if(!tag._chart?.addIndicator){$('#nostudy').hidden=false;return}
  // A change made while drawing is picked up by the next round.
  while(tag.isConnected&&state.shown!==chosen().join()){
   const want=chosen()
   for(const id of state.ids)tag._chart.removeIndicator(id)
   state.ids=[]
   for(const id of want){
    const added=await tag._chart.addIndicator({...inputs[id]})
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
 for(const chart of active.keys())for(const pane of chart.children)draw(pane.firstElementChild)
}
const clock=new Intl.DateTimeFormat('ja-JP',{timeZone:'Asia/Tokyo',hour:'2-digit',minute:'2-digit',second:'2-digit'})
// The day of the latest weekday 17:00 in Japan. It changes once a day, and not on Saturdays and Sundays.
const edition=()=>{
 const day=Math.floor((Date.now()+(9-17)*36e5)/864e5),week=(day+4)%7
 return week===6?day-1:week===0?day-2:day
}
let ready=false,settle,shown=edition()
function refresh(){
 // A page in the background waits until it is looked at.
 if(!ready||document.hidden||shown===edition())return
 shown=edition()
 dropUnseen()
 for(const chart of active.keys()){chart.replaceChildren();mount(chart)}
}
const tick=()=>{$('#clock').textContent=clock.format(new Date())+' JST';refresh()}
function add(chart,period){
 const pane=document.createElement('div')
 pane.className='pane'
 pane.dataset.period=period
 pane.dataset.label=periods[period].name
 const tag=document.createElement('vunelix-advanced-chart')
 tag.dataset.symbol='TSE:'+chart.parentElement.dataset.code
 tag.dataset.period=period
 tag.dataset.chartType='candles'
 tag.dataset.theme='dark'
 tag.dataset.showToolbar=String(toolbar.checked)
 for(const option of ['sidebar','search','symbol-info','high-low','ask-bid','timeframes','range','indicator-labels']){
  tag.setAttribute('data-show-'+option,'false')
 }
 tag.dataset.enableCache='false'
 pane.append(tag)
 // Keep the order of the boxes: a pane goes in front of the first longer period.
 const order=Object.keys(periods)
 chart.insertBefore(pane,[...chart.children].find(p=>order.indexOf(p.dataset.period)>order.indexOf(period))??null)
 draw(tag)
}
function mount(chart){
 const want=spans()
 for(const pane of [...chart.children])if(!want.includes(pane.dataset.period))pane.remove()
 for(const period of want)if(![...chart.children].some(p=>p.dataset.period===period))add(chart,period)
}
// Up to 48 stocks, and up to 96 charts when several periods are shown.
const room=()=>Math.min(48,Math.floor(96/spans().length))
function span(){
 const on=spans().map(p=>periods[p])
 wall.style.setProperty('--frames',on.length)
 wall.dataset.multi=String(on.length>1)
 $('#span').textContent=on.map(p=>p.name).join('・')
 const text=(id,words)=>{boxes.find(b=>b.value===id).nextElementSibling.textContent=words}
 const list=i=>on.map(p=>p.means[i]+p.unit).join('/')
 text('ma5',list(0));text('ma25',list(1));text('ma75',list(2));text('bias','乖離率 '+list(1)+'EMA')
}
function drop(chart){if(active.delete(chart))chart.replaceChildren()}
// Before a change that asks the provider again, let go of the charts out of view.
function dropUnseen(){for(const [chart,seen] of [...active])if(!seen)drop(chart)}
function flush(){
 if(!ready)return
 for(const chart of waiting){
  if(active.size>=room()){
   const old=[...active.keys()].find(c=>!active.get(c))
   if(!old)break
   drop(old)
  }
  waiting.delete(chart)
  if(!chart.parentElement.hidden){mount(chart);active.set(chart,true)}
 }
}
const near=new IntersectionObserver(changes=>{
 for(const {target,isIntersecting} of changes){
  if(isIntersecting&&!target.parentElement.hidden){
   if(active.delete(target))active.set(target,true)
   else waiting.add(target)
  }else{
   // Keep the chart, so that scrolling back does not ask the provider again.
   waiting.delete(target)
   if(active.has(target))active.set(target,false)
  }
 }
 // Load only where scrolling stops, to keep requests to the provider low.
 clearTimeout(settle)
 settle=setTimeout(flush,200)
},{rootMargin:'160px 0px'})
function observe(){
 // Charts that stay in view are not reported again, so start over after every change of the layout.
 near.disconnect();waiting.clear()
 for(const {chart} of entries)near.observe(chart)
}
observe()
for(const box of frames)box.onchange=()=>{
 if(!spans().length)box.checked=true
 span()
 dropUnseen()
 const keep=room()
 for(const chart of [...active.keys()].slice(keep)){drop(chart)}
 for(const chart of active.keys())mount(chart)
 observe()
}
const sections=[...sector.options].slice(1).map(({value})=>{
 const section=document.createElement('section')
 section.className='sector'
 section.dataset.name=value
 section.append(document.createElement('h2'))
 return section
})
function arrange(){
 near.disconnect();waiting.clear()
 for(const chart of active.keys())chart.replaceChildren()
 active.clear()
 for(const section of sections)section.append(...entries.filter(e=>e.sector===section.dataset.name).map(e=>e.card))
 if(grouped.checked)wall.replaceChildren(...sections)
 else wall.replaceChildren(...entries.map(e=>e.card))
 show()
 observe()
}
for(const button of document.querySelectorAll('[data-cols]'))button.onclick=()=>{
 wall.dataset.columns=button.dataset.cols
 for(const b of document.querySelectorAll('[data-cols]'))b.setAttribute('aria-pressed',String(b===button))
}
function show(){
 let count=0
 const groups={}
 const query=normalize(filter.value)
 for(const {card,key,chart,sector:name} of entries){
  card.hidden=!key.includes(query)||!!sector.value&&sector.value!==name
  if(!card.hidden){count++;groups[name]=(groups[name]??0)+1}
  else{
   waiting.delete(chart)
   drop(chart)
  }
 }
 for(const section of sections){
  const n=groups[section.dataset.name]??0
  section.hidden=!n
  section.style.setProperty('--n',n||1)
  section.firstElementChild.textContent=section.dataset.name+'　'+n+'銘柄'
 }
 $('output').textContent=count+' / '+entries.length+' 銘柄'
 $('#empty').hidden=count>0
}
filter.oninput=sector.onchange=()=>{show();window.scrollTo(0,0)}
grouped.onchange=()=>{arrange();window.scrollTo(0,0)}
toolbar.onchange=()=>{
 $('#help').hidden=!toolbar.checked
 dropUnseen()
 for(const chart of active.keys()){chart.replaceChildren();mount(chart)}
}
for(const box of boxes)box.onchange=choose
ma.onchange=()=>{for(const b of boxes)if(b.value.startsWith('ma'))b.checked=ma.checked;choose()}
all.onchange=()=>{for(const b of boxes)b.checked=all.checked;choose()}
// A reload may bring back earlier choices.
span();choose();if(grouped.checked)arrange();else show()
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
tick();setInterval(tick,1000)
