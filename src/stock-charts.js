// The provider's own chart renders the data. No market-data API or quote storage.
const $=s=>document.querySelector(s)
const wall=$('#wall'),filter=$('#filter'),toolbar=$('#toolbar'),alertBox=$('#warning')
const normalize=s=>s.normalize('NFKC').toLowerCase().replace(/[\s・-]/gu,'')
const entries=[...wall.querySelectorAll('article')].map(card=>({
 card,code:card.dataset.code,chart:card.querySelector('.chart'),key:normalize(card.querySelector('h2').textContent)
}))
const active=new Map(),waiting=new Set()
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
 for(const option of ['sidebar','search','symbol-info','high-low','ask-bid','timeframes','range']){
  tag.setAttribute('data-show-'+option,'false')
 }
 chart.replaceChildren(tag)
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
