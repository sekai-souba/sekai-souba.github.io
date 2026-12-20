import {notice} from './board.ts'
import {catalog,figures,link,names,origin,state,clock as time,type Dataset,type Item} from './catalog.ts'
import {back,inside,md,plot,spans,type Points} from './chart.ts'
import {schedule} from './calendar.ts'
declare const __SERIES__:Record<string,Dataset>
const data=__SERIES__,main=document.querySelector<HTMLElement>('#list')!
const $=(q:string)=>document.querySelector<HTMLElement>(q)!
function tick(){$('#clock').textContent=time.format(Date.now())+' JST'}
tick();setInterval(tick,1000)
const compact=$('#compact'),full=$('#full')
let dense=false,expanded=false
function size(){
 document.body.classList.toggle('compact',dense||expanded)
 compact.setAttribute('aria-pressed',String(dense||expanded))
 compact.hidden=expanded
 full.setAttribute('aria-pressed',String(expanded))
 full.textContent=expanded?'✕ 戻る':'⛶ 全画面'
}
compact.onclick=()=>{dense=!dense;size()}
full.onclick=async()=>{
 expanded=!expanded;size()
 if(expanded){
  if(document.fullscreenEnabled){
   try{await document.documentElement.requestFullscreen()}
   catch{full.title='端末の制限によりコンパクト表示中'}
  }
  window.scrollTo(0,0)
 }else if(document.fullscreenElement)await document.exitFullscreen()
}
document.addEventListener('fullscreenchange',()=>{expanded=!!document.fullscreenElement;size()})
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.fullscreenElement){expanded=false;size()}})
function nav(){
 const view=document.body.dataset.view,here=view==='calendar'?'#calendar':view==='chart'?'':location.hash==='#bonds'?'#bonds':'#markets'
 document.querySelectorAll('header nav a').forEach(a=>{
  if(a.getAttribute('href')===here)a.setAttribute('aria-current','page')
  else a.removeAttribute('aria-current')
 })
}
nav()
window.addEventListener('hashchange',nav)
// ---- cards: every price, rate and yield goes through card(), so all of them read the same way
const end=Object.values(data).map(s=>Object.keys(s.rows).at(-1)!).sort().at(-1)!
let span=spans[0]
const redraw:(()=>void)[]=[]
const small=(a:string,b:string)=>'<small>'+a+'</small><small>'+b+'</small>'
// A series that starts inside the window says so instead of claiming the full period.
const period=(view:Points,move:(a:number,b:number)=>string)=>(view[0][0]>back(end,span.days-7)?md(view[0][0])+'から':span.name)+' '+move(view[0][1],view.at(-1)![1])
function card(o:Item){
 const f=figures(o),button=document.createElement('a')
 button.className='tile '+f.color
 button.href='#'+o.id
 button.title=o.title+'のチャートを開く　'+state(data[o.k])
 button.innerHTML='<span class="line"><b>'+o.title+'</b><small>'+o.tag+'</small></span><span class="line value">'+f.price+'<strong>'+f.pct+'</strong></span><span class="plot"></span><span class="line meta"></span><span class="line meta range"></span>'
 const [top,range]=button.querySelectorAll('.meta')
 function draw(){
  const from=back(end,span.days),view=inside(o.points,from,end),vs=view.map(p=>p[1])
  const rest=()=>{
   top.innerHTML=small(f.stamp,view.length?period(view,f.move):'')
   range.innerHTML=view.length?small('安 '+f.show(Math.min(...vs)),'高 '+f.show(Math.max(...vs))):small('記録なし','')
  }
  rest()
  button.querySelector('.plot')!.replaceWith(plot(view,from,end,i=>{if(i===null)rest();else range.innerHTML=small(view[i][0].replaceAll('-','/'),f.show(view[i][1]))}))
 }
 draw();redraw.push(draw)
 return button
}
function periods(){
 const box=document.createElement('div')
 box.id='span';box.setAttribute('role','group');box.setAttribute('aria-label','チャートの期間')
 for(const s of spans){
  const b=document.createElement('button')
  b.textContent=s.name;b.setAttribute('aria-pressed',String(s===span))
  b.onclick=()=>{span=s;for(const x of box.children)x.setAttribute('aria-pressed',String(x===b));redraw.forEach(f=>f())}
  box.append(b)
 }
 return box
}
function heading(title:string,note:string,cls='tiles'){
 const section=document.createElement('section')
 section.innerHTML='<div class="heading"><h2>'+title+'</h2><small>'+note+'</small></div><div class="'+cls+'"></div>'
 main.append(section)
 return section.lastElementChild!
}
const released=(k:string)=>{const m=data[k].released?.split('/');return m?m[2]+'/'+m[0].padStart(2,'0')+'/'+m[1].padStart(2,'0'):'日付不明'}
function dashboard(){
 main.insertAdjacentHTML('beforeend','<div class="heading intro"><h1>為替・金利・エネルギー</h1></div>')
 main.querySelector('.intro')!.append(periods())
 if(Object.values(data).some(s=>s.failed))main.insertAdjacentHTML('beforeend','<a class="warning" href="#sources">一部の更新に失敗しました。保存値の基準日と出典を確認 ↘</a>')
 const list=heading('ドル指数・エネルギー','押すと大きなチャートを表示。期間と日付軸は全項目共通、破線は期間の最初の値','tiles quotes')
 list.before(notice())
 list.parentElement!.firstElementChild!.classList.add('quotehead')
 const fx=heading('主要為替','前日比（前回公表値比）｜ ECB レートから換算','tiles six')
 const rates=heading('日米の国債利回り','前日比（前回公表値比）と変化幅（1 bp ＝ 0.01ポイント）','tiles six')
 rates.parentElement!.id='bonds'
 for(const o of catalog(data))({quotes:list,fx,rates})[o.group].append(card(o))
 curve()
 const source=heading('出典と更新状況','基準日は各提供元の記録日','sources')
 source.parentElement!.id='sources'
 source.innerHTML=Object.keys(data).map(k=>'<div><b>'+names[k]+'</b><span>'+origin(k)+'</span><time>'+(Object.keys(data[k].rows).at(-1)??'未取得')+'</time><span>'+state(data[k])+'</span></div>').join('')
 main.insertAdjacentHTML('beforeend',"<p>前回比、グラフ、ドル指数、為替の組み合わせは当サイトが各系列から計算しています。市場ごとに休日・時差があるため、現地の前営業日終値比と異なる場合があります。日米国債は利回りで、債券価格とは異なります。</p><p>為替・ドル指数　Source: European Central Bank（ECB）。<a target=\"_blank\" rel=\"noopener noreferrer\" href=\"https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html\">ユーロ参考レート ↗</a>をもとに当サイトが計算。参考レートは情報提供を目的としたもので、取引での利用は勧められていません。<br>日本国債　出典：財務省「国債金利情報」（<a target=\"_blank\" rel=\"noopener noreferrer\" href=\"https://www.mof.go.jp/jgbs/reference/interest_rate/index.htm\">mof.go.jp ↗</a>）を加工して作成（世界の相場）。<a target=\"_blank\" rel=\"noopener noreferrer\" href=\"https://www.digital.go.jp/resources/open_data/public_data_license_v1.0\">公共データ利用規約 第1.0版 ↗</a><br>米国債　Source: U.S. Department of the Treasury, <a target=\"_blank\" rel=\"noopener noreferrer\" href=\"https://home.treasury.gov/resource-center/data-chart-center/interest-rates\">Daily Treasury Par Yield Curve Rates ↗</a>、Board of Governors of the Federal Reserve System, <a target=\"_blank\" rel=\"noopener noreferrer\" href=\"https://www.federalreserve.gov/releases/h15/\">H.15 ↗</a>。当サイトが加工。<br>原油・天然ガス　Source: U.S. Energy Information Administration（原油 "+released('wti')+"、天然ガス "+released('natgas')+" 公表分）。</p><p>各機関が当サイトを推奨・承認するものではありません。</p>")
}

function curve(){
 const host=heading('イールドカーブ','満期別の国債利回り（%）','curve')
 host.parentElement!.className='yield'
 const years=data.jgb.codes
 const lines=['jgb','treasury'].map(k=>{
  const s=data[k],d=Object.keys(s.rows).at(-1)!
  return {k,d,values:years.map(y=>s.rows[d][s.codes.indexOf(y)])}
 })
 const all=lines.flatMap(l=>l.values),lo=Math.floor(Math.min(...all)),hi=Math.ceil(Math.max(...all))+0.2
 const x=(i:number)=>46+i*93,y=(n:number)=>184-164*(n-lo)/(hi-lo)
 host.innerHTML='<div class="legend">'+lines.map(l=>'<b class="'+l.k+'">'+names[l.k]+'　'+l.d+'</b>').join('')+'</div><svg viewBox="0 0 740 222" role="img" aria-label="1年から30年までの利回り比較">'+
 Array.from({length:Math.ceil(hi-lo)},(_,i)=>'<path d="M32 '+y(lo+i)+' h698" stroke="#24354a"/><text x="15" y="'+(y(lo+i)+4)+'">'+(lo+i)+'</text>').join('')+
 years.map((term,i)=>'<text x="'+x(i)+'" y="214">'+term.replace('Y','年')+'</text>').join('')+
 lines.map(({k,values})=>'<g class="'+k+'"><polyline points="'+values.map((v,i)=>x(i)+','+y(v)).join(' ')+'" stroke="currentColor" stroke-width="2.5" fill="none"/>'+values.map((v,i)=>'<circle cx="'+x(i)+'" cy="'+y(v)+'" r="4" fill="currentColor"/><text x="'+x(i)+'" y="'+(y(v)-10)+'">'+v.toFixed(3)+'</text>').join('')+'</g>').join('')+'</svg>'
}
dashboard()
schedule(main,false)
schedule(document.querySelector<HTMLElement>('#events')!,true)
if(location.hash==='#bonds')document.getElementById('bonds')?.scrollIntoView()
