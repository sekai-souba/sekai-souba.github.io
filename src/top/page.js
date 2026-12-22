// Every written page: the favourites button, the event filters, the clock and the places for advertisements.
// No TradingView code here. Pages with its charts load charts.js as well, and those pages carry no advertisement.
import {within} from '../lib/events.mjs'
import {countdowns} from './events.js'
import {slots} from './ads.js'
const $=q=>document.querySelector(q),all=q=>[...document.querySelectorAll(q)]
// Favourites are the same list as on the top page.
const load=()=>{try{return JSON.parse(localStorage.getItem('souba')??'{}')??{}}catch{return {}}},fav=()=>{const f=load().fav;return Array.isArray(f)?f:[]}
const stars=()=>{const f=fav();for(const b of all('.star')){const on=f.includes(b.closest('.card').dataset.id);b.setAttribute('aria-pressed',String(on));b.textContent=on?'★':'☆'}}
stars()
for(const b of all('.star'))b.onclick=()=>{const id=b.closest('.card').dataset.id,f=fav(),s=load();s.fav=f.includes(id)?f.filter(x=>x!==id):[...f,id];try{localStorage.setItem('souba',JSON.stringify(s))}catch{}stars()}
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
