import {createChart,LineSeries,AreaSeries,CandlestickSeries,PriceScaleMode,LineStyle,type ISeriesApi,type SeriesType,type IChartApi,type MouseEventParams} from 'lightweight-charts'
import {catalog,figures,origin,state,clock,type Dataset,type Item} from './catalog.ts'
import {back} from './chart.ts'
import {bars,average,bands,rsi,type Bar,type Step} from './study.ts'
type Packed={codes:string[],at:string|null,failed:boolean,days:number[],cols:number[][]}
declare const __HISTORY__:Record<string,Packed>
const data:Record<string,Dataset>=Object.fromEntries(Object.entries(__HISTORY__).map(([k,s])=>{
 let t=0
 return [k,{...s,rows:Object.fromEntries(s.days.map((n,i)=>[new Date((t+=n)*864e5).toISOString().slice(0,10),s.cols.map(c=>c[i])]))}]
}))
const all=catalog(data),$=<T extends HTMLElement=HTMLElement>(q:string)=>document.querySelector<T>(q)!
const ink={price:'#3987e5',short:'#c98500',long:'#d55181',quiet:'#9bacbf',up:'#52e2ba',down:'#ff8294',grid:'#172536',card:'#0c1622',edge:'#253549'}
const ranges:[string,number][]=[['1か月',31],['3か月',92],['6か月',183],['年初来',-1],['1年',366],['3年',1096],['5年',1827],['全期間',0]]
const steps:[Step,string][]=[['D','日足'],['W','週足'],['M','月足']]
type Look='area'|'line'|'candle'
const looks:[Look,string][]=[['area','エリア'],['line','ライン'],['candle','ローソク足']]
const studies:[string,string][]=[['ma','移動平均'],['bb','ボリンジャー'],['rsi','RSI'],['log','対数']]
let item=all[0],step:Step='D',look:Look='area',range='1年',versus:Item|null=null,chart:IChartApi|null=null
const on=new Set(['ma'])
const tick=()=>{$('#clock').textContent=clock.format(Date.now())+' JST'}
tick();setInterval(tick,1000)
const bond=(o:Item)=>o.unit==='%'
// The daily record has no open, high or low, so candles exist for weeks and months only.
const candles=()=>look==='candle'&&step!=='D'
// Yields are compared on their common % axis; everything else as the change from the left edge.
const rebased=()=>!!versus&&!bond(item)
type Shown={name:string,color:string,series:ISeriesApi<SeriesType>,show:(n:number)=>string}
function draw(){
 chart?.remove()
 const f=figures(item),list=bars(item.points,step),close=list.map(b=>b.close)
 const c=chart=createChart($('#plot'),{
  autoSize:true,
  layout:{background:{color:ink.card},textColor:ink.quiet,fontSize:12,fontFamily:'Arial,"Yu Gothic UI",Meiryo,sans-serif',attributionLogo:false,panes:{separatorColor:ink.edge,separatorHoverColor:ink.edge}},
  grid:{vertLines:{color:ink.grid},horzLines:{color:ink.grid}},
  localization:{locale:'ja-JP',dateFormat:'yyyy/MM/dd'},
  crosshair:{mode:0,vertLine:{labelBackgroundColor:'#304157'},horzLine:{labelBackgroundColor:'#304157'}},
  rightPriceScale:{borderColor:ink.edge,mode:rebased()?PriceScaleMode.Percentage:!versus&&on.has('log')&&!bond(item)?PriceScaleMode.Logarithmic:PriceScaleMode.Normal},
  timeScale:{borderColor:ink.edge,rightOffset:3,minBarSpacing:0.1}
 })
 const plain={priceFormat:{type:'price' as const,precision:item.digits,minMove:10**-item.digits},priceLineVisible:false}
 const shown:Shown[]=[]
 const add=(name:string,color:string,values:(number|null)[],options:object={},pane=0,show=f.show)=>{
  const s=c.addSeries(LineSeries,{...plain,color,lineWidth:1,lastValueVisible:false,crosshairMarkerVisible:false,...options},pane)
  s.setData(values.flatMap((value,i)=>value===null?[]:[{time:list[i].time,value}]))
  if(values.some(v=>v!==null))shown.push({name,color,series:s,show})
  return s
 }
 if(candles())c.addSeries(CandlestickSeries,{...plain,upColor:'transparent',borderUpColor:ink.up,wickUpColor:ink.up,downColor:ink.down,borderDownColor:ink.down,wickDownColor:ink.down}).setData(list.map(({time,open,high,low,close})=>({time,open,high,low,close})))
 else{
  const values=list.map(b=>({time:b.time,value:b.close}))
  if(look==='line')c.addSeries(LineSeries,{...plain,color:ink.price,lineWidth:2}).setData(values)
  else c.addSeries(AreaSeries,{...plain,lineColor:ink.price,lineWidth:2,topColor:'#3987e54d',bottomColor:'#3987e505'}).setData(values)
 }
 if(versus){
  const s=c.addSeries(LineSeries,{...plain,color:ink.long,lineWidth:2})
  s.setData(bars(versus.points,step).map(b=>({time:b.time,value:b.close})))
  shown.push({name:versus.title,color:ink.long,series:s,show:figures(versus).show})
 }else{
  if(on.has('ma')){add('MA25',ink.short,average(close,25));add('MA75',ink.long,average(close,75));add('MA200',ink.quiet,average(close,200),{lineStyle:LineStyle.Dashed})}
  if(on.has('bb')){const b=bands(close);add('−2σ',ink.quiet,b.map(x=>x?.[0]??null));add('+2σ',ink.quiet,b.map(x=>x?.[1]??null))}
 }
 if(on.has('rsi')){
  const s=add('RSI14',ink.price,rsi(close),{priceFormat:{type:'price',precision:1,minMove:0.1},lineWidth:2,lastValueVisible:true,autoscaleInfoProvider:()=>({priceRange:{minValue:0,maxValue:100}})},1,n=>n.toFixed(1))
  for(const price of [30,70])s.createPriceLine({price,color:ink.quiet,lineWidth:1,lineStyle:LineStyle.Dashed,axisLabelVisible:true,title:''})
  c.panes()[0].setStretchFactor(3);c.panes()[1].setStretchFactor(1)
 }
 const index=new Map(list.map((b,i)=>[b.time,i]))
 function legend(p?:MouseEventParams){
  const live=p?.time!==undefined&&p.point,time=live?String(p.time):list.at(-1)!.time,i=index.get(time),parts:(string|[string,string,string])[]=[time.replaceAll('-','/')+(step==='W'?' の週':step==='M'?' の月':'')]
  if(i!==undefined){
   const b=list[i]
   parts.push([item.title,ink.price,f.show(b.close)])
   if(i)parts.push('前足比 '+f.move(list[i-1].close,b.close))
   if(candles())parts.push('始 '+f.show(b.open)+'　高 '+f.show(b.high)+'　安 '+f.show(b.low))
  }
  for(const s of shown){
   const at=(live?p.seriesData.get(s.series):s.series.data().at(-1)) as {value?:number}|undefined
   if(at?.value!==undefined)parts.push([s.name,s.color,s.show(at.value)])
  }
  $('#legend').replaceChildren(...parts.map(part=>{
   const span=document.createElement('span')
   if(typeof part==='string')span.textContent=part
   else{
    const key=document.createElement('i'),value=document.createElement('b')
    key.style.background=part[1];value.textContent=part[2];span.append(key,part[0]+' ',value)
   }
   return span
  }))
 }
 c.subscribeCrosshairMove(legend)
 legend()
 frame()
 table(list)
}
function frame(){
 const t=chart!.timeScale(),last=item.points.at(-1)![0],first=item.points[0][0],n=ranges.find(r=>r[0]===range)![1],f=figures(item)
 const from=n===0?first:n<0?last.slice(0,4)+'-01-01':back(last,n)
 if(from<=first&&!versus)t.fitContent()
 else t.setVisibleRange({from:from<first?first:from,to:last})
 const view=item.points.filter(([d])=>d>=from),v=view.map(p=>p[1])
 $('#summary').textContent=(from<first?first.replaceAll('-','/')+'から':range)+' '+f.move(v[0],v.at(-1)!)+'　安 '+f.show(Math.min(...v))+'　高 '+f.show(Math.max(...v))
}
function table(list:Bar[]){
 const box=$<HTMLDetailsElement>('#data'),f=figures(item)
 const fill=()=>{
  if(box.open)box.querySelector('div')!.innerHTML=list.map((b,i)=>'<p><time>'+b.last.replaceAll('-','/')+'</time><b>'+f.show(b.close)+'</b><span>'+(i?f.move(list[i-1].close,b.close):'')+'</span></p>').slice(-500).reverse().join('')
 }
 box.ontoggle=fill;fill()
}
function group(id:string,label:string,entries:[string,string][],pressed:(k:string)=>boolean,press:(k:string)=>void,off:(k:string)=>string=()=>''){
 const box=$(id)
 box.setAttribute('role','group');box.setAttribute('aria-label',label)
 box.replaceChildren(...entries.map(([k,name])=>{
  const b=document.createElement('button'),why=off(k)
  b.textContent=name;b.setAttribute('aria-pressed',String(!why&&pressed(k)));b.disabled=!!why;b.title=why
  // The buttons are rebuilt, so hand the keyboard focus to the new one.
  b.onclick=()=>{press(k);show();[...box.children].find((x):x is HTMLElement=>x.textContent===name)?.focus()}
  return b
 }))
}
function controls(){
 group('#steps','足の種類',steps,k=>k===step,k=>{step=k as Step})
 group('#looks','表示形式',looks,k=>k===look||k==='area'&&look==='candle'&&!candles(),k=>{look=k as Look},k=>k==='candle'&&step==='D'?'提供元に始値・高値・安値がないため、週足と月足のみ':'')
 group('#studies','指標',studies,k=>on.has(k),k=>{if(!on.delete(k))on.add(k)},k=>versus&&k!=='rsi'?'比較中は使えません':k==='log'&&bond(item)?'利回りでは使えません':'')
 group('#ranges','期間',ranges.map(([n])=>[n,n]),k=>k===range,k=>{range=k})
 const pick=$<HTMLSelectElement>('#versus')
 pick.replaceChildren(new Option('比較なし',''),...all.filter(o=>o!==item&&bond(o)===bond(item)).map(o=>new Option(o.title+'と比較',o.id)))
 pick.value=versus?.id??''
 pick.onchange=()=>{versus=all.find(o=>o.id===pick.value)??null;show()}
}
function show(){
 const f=figures(item),s=data[item.k],first=item.points[0][0]
 document.title=item.title+'｜世界の相場'
 $('#head').innerHTML='<h1>'+item.title+'</h1><small>'+item.tag+'</small><span class="now '+f.color+'">'+f.price+'　<strong>'+f.pct+'</strong></span><small>'+f.stamp+'</small>'
 $<HTMLAnchorElement>('#outside').href='https://jp.tradingview.com/symbols/'+item.outside+'/'
 $('#note').innerHTML='<b>リアルタイムではありません。</b>'+f.basis+'。'+
  '記録 '+first.replaceAll('-','/')+' 〜 '+item.points.at(-1)![0].replaceAll('-','/')+'（'+item.points.length.toLocaleString()+'日分）。'+
  
  (candles()?'ローソク足は日々の値だけで作成し、始値は前の足の終値です。場中の高値・安値は含みません。':'')+
  (versus?rebased()?'比較は画面左端を0%とした変化率です。':'比較は利回りの水準です。':'')+
  '出典 '+origin(item.k)+(versus&&versus.k!==item.k?'・'+origin(versus.k):'')+' ｜ '+state(s)
 document.querySelectorAll('#watch a').forEach(a=>{if(a.getAttribute('href')==='#'+item.id)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current')})
 controls();draw()
}
function choose(){
 const found=all.find(o=>o.id===location.hash.slice(1))
 if(!found)return
 item=found
 if(versus&&(versus===item||bond(versus)!==bond(item)))versus=null
 show()
}
$('#watch').innerHTML=([['quotes','ドル指数・エネルギー'],['fx','為替'],['rates','国債利回り']] as const).map(([g,name])=>'<h2>'+name+'</h2>'+all.filter(o=>o.group===g).map(o=>{const f=figures(o);return '<a href="#'+o.id+'"><b>'+o.title+'</b><span>'+f.price+'</span><span class="'+f.color+'">'+f.pct+'</span></a>'}).join('')).join('')
window.addEventListener('hashchange',choose)
choose()
