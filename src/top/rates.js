// Charts of official yields and yield gaps, drawn with TradingView Lightweight Charts from this site's own data file.
import {createChart,LineSeries,HistogramSeries,LineStyle} from 'lightweight-charts'
import {points,unpack,correlation,atOrBefore} from '../lib/rates.mjs'
import {fix} from '../lib/card.mjs'
import {addDays} from '../lib/hours.mjs'
import {soon} from './widgets.js'
const $=(q,from=document)=>from.querySelector(q),all=(q,from=document)=>[...from.querySelectorAll(q)]
const ink=['#338ced','#e76624','#00a888','#d28e05','#e24d8b','#0aac23','#9887ef'],quiet='#9bacbf',slash=d=>d.replaceAll('-','/')
const line=(id,name,i,options={})=>({id,name,color:ink[i],unit:'%',digits:2,...options})
const charts={
 gap:[line('gap10','10年の金利差（米−日）',0),line('gap2','2年の金利差（米−日）',1)],
 dual:[line('usdjpy','ドル円（右の軸・円）',1,{unit:'円'}),line('gap10','日米金利差10年（左の軸・%）',0,{left:true})],
 'us-spread':[line('us10-2','10年−2年',0),line('us10-3m','10年−3か月',1)],
 'jp-spread':[line('jp10-2','10年−2年',0),line('jp30-10','30年−10年',1)],
 us:[2,5,10,20,30].map((y,i)=>line('us'+y+'y',y+'年',i)),jp:[2,5,10,20,30].map((y,i)=>line('jp'+y+'y',y+'年',i)),
 ten:[line('us10y','米国',0),line('gb10y','英国',1),line('de10y','ドイツ',2),line('jp10y','日本',3)],
 dollar:[line('usdindex','ドル指数（参考・左の軸）',0,{unit:'',left:true}),line('usdjpy','ドル円（右の軸・円）',1,{unit:'円'})]
}
const host=$('[data-src]'),file=fetch(host.dataset.src).then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).then(o=>Object.fromEntries(Object.entries(o).map(([k,s])=>[k,unpack(s)])))
const back=(d,months)=>{const [y,m,day]=d.split('-').map(Number),t=new Date(Date.UTC(y,m-1-months,1)),end=new Date(Date.UTC(t.getUTCFullYear(),t.getUTCMonth()+1,0)).getUTCDate();return new Date(Date.UTC(t.getUTCFullYear(),t.getUTCMonth(),Math.min(day,end))).toISOString().slice(0,10)}
function draw(box,data){
 const plot=$('.plot',box),kind=box.dataset.chart,list=charts[kind].map(s=>({...s,points:points(data,s.id)})),two=list.some(s=>s.left)
 const axis=s=>({borderColor:s?s.color:'#253549',textColor:s?s.color:quiet,visible:true})
 const c=createChart(plot,{autoSize:true,layout:{background:{color:'#0c1622'},textColor:quiet,fontSize:12,fontFamily:'Arial,"Yu Gothic UI",Meiryo,sans-serif',attributionLogo:false},
  grid:{vertLines:{color:'#172536'},horzLines:{color:'#172536'}},localization:{locale:'ja-JP',dateFormat:'yyyy/MM/dd'},crosshair:{mode:0,vertLine:{labelBackgroundColor:'#304157'},horzLine:{labelBackgroundColor:'#304157'}},
  rightPriceScale:axis(two&&list.find(s=>!s.left)),leftPriceScale:two?axis(list.find(s=>s.left)):{visible:false},timeScale:{borderColor:'#253549',rightOffset:2,minBarSpacing:0.05},handleScroll:{vertTouchDrag:false},handleScale:{mouseWheel:false}})
 // Days with an inverted curve are shaded over the full height.
 if(kind==='us-spread'){
  const zone=c.addSeries(HistogramSeries,{priceScaleId:'zone',color:'#eb626338',lastValueVisible:false,priceLineVisible:false})
  zone.setData(list[0].points.filter(p=>p[1]<0).map(([time])=>({time,value:1})));zone.priceScale().applyOptions({scaleMargins:{top:0,bottom:0}})
 }
 for(const s of list){
  s.series=c.addSeries(LineSeries,{color:s.color,lineWidth:2,priceScaleId:s.left?'left':'right',priceLineVisible:false,priceFormat:{type:'price',precision:2,minMove:0.01}})
  s.series.setData(s.points.map(([time,value])=>({time,value})))
 }
 if(/spread/.test(kind))list[0].series.createPriceLine({price:0,color:quiet,lineWidth:1,lineStyle:LineStyle.Dashed,axisLabelVisible:false,title:''})
 const legend=$('.legend',box),show=p=>{
  const on=p?.time&&p.point
  legend.replaceChildren(...[on?slash(String(p.time)):'最新'].concat(list).map(s=>{
   const e=document.createElement('span');if(typeof s==='string'){e.textContent=s;return e}
   const v=on?p.seriesData.get(s.series)?.value:s.points.at(-1)[1],i=document.createElement('i'),b=document.createElement('b')
   i.style.background=s.color;b.textContent=v===undefined?'—':fix(v,s.digits)+s.unit;e.append(i,s.name+' ',b);if(!on)e.append(' '+s.points.at(-1)[0].slice(5).replace('-','/'));return e
  }))
 }
 show();c.subscribeCrosshairMove(show)
 const end=list.map(s=>s.points.at(-1)[0]).sort().at(-1),note=$('.read',box)
 function range(months){
  const from=months?back(end,months):'2000-01-01'
  if(months)c.timeScale().setVisibleRange({from:from<list[0].points[0][0]?list[0].points[0][0]:from,to:end});else c.timeScale().fitContent()
  for(const b of all('[data-months]',box))b.setAttribute('aria-pressed',String(Number(b.dataset.months)===months))
  if(!note)return
  const cut=list.map(s=>s.points.filter(([d])=>d>=from)),move=cut.map(p=>p.at(-1)[1]-p[0][1]),way=(n,u)=>(n>0?'+':'')+fix(n)+u
  let text=list.map((s,i)=>s.name.replace(/（.*/,'')+' '+way(move[i],s.unit==='%'?'ポイント':s.unit)).join('、')
  if(kind==='dual'||kind==='dollar'){const r=correlation(cut[1],cut[0]);text+='。週ごとの変化の相関係数は '+(r===null?'期間が短いため計算していません':fix(r))}
  note.textContent='この期間の変化：'+text+'。'
 }
 for(const b of all('[data-months]',box))b.onclick=()=>range(Number(b.dataset.months))
 range(Number(box.dataset.start??12))
}
// ---- yield curves of several dates
function curve(box,data){
 const when=[['now','最新',d=>d],['w1','1週間前',d=>addDays(d,-7)],['m1','1か月前',d=>back(d,1)],['m3','3か月前',d=>back(d,3)],['m6','半年前',d=>back(d,6)],['y1','1年前',d=>back(d,12)],['own','選んだ日',()=>$('[type=date]',box).value]]
 const on=new Set(['now','m1','y1']);let key=box.dataset.country??'treasury'
 const svg=$('.plot',box),table=$('.values',box),date=$('[type=date]',box)
 function render(){
  const set=data[key],days=Object.keys(set.rows),last=days.at(-1),years=set.codes.map(c=>parseInt(c));date.min=days[0];date.max=last
  for(const b of all('[data-country]',box))b.setAttribute('aria-pressed',String(b.dataset.country===key))
  for(const b of all('[data-when]',box))b.setAttribute('aria-pressed',String(on.has(b.dataset.when)))
  const lines=when.map(([id,name,f],i)=>({id,name,color:ink[i],day:on.has(id)?atOrBefore(days,f(last)||''):null})).filter(l=>l.day).map(l=>({...l,values:set.rows[l.day]}))
  if(!lines.length){svg.replaceChildren();table.replaceChildren();return}
  const w=svg.clientWidth||600,h=svg.clientHeight||320,flat=lines.flatMap(l=>l.values),lo=Math.floor(Math.min(...flat)*2)/2,hi=Math.ceil(Math.max(...flat)*2)/2,step=hi-lo>4?1:0.5
  const x=i=>44+i*(w-64)/(years.length-1),y=v=>h-28-(h-48)*(v-lo)/(hi-lo||1)
  let grid='';for(let v=lo;v<=hi+1e-9;v+=step)grid+='<path d="M36 '+y(v)+'H'+(w-8)+'" stroke="'+(Math.abs(v)<1e-9?'#8596a9':'#1d2d41')+'"/><text x="30" y="'+(y(v)+4)+'" text-anchor="end">'+v.toFixed(1)+'</text>'
  svg.innerHTML='<svg width="100%" height="100%" viewBox="0 0 '+w+' '+h+'" role="img" aria-label="満期別の利回り。値は下の表にあります">'+grid+years.map((n,i)=>'<text x="'+x(i)+'" y="'+(h-8)+'" text-anchor="middle">'+n+'年</text>').join('')+
   [...lines].reverse().map(l=>'<polyline fill="none" stroke="'+l.color+'" stroke-width="'+(l.id==='now'?3:2)+'" points="'+l.values.map((v,i)=>x(i)+','+y(v)).join(' ')+'"/>'+l.values.map((v,i)=>'<circle cx="'+x(i)+'" cy="'+y(v)+'" r="4" fill="'+l.color+'" stroke="#0c1622" stroke-width="2"><title>'+l.name+' '+slash(l.day)+'　'+years[i]+'年 '+v.toFixed(3)+'%</title></circle>').join('')).join('')+'</svg>'
  table.innerHTML='<table><thead><tr><th>時点</th><th>基準日</th>'+years.map(n=>'<th>'+n+'年</th>').join('')+'</tr></thead><tbody>'+lines.map(l=>'<tr><th scope="row"><i style="background:'+l.color+'"></i>'+l.name+'</th><td>'+slash(l.day)+'</td>'+l.values.map(v=>'<td>'+fix(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table>'
 }
 for(const b of all('[data-country]',box))b.onclick=()=>{key=b.dataset.country;render()}
 for(const b of all('[data-when]',box))b.onclick=()=>{const id=b.dataset.when;if(on.has(id))on.delete(id);else on.add(id);render()}
 date.onchange=()=>{if(date.value)on.add('own');else on.delete('own');render()}
 addEventListener('resize',render);render()
}
const failed=box=>{const p=document.createElement('p'),b=document.createElement('button');p.className='failed';p.textContent='データを読み込めませんでした。';b.textContent='ページを再読み込み';b.onclick=()=>location.reload();p.append(b);$('.plot',box).replaceChildren(p)}
for(const box of all('[data-chart]'))soon(box,async()=>{try{const data=await file;(box.dataset.chart==='curve'?curve:draw)(box,data)}catch(e){console.error(e);failed(box)}})
