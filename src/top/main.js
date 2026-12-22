// The top page: display modes, full screen, favourites, order, opening hours and the next economic releases.
import {groups,items,find,starter,featured,ranges} from '../lib/catalog.mjs'
import {add,remove,setRange,tidy,embed,large,el} from './widgets.js'
import {soon} from './soon.js'
import {strip} from './hours.js'
import {countdowns} from './events.js'
import {slots} from './ads.js'
const $=q=>document.querySelector(q),all=(q,from=document)=>[...from.querySelectorAll(q)],root=document.documentElement
// ---- what a visitor chose, kept in this browser only
const modes=['standard','compact','list','favorites'],known=list=>[...new Set(Array.isArray(list)?list:[])].filter(find)
function read(){
 let s={};try{s=JSON.parse(localStorage.getItem('souba')??'{}')??{};s.range??=localStorage.getItem('range')}catch{}
 const one=(v,list,or)=>list.includes(v)?v:or
 return {mode:one(s.mode,modes,'standard'),start:one(s.start,['last',...modes],'last'),range:one(s.range,ranges.map(r=>r[0]),'1D'),cols:one(s.cols,[0,1,2,3,4,5,6,7,8],0),size:one(s.size,['fit','s','m','l'],'fit'),
  list:Array.isArray(s.list)?known(s.list):[...starter],fav:known(s.fav),pick:one(s.pick,featured,featured[0]),chart:s.chart!==false}
}
const state=read()
function save(){try{localStorage.setItem('souba',JSON.stringify(state));$('#hint').textContent=''}catch{$('#hint').textContent='ブラウザの設定により保存できません'}}
// ---- cards
const boxes=(from,run)=>{for(const card of all('.card',from)){const item=find(card.dataset.id);if(item.symbol)run(card.querySelector('.frame'),item)}}
boxes($('#standard'),add)
const copy=id=>{const node=$('#board [data-id="'+id+'"]').cloneNode(true),box=node.querySelector('.frame');if(find(id).symbol)box.replaceChildren();return node}
function stars(){for(const b of all('.star')){const on=state.fav.includes(b.closest('.card').dataset.id);b.setAttribute('aria-pressed',String(on));b.textContent=on?'★':'☆'}}
document.addEventListener('click',e=>{
 const b=e.target.closest('button'),card=b?.closest('.card')
 if(b?.hasAttribute('data-close'))b.closest('dialog').close()
 if(!card)return
 const id=card.dataset.id
 if(b.classList.contains('big'))zoom(find(id))
 if(b.classList.contains('star')){state.fav=state.fav.includes(id)?state.fav.filter(x=>x!==id):[...state.fav,id];save();stars();if(view()==='favorites')render()}
})
function zoom(item){$('#zoomname').textContent=item.name;$('#zoom').showModal();large($('#zoom .frame'),item)}
$('#zoom').addEventListener('close',()=>$('#zoom .frame').replaceChildren())
for(const d of all('dialog'))d.addEventListener('click',e=>{if(e.target===d)d.close()})
// ---- one table whose figures change as prices arrive
const named=list=>list.map(i=>({name:i.symbol,displayName:i.name}))
function table(place,parts){
 const some=parts.filter(p=>p.symbols.length),lines=some.reduce((n,p)=>n+p.symbols.length,0)
 place.style.height=some.length?52+some.length*42+lines*42+'px':''
 if(some.length)embed(place,'市場の一覧','markets','market-quotes',{colorTheme:'dark',isTransparent:true,showSymbolLogo:true,symbolsGroups:some});else place.replaceChildren()
}
const split=list=>groups.map(g=>({name:g.title,symbols:named(list.filter(i=>i.group===g.id&&i.symbol))}))
// ---- modes
let mode=state.start==='last'?state.mode:state.start,full=false,shown=''
const view=()=>full&&mode==='standard'?'compact':mode
function layout(){
 const desk=$('#desk'),n=desk.querySelectorAll('.card').length
 root.dataset.size=state.size
 if(state.cols)root.style.setProperty('--cols',state.cols);else root.style.removeProperty('--cols')
 if(desk.hidden||!n)return
 const w=innerWidth,auto=w>=1200?6:w>=960?5:w>=700?4:w>=560?3:2,cols=state.cols||Math.min(auto,n<=2?n:n<=4&&w>=700?2:n<=6&&w>=560?3:auto),rows=Math.ceil(n/cols)
 const room=innerHeight-(desk.getBoundingClientRect().top+scrollY)-8,gap=6,fit=Math.floor((room-gap*(rows-1))/rows)
 desk.style.setProperty('--n',cols)
 desk.style.setProperty('--row',({s:140,m:190,l:280}[state.size]??Math.max(w<700?142:124,Math.min(fit,520)))+'px')
}
function render(){
 const v=view(),ids=v==='favorites'?state.fav:state.list,desk=$('#desk'),sheet=$('#sheet')
 root.dataset.mode=v;root.toggleAttribute('data-full',full)
 for(const b of all('#tools [data-mode]'))b.setAttribute('aria-pressed',String(b.dataset.mode===mode))
 $('#full').setAttribute('aria-pressed',String(full));$('#full').textContent=full?'✕ 全画面を終わる':'⛶ 全画面'
 $('#standard').hidden=v!=='standard';desk.hidden=v!=='compact'&&v!=='favorites';sheet.hidden=v!=='list'
 if(!desk.hidden){
  const old=new Map(all('.card',desk).map(c=>[c.dataset.id,c])),next=ids.map(id=>old.get(id)??copy(id))
  for(const [id,c] of old)if(!ids.includes(id))remove(c.querySelector('.frame'))
  if(next.length)desk.replaceChildren(...next);else desk.replaceChildren(empty(v))
  boxes(desk,(box,item)=>{if(!box.card)add(box,item)})
 }
 const key=v+ids.join()
 if(!sheet.hidden&&shown!==key){
  const list=ids.map(find)
  table(sheet.querySelector('.frame'),split(list))
  const own=list.filter(i=>!i.symbol);sheet.querySelector('.own').replaceChildren(...own.map(i=>copy(i.id)))
 }
 if(sheet.hidden&&shown)sheet.querySelector('.frame').replaceChildren()
 shown=sheet.hidden?'':key
 // Places are hidden outside the standard view, so a visitor who starts elsewhere gets them on coming back.
 stars();layout();tidy();slots()
}
function empty(v){
 const p=el('p','empty',v==='favorites'?'お気に入りはまだありません。チャートの右上の ☆ を押すと、ここに並びます。':'表示する銘柄がありません。'),b=el('button','','銘柄を選ぶ')
 b.onclick=()=>settings(v==='favorites'?'fav':'list');p.append(b);return p
}
function go(next){mode=next;state.mode=next;save();render()}
for(const b of all('#tools [data-mode]'))b.onclick=()=>{go(b.dataset.mode);history.replaceState(null,'',location.pathname);scrollTo(0,0)}
// Menu links such as /#fx or /#favorites. A section link shows the standard page without changing the saved mode.
function route(){
 const id=decodeURIComponent(location.hash.slice(1))
 if(modes.includes(id))return go(id)
 if(!id||!document.getElementById(id))return
 if(mode!=='standard'){mode='standard';render()}
 document.getElementById(id).scrollIntoView()
}
addEventListener('hashchange',route)
// ---- full screen. Where the browser has no such feature (iPhone), the page itself is reduced to the charts.
async function fullscreen(on){
 full=on;render();scrollTo(0,0)
 if(on&&root.requestFullscreen){try{await root.requestFullscreen({navigationUI:'hide'})}catch{note()}}else if(on)note()
 if(!on&&document.fullscreenElement)await document.exitFullscreen()
}
const note=()=>{$('#hint').textContent='この端末では、ブラウザの枠を残したまま広げています'}
$('#full').onclick=()=>fullscreen(!full)
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&full){full=false;$('#hint').textContent='';render()}else layout()})
addEventListener('keydown',e=>{if(e.key==='Escape'&&full&&!document.fullscreenElement&&!document.querySelector('dialog[open]')){$('#hint').textContent='';fullscreen(false)}})
addEventListener('resize',layout)
// ---- period
function period(r){state.range=r;for(const b of all('[data-range]'))b.setAttribute('aria-pressed',String(b.dataset.range===r));setRange(r)}
for(const b of all('[data-range]'))b.onclick=()=>{period(b.dataset.range);save()}
// ---- settings: which markets, and in which order
let editing='list'
function settings(which=view()==='favorites'?'fav':'list'){editing=which;$('#settings').showModal();requestAnimationFrame(()=>setTimeout(fill))}
$('#open').onclick=()=>settings()
for(const b of all('[data-edit]'))b.onclick=()=>{editing=b.dataset.edit;fill()}
for(const [id,key] of [['#s-start','start'],['#s-cols','cols'],['#s-size','size']]){$(id).value=String(state[key]);$(id).onchange=()=>{state[key]=key==='cols'?Number($(id).value):$(id).value;save();render()}}
function change(ids){state[editing]=ids;save();fill();render()}
function fill(focus){
 const ids=state[editing],list=$('#chosen')
 for(const b of all('[data-edit]'))b.setAttribute('aria-pressed',String(b.dataset.edit===editing))
 $('#count').textContent=ids.length+'件';$('#reset').hidden=editing==='fav'
 const move=(from,to)=>{const next=[...ids];next.splice(to,0,...next.splice(from,1));change(next)}
 list.replaceChildren(...ids.map((id,i)=>{
  const row=el('li'),name=el('span','',find(id).name);row.draggable=true;row.dataset.id=id;row.append(el('i','grip','⠿'),name)
  for(const [text,label,to,off] of [['↑','上へ',i-1,i===0],['↓','下へ',i+1,i===ids.length-1]]){const b=el('button','',text);b.setAttribute('aria-label',find(id).name+'を'+label);b.dataset.way=text;b.disabled=off;b.onclick=()=>{move(i,to);const r=$('#chosen [data-id="'+id+'"]');(r.querySelector('[data-way="'+text+'"]:enabled')??r.querySelector('button:enabled'))?.focus()};row.append(b)}
  const out=el('button','','外す');out.setAttribute('aria-label',find(id).name+'を外す');out.onclick=()=>change(ids.filter(x=>x!==id));row.append(out)
  row.ondragstart=e=>{e.dataTransfer.setData('text/plain',String(i));e.dataTransfer.effectAllowed='move';row.classList.add('held')}
  row.ondragend=()=>row.classList.remove('held')
  row.ondragover=e=>{e.preventDefault();row.classList.add('over')};row.ondragleave=()=>row.classList.remove('over')
  row.ondrop=e=>{e.preventDefault();const from=Number(e.dataTransfer.getData('text/plain'));if(Number.isInteger(from)&&ids[from]&&from!==i)move(from,i);else row.classList.remove('over')}
  return row
 }))
 $('#others').replaceChildren(...groups.map(g=>{
  const box=el('div','pick');box.append(el('h4','',g.title))
  for(const item of g.items){if(ids.includes(item.id))continue;const b=el('button','','＋ '+item.name);b.onclick=()=>change([...ids,item.id]);box.append(b)}
  return box
 }).filter(b=>b.children.length>1))
}
$('#reset').onclick=()=>change([...starter]);$('#clear').onclick=()=>change([])
// ---- the large daily chart, which can be folded away
const live=$('#live'),feature=id=>{state.pick=id;for(const b of all('[data-pick]'))b.setAttribute('aria-pressed',String(b.dataset.pick===id));large(live.querySelector('.frame'),find(id))}
for(const b of all('[data-pick]'))b.onclick=()=>{feature(b.dataset.pick);save()}
let drawn=false
const start=()=>{if(!drawn&&live.open){drawn=true;feature(state.pick)}}
live.open=state.chart
live.addEventListener('toggle',()=>{if(state.chart!==live.open){state.chart=live.open;save()}if(live.open)soon(live,start)})
for(const b of all('[data-pick]'))b.setAttribute('aria-pressed',String(b.dataset.pick===state.pick))
soon(live,start)
const quotes=()=>{const g=groups.find(x=>x.id===$('#pickgroup').value);table($('#quotes .frame'),split(g?g.items:starter.map(find)))}
soon($('#quotes'),()=>{quotes();$('#pickgroup').onchange=quotes})
// ----
period(state.range);render();route();strip();countdowns($('#calendar'))
const time=new Intl.DateTimeFormat('ja-JP',{timeZone:'Asia/Tokyo',month:'numeric',day:'numeric',weekday:'short',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'})
const tick=()=>{if(!document.hidden)for(const c of all('.clock'))c.textContent=time.format(Date.now())+' JST'};tick();setInterval(tick,1000)
