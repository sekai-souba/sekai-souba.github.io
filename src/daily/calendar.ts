type Calendar={checked:string,sources:Record<string,string>,events:[string,string,string][]}
declare const __CALENDAR__:Calendar
const {checked,sources,events}=__CALENDAR__,slash=(d:string)=>d.slice(0,10).replaceAll('-','/')
const items=events.map(([stamp,source,title])=>({
 stamp:stamp.replace('T',' ').replaceAll('-','/'),source,title,at:Date.parse(stamp+':00+09:00'),country:source==='総務省'?'日本':'米国'
}))
function countdown(delta:number){
 if(delta<=0)return '予定時刻経過'
 const sec=Math.ceil(delta/1000),d=Math.floor(sec/86400)
 return (d?d+'日 ':'')+[Math.floor(sec/3600)%24,Math.floor(sec/60)%60,sec%60].map(n=>String(n).padStart(2,'0')).join(':')
}
export function schedule(main:HTMLElement,calendar:boolean){
 const banner=document.createElement(calendar?'div':'a')
 banner.className='next'
 if(!calendar)banner.setAttribute('href','#calendar')
 main.prepend(banner)
 let region='すべて'
 const table=document.createElement('section')
 if(calendar){
  main.insertAdjacentHTML('beforeend','<div class="heading"><h1>経済指標カレンダー</h1><div id="filters"></div></div><p>日本時間（JST）・主要発表を抜粋 ｜ 予定は変更される場合があります。発表結果は各機関のリンクからご確認ください。</p>')
  main.append(table)
  main.insertAdjacentHTML('beforeend','<p>総務省統計局・米商務省経済分析局（BEA）・米労働統計局（BLS）の公表予定を日本時間に換算。'+slash(checked)+' 確認分。掲載は '+slash(events.at(-1)![0])+' まで。</p>')
  for(const label of ['すべて','日本','米国']){
    const b=document.createElement('button')
    b.textContent=label
    b.onclick=()=>{region=label;render()}
    main.querySelector('#filters')!.append(b)
  }
 }
 function render(){
  const now=Date.now()
  const matches=items.filter(e=>region==='すべて'||e.country===region)
  const next=matches.find(e=>e.at>now)
  banner.innerHTML=next?'<span>次の発表　'+next.country+'</span><b>'+next.title+'</b><small>'+next.stamp.slice(5)+' JST</small><strong>あと '+countdown(next.at-now)+'</strong>':'発表予定の更新待ち'
  if(!calendar)return
  main.querySelectorAll('#filters button').forEach(b=>b.setAttribute('aria-pressed',String(b.textContent===region)))
  const rows=matches.map(e=>'<div class="event'+(e.at<=now?' past':'')+'"><time>'+e.stamp+'</time><b>'+e.country+'</b><span>'+e.title+'</span><a href="'+sources[e.source]+'" target="_blank" rel="noopener noreferrer">'+e.source+' ↗</a><strong>'+countdown(e.at-now)+'</strong></div>')
  table.innerHTML='<div class="event labels"><span>発表予定（JST）</span><span>国</span><span>経済指標</span><span>出典</span><span>発表まで</span></div>'+rows.join('')
 }
 render()
 setInterval(()=>{
  const now=Date.now()
  const next=items.find(e=>(region==='すべて'||e.country===region)&&e.at>now)
  if(next?.title!==banner.querySelector('b')?.textContent){render();return}
  if(next)banner.querySelector('strong')!.textContent='あと '+countdown(next.at-now)
  const matches=items.filter(e=>region==='すべて'||e.country===region)
  table.querySelectorAll('.event strong').forEach((node,i)=>{node.textContent=countdown(matches[i].at-now)})
 },1000)
}
