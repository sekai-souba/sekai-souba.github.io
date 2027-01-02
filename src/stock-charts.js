import {readDaily,series,firstDay} from './lib/stock-bars.mjs'

const $=s=>document.querySelector(s)
const fmt=new Intl.NumberFormat('ja-JP',{maximumFractionDigits:4}).format
const clock=new Intl.DateTimeFormat('ja-JP',{timeZone:'Asia/Tokyo',hour:'2-digit',minute:'2-digit',second:'2-digit'})
const tick=()=>{$('#clock').textContent=clock.format(new Date())+' JST'}
tick();setInterval(tick,1000)
const wall=$('#wall'),picker=$('#file'),viewer=$('#viewer'),active=new Set(),charts=new WeakMap()
let items=[],days=[],start=0,months=4,request=0
const studies=$('#studies'),show={},maKeys=['ma5','ma25','ma75']
function settings(){
 for(const input of studies.querySelectorAll('input'))show[input.id]=input.checked
 for(const key of maKeys){
  $('#'+key).disabled=!show.ma
  show[key]=show.ma&&show[key]
 }
 $('#volumeUnit').hidden=!show.volume
 wall.dataset.panels=String(Number(show.rsi)+Number(show.bias))
 for(const canvas of active)paint(canvas)
}
studies.onchange=settings
const follow=new IntersectionObserver(entries=>{
 for(const {target,isIntersecting} of entries){
  if(!target.isConnected)continue
  if(isIntersecting){active.add(target);paint(target)}
  else{active.delete(target);target.width=target.height=1}
 }
},{rootMargin:'400px'})
const resize=new ResizeObserver(entries=>{
 for(const {target} of entries)if(active.has(target))paint(target)
})
function paint(canvas,pointer){
 const {bars,means,bands,rsi,bias,detail,values}=charts.get(canvas)
 const w=canvas.clientWidth,h=canvas.clientHeight
 if(!w||!h)return
 const scale=Math.min(2,window.devicePixelRatio||1)
 canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale)
 const g=canvas.getContext('2d')
 g.scale(scale,scale)
 g.font='10px Arial'
 const view=bars.slice(start).filter(Boolean)
 const end=days.length-1
 if(!view.length){
  g.fillStyle='#9bacbf';g.fillText('期間内の日足なし',6,h/2)
  return
 }
 const averages=[]
 for(let i=start;i<=end;i++){
  for(const [k,key] of maKeys.entries())if(show[key]&&means[i][k]!=null)averages.push(means[i][k])
  if(show.bb&&bands[i])averages.push(bands[i][0],bands[i][2])
 }
 const hi=Math.max(...view.map(b=>b[1]),...averages),lo=Math.min(...view.map(b=>b[2]),...averages)
 const maxVol=Math.max(...view.map(b=>b[4]??0))
 const right=w-Math.max(30,Math.ceil(g.measureText(fmt(hi)).width)+7)
 const step=(right-4)/(days.length-start),axis=h-18
 const bottom=axis-54*Number(wall.dataset.panels),base=bottom-(show.volume?(bottom+18)*.2:0)
 const x=i=>3+(i-start+.5)*step,y=v=>hi===lo?base/2:9+(hi-v)*(base-18)/(hi-lo)
 function line(x1,y1,x2,y2,color){
  g.beginPath();g.strokeStyle=color;g.lineWidth=.8;g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke()
 }
 g.textAlign='right';g.fillStyle='#aabbce'
 for(const value of new Set([lo,(hi+lo)/2,hi])){
  line(0,y(value),right,y(value),'#27394d')
  g.fillText(fmt(+value.toFixed(2)),w,y(value)+3,w-right-2)
 }
 if(show.volume)line(0,base,right,base,'#32465a')
 g.textAlign='left'
 let previous=-100
 for(let i=start;i<=end;i++){
  const u=x(i)
  if((i===start||days[i].slice(0,7)!==days[i-1].slice(0,7))&&u-previous>45&&u<right-16){
   line(u,4,u,axis,'#233449');g.fillStyle='#aabbce'
   g.fillText(days[i].slice(2,7).replace('-','/'),Math.max(0,u-8),h-4);previous=u
  }
  if(!bars[i])continue
  const [o,high,low,c,v]=bars[i],color=c>=o?'#52e2ba':'#ff8294',body=Math.max(.75,Math.min(13,step*.72))
  line(u,y(high),u,y(low),color)
  g.fillStyle=color;g.fillRect(u-body/2,y(Math.max(o,c)),body,Math.max(1,Math.abs(y(o)-y(c))))
  if(show.volume&&v>0){g.fillStyle=color+'88';g.fillRect(u-body/2,bottom,body,-(bottom-base-4)*v/maxVol)}
 }
 function curve(value,project,color){
  g.beginPath();g.strokeStyle=color;g.lineWidth=1.15
  let next=false
  for(let i=start;i<=end;i++){
   const n=value(i)
   if(n==null){next=false;continue}
   if(next)g.lineTo(x(i),project(n));else g.moveTo(x(i),project(n))
   next=true
  }
  g.stroke()
 }
 if(show.bb){
  for(const k of [0,2])curve(i=>bands[i]?.[k],y,'#72dfedba')
  g.setLineDash([3,3]);curve(i=>bands[i]?.[1],y,'#72dfed');g.setLineDash([])
 }
 for(const [k,color] of ['#ffd077','#67b4ff','#d1a3ff'].entries()){
  if(show[maKeys[k]])curve(i=>means[i][k],y,color)
 }
 const index=pointer===undefined?end:Math.min(end,Math.max(start,Math.floor((pointer-3)/step)+start))
 let top=bottom
 function panel(points,min,max,ticks,color,label,unit){
  const project=n=>top+49-34*(n-min)/(max-min)
  line(0,top+2,w,top+2,'#32465a')
  g.fillStyle=color;g.textAlign='left'
  const v=points[index]
  g.fillText(label+'  '+(v===null?'—':(unit&&v>0?'+':'')+v.toFixed(unit?2:1)+unit),1,top+13)
  g.textAlign='right';g.fillStyle='#aabbce'
  for(const tick of ticks){
   line(0,project(tick),right,project(tick),'#405469')
   g.fillText(tick+unit,w,project(tick)+3,w-right-1)
  }
  curve(i=>points[i],project,color)
  if(v!==null){
   g.fillStyle=color;g.beginPath();g.arc(x(index),project(v),1.7,0,Math.PI*2);g.fill()
  }
  top+=54
 }
 if(show.rsi)panel(rsi,0,100,[30,70],'#e3adff','RSI 14','')
 if(show.bias){
  const limit=Math.max(1,Math.ceil(Math.max(...bias.slice(start).map(n=>Math.abs(n??0)))))
  panel(bias,-limit,limit,[-limit,0,limit],'#ffc080','25日乖離率','%')
 }
 if(pointer!==undefined)line(x(index),0,x(index),axis,'#edf4fcaa')
 const b=bars[index]
 const labels=['始','高','安','終']
 if(show.volume)labels.push('出来高')
 const overlays=[]
 if(show.bb)overlays.push('BB '+(bands[index]?bands[index].map(v=>fmt(+v.toFixed(2))).join(' / '):'—'))
 for(const [k,key] of maKeys.entries()){
  if(show[key])overlays.push(key.toUpperCase()+' '+(means[index][k]==null?'—':fmt(+means[index][k].toFixed(2))))
 }
 values.textContent=overlays.join('　')
 detail.textContent=days[index]+'　'+(b?labels.map((s,j)=>s+' '+(b[j]===null?'—':fmt(b[j]))).join('  '):'日足なし')
}
function detach(){
 follow.disconnect();resize.disconnect();active.clear();wall.replaceChildren()
}
function render(){
 detach()
 start=firstDay(days,months)
 $('#period').textContent=days[start]+' 〜 '+days.at(-1)+'（取引日・日本時間）'
 const filter=$('#filter').value.trim().normalize('NFKC').toLowerCase()
 const shown=items.filter(s=>s.key.includes(filter))
 $('#count').textContent=shown.length+' / '+items.length+' 銘柄'
 $('#empty').hidden=!!shown.length
 const cards=document.createDocumentFragment()
 for(const item of shown){
  const {code,name,sector,bars,jumps,splits}=item
  const card=$('#card').content.firstElementChild.cloneNode(true),get=s=>card.querySelector(s)
  get('strong').textContent=code
  get('h2').textContent=name;get('h2').title=name
  get('small').textContent=sector
  const last=bars.at(-1),prev=bars.at(-2)
  get('.quote b').textContent=last?fmt(last[3])+' 円':'最終日欠損'
  const change=get('.quote span')
  if(last&&prev&&!jumps.has(days.length-1)){
   const pct=(last[3]/prev[3]-1)*100
   change.textContent=(pct>0?'+':'')+pct.toFixed(2)+'%'
   change.className=pct>0?'rise':pct<0?'fall':''
  }else change.textContent='比較なし'
  const missing=bars.slice(start).filter(v=>!v).length
  const kinds=splits.filter(v=>v[0]>=days[start]).map(v=>v[2])
  const flags=[kinds.includes('pending')?'分割未補正':kinds.includes('estimate')?'分割推定':'',
   [...jumps].some(i=>i>=start)?'変動大':'',missing?'欠'+missing:''].filter(Boolean).join(' ')
  get('.quote small').textContent=flags;get('.quote small').title=flags
  const canvas=get('canvas')
  canvas.setAttribute('aria-label',code+' '+name+' 日足チャート')
  charts.set(canvas,{...item,detail:get('.detail'),values:get('.values')})
  canvas.onpointermove=e=>paint(canvas,e.offsetX)
  canvas.onpointerleave=()=>paint(canvas)
  cards.append(card)
  follow.observe(canvas);resize.observe(canvas)
 }
 wall.append(cards)
}
function reset(){
 request++
 items=[];days=[];detach()
 picker.value='';$('#filter').value=''
 $('#source').textContent='';$('#error').hidden=true
 viewer.hidden=true;$('#local').hidden=false
 $('#options').append(studies);settings()
 $('#open').disabled=false;$('#open').textContent='日足ファイルを選ぶ'
}
async function load(file){
 if(!file)return
 const id=++request
 $('#error').hidden=true;$('#open').disabled=true;$('#open').textContent='読み込み中…'
 try{
  if(!/\.(csv|html?)$/i.test(file.name)||file.size>32*1024*1024)throw Error('32 MB 以下の CSV または日足一覧 HTML を選んでください。')
  const buffer=await file.arrayBuffer()
  if(id!==request)return
  let text
  try{text=new TextDecoder('utf-8',{fatal:true}).decode(buffer)}
  catch{text=new TextDecoder('shift_jis',{fatal:true}).decode(buffer)}
  const html=/\.html?$/i.test(file.name)
  const data=readDaily(text,html)
  const rows=data.items.map(s=>({...s,...series(s.bars),key:[s.code,s.name,s.sector].join(' ').normalize('NFKC').toLowerCase()}))
  items=rows;days=data.days
  $('#filter').value=''
  $('#local').hidden=true;viewer.hidden=false
  $('.tools').append(studies)
  $('#source').textContent='出典　手元の'+(html?'日足一覧 HTML':'CSV')+'　｜　読込 '+clock.format(new Date())+' JST　｜　終値・分割調整はファイル準拠。取得日時と遅延は未確認。欠損または35%以上の変動で指標の計算を区切ります。'
  render()
 }catch(e){
  const alert=$('#error')
  alert.textContent=(e.constructor===Error?e.message:'ファイルの形式と文字コードを確認してください。')+(viewer.hidden?'':' 前の表示を維持しています。')
  alert.hidden=false;alert.scrollIntoView({block:'center'})
 }finally{
  if(id===request){$('#open').disabled=false;$('#open').textContent='日足ファイルを選ぶ'}
 }
}
for(const group of [$('#columns'),$('#range')]){
 for(const button of group.children)button.onclick=()=>{
  for(const b of group.children)b.setAttribute('aria-pressed',String(b===button))
  if(group.id==='columns')wall.dataset.columns=button.dataset.value
  else{months=Number(button.dataset.value);render()}
 }
}
$('#filter').oninput=render
$('#open').onclick=$('#replace').onclick=()=>picker.click()
$('#clear').onclick=()=>{reset();$('#open').focus()}
picker.onchange=()=>{const file=picker.files[0];picker.value='';load(file)}
const drop=$('#drop')
drop.ondragover=e=>{e.preventDefault();drop.classList.add('drag')}
drop.ondragleave=()=>drop.classList.remove('drag')
drop.ondrop=e=>{e.preventDefault();drop.classList.remove('drag');load(e.dataTransfer.files[0])}
window.addEventListener('pagehide',reset)
reset()
