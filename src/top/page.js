// The written pages: their charts, the favourites button and the event filters.
import {find} from '../lib/catalog.mjs'
import {within} from '../lib/events.mjs'
import {add,setRange,large,soon} from './widgets.js'
import {countdowns} from './events.js'
import {slots} from './ads.js'
const $=q=>document.querySelector(q),all=q=>[...document.querySelectorAll(q)]
for(const card of all('.card')){const item=find(card.dataset.id);if(item.symbol)add(card.querySelector('.frame'),item)}
const range=r=>{for(const b of all('[data-range]'))b.setAttribute('aria-pressed',String(b.dataset.range===r));setRange(r)}
for(const b of all('[data-range]'))b.onclick=()=>range(b.dataset.range)
range('1D')
// Favourites are the same list as on the top page.
const load=()=>{try{return JSON.parse(localStorage.getItem('souba')??'{}')??{}}catch{return {}}},fav=()=>{const f=load().fav;return Array.isArray(f)?f:[]}
const stars=()=>{const f=fav();for(const b of all('.star')){const on=f.includes(b.closest('.card').dataset.id);b.setAttribute('aria-pressed',String(on));b.textContent=on?'★':'☆'}}
stars()
for(const b of all('.star'))b.onclick=()=>{const id=b.closest('.card').dataset.id,f=fav(),s=load();s.fav=f.includes(id)?f.filter(x=>x!==id):[...f,id];try{localStorage.setItem('souba',JSON.stringify(s))}catch{}stars()}
// The large chart. Other markets of the page can be put in it.
const big=$('#bigchart')
if(big){
 const show=(id,options={})=>{for(const b of all('[data-pick]'))b.setAttribute('aria-pressed',String(b.dataset.pick===id));large(big,find(id),options)}
 for(const b of all('[data-pick]'))b.onclick=()=>show(b.dataset.pick)
 soon(big,()=>show(big.dataset.id))
 for(const b of all('.big'))b.onclick=()=>{show(b.closest('.card').dataset.id);big.scrollIntoView({block:'center'})}
}else for(const b of all('.big'))b.hidden=true
// Two markets in one official widget, each with its own scale.
for(const box of all('[data-compare]'))soon(box,()=>{const [a,b]=box.dataset.compare.split(' ').map(find);large(box,a,{compareSymbols:[{symbol:b.symbol,position:'NewPriceScale'}]})})
// ---- the calendar page
const list=$('#events')
if(list){
 const pick={period:'all',country:'all',stars:'1',past:false}
 function filter(){
  const now=Date.now();let n=0
  for(const row of list.children){
   const e={day:row.dataset.day},show=within(e,pick.period,now)&&(pick.country==='all'||row.dataset.country===pick.country)&&Number(row.dataset.stars)>=Number(pick.stars)&&(pick.past||Number(row.dataset.at)>now)
   row.hidden=!show;if(show)n++
  }
  for(const b of all('[data-filter]')){const [k,v]=b.dataset.filter.split(':');b.setAttribute('aria-pressed',String(pick[k]===v))}
  $('#none').hidden=n>0;$('#number').textContent=n+'件'
 }
 for(const b of all('[data-filter]'))b.onclick=()=>{const [k,v]=b.dataset.filter.split(':');pick[k]=v;filter()}
 $('#past').onchange=e=>{pick.past=e.target.checked;filter()}
 filter();setInterval(filter,30000)
}
countdowns(list)
slots()
const clock=$('#clock'),time=new Intl.DateTimeFormat('ja-JP',{timeZone:'Asia/Tokyo',month:'numeric',day:'numeric',weekday:'short',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'})
const tick=()=>{if(!document.hidden)clock.textContent=time.format(Date.now())+' JST'};tick();setInterval(tick,1000)
