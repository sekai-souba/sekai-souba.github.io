// One market card. The build writes the first ones into the page; the browser makes the same ones when a visitor chooses others.
import {kinds,delays,pages} from './catalog.mjs'
export const escape=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c])
// Rounds half up on the decimal figure: 2.945 is stored as 2.94499…, and must read 2.95 here as it does on the charts.
export const fix=(n,p=2)=>(Math.sign(n)*Math.round(Math.abs(n)*10**p+1e-6)/10**p).toFixed(p)
export const signed=(n,p)=>{const r=Number(fix(n,p))||0;return (r>0?'+':'')+r.toFixed(p)}
export function card(item,own=''){
 const link=pages[item.id]
 return '<article class="card'+(item.symbol?'':' own')+'" data-id="'+item.id+'"><div class="cardhead"><h3>'+(link?'<a href="/'+link+'/">'+escape(item.name)+'</a>':escape(item.name))+'</h3>'+
  '<span class="tags">'+(item.name.includes(kinds[item.kind][0])?'':'<i class="'+item.kind+'" title="'+kinds[item.kind][1]+'">'+kinds[item.kind][0]+'</i>')+'<i class="'+item.delay+'" title="'+delays[item.delay][1]+'">'+delays[item.delay][0]+'</i></span>'+
  '<span class="acts"><button class="star" aria-pressed="false" aria-label="'+escape(item.name)+'をお気に入りに入れる">☆</button>'+(item.symbol?'<button class="big" aria-label="'+escape(item.name)+'のチャートを大きく表示">⤢</button>':'')+'</span></div>'+
  '<div class="frame">'+own+'</div></article>'
}
// A line for official figures, as plain SVG. Days are placed by date; the dashed line is zero where the series crosses it.
export function line(points,{width=240,height=64}={}){
 const t=points.map(p=>Date.parse(p[0])),v=points.map(p=>p[1]),lo=Math.min(...v),hi=Math.max(...v),pad=(hi-lo)*0.08||0.1
 const x=i=>(width*(t[i]-t[0])/(t.at(-1)-t[0])).toFixed(1),y=n=>(height*(hi+pad-n)/(hi-lo+2*pad)).toFixed(1),path=v.map((n,i)=>(i?'L':'M')+x(i)+' '+y(n)).join('')
 return '<svg class="spark" viewBox="0 0 '+width+' '+height+'" preserveAspectRatio="none" aria-hidden="true">'+(lo<0&&hi>0?'<path class="zero" d="M0 '+y(0)+'H'+width+'"/>':'')+'<path class="ink" d="'+path+'"/></svg>'
}
export function figure(points,from,period='1年'){
 const [[,old],[day,now]]=points.slice(-2),move=(now-old)*100,first=new Date(Date.parse(day)-366*864e5).toISOString().slice(0,10)
 const year=points.filter(([d])=>d>=first),thin=year.filter((_,i)=>i===year.length-1||i%3===0)
 return '<p class="now"><b>'+fix(now)+'<small>%</small></b> <span class="'+(Math.abs(move)<0.05?'flat':move>0?'up':'down')+'">'+signed(move,1)+' bp</span></p>'+line(thin)+'<p class="base"><time datetime="'+day+'">'+day.slice(5).replace('-','/')+'</time> '+from+'・'+period+'</p>'
}
