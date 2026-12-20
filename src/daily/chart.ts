// The one chart used by every card and by the detail view: same window, same date axis, same ink.
export type Points=[string,number][]
export const spans=[{days:31,name:'1か月'},{days:92,name:'3か月'}]
const ms=(d:string)=>Date.parse(d)
export const md=(d:string)=>d.slice(5).replace('-','/')
export const back=(d:string,days:number)=>new Date(ms(d)-days*864e5).toISOString().slice(0,10)
export const inside=(points:Points,from:string,to:string)=>points.filter(([d])=>d>=from&&d<=to)
function ticks(lo:number,hi:number){
 const raw=(hi-lo)/3,unit=10**Math.floor(Math.log10(raw)),step=[1,2,2.5,5,10].map(n=>n*unit).find(n=>n>=raw)!
 const out:number[]=[]
 for(let i=Math.ceil(lo/step);i*step<=hi;i++)out.push(i*step)
 return out
}
// Draws the window from..to. Dates without data stay blank, so cards can be compared by position.
// pick(i) reports the point under the pointer, pick(null) when it leaves.
export function plot(points:Points,from:string,to:string,pick:(i:number|null)=>void,label?:(n:number)=>string){
 const host=document.createElement('span'),area=document.createElement('span')
 host.className='plot';area.className='area';host.append(area)
 if(!points.length){area.textContent='この期間の記録なし';return host}
 const vs=points.map(p=>p[1]),min=Math.min(...vs),max=Math.max(...vs),pad=(max-min)*0.08||Math.abs(max)*0.01||1
 const lo=min-pad,hi=max+pad,x=(d:string)=>100*(ms(d)-ms(from))/(ms(to)-ms(from)),y=(n:number)=>100*(hi-n)/(hi-lo)
 const line=points.map(([d,n],i)=>(i?'L':'M')+x(d).toFixed(2)+' '+y(n).toFixed(2)).join('')
 const grid=label?ticks(lo,hi):[]
 area.innerHTML='<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">'+
  grid.map(n=>'<path class="grid" d="M0 '+y(n).toFixed(2)+'H100"/>').join('')+
  '<path class="fill" d="'+line+'V100H'+x(points[0][0]).toFixed(2)+'Z"/><path class="base" d="M'+x(points[0][0]).toFixed(2)+' '+y(vs[0]).toFixed(2)+'H100"/><path class="ink" d="'+line+'"/></svg><i class="cross" hidden></i><i class="dot"></i>'
 const dot=area.querySelector<HTMLElement>('.dot')!,cross=area.querySelector<HTMLElement>('.cross')!
 const mark=(i:number)=>{dot.style.left=cross.style.left=x(points[i][0])+'%';dot.style.top=y(vs[i])+'%'}
 mark(vs.length-1)
 if(label){
  for(const n of grid){const t=document.createElement('small');t.className='tick';t.style.top=y(n)+'%';t.textContent=label(n);area.append(t)}
  const foot=document.createElement('span');foot.className='line dates'
  foot.innerHTML='<small>'+from.replaceAll('-','/')+'</small><small>'+to.replaceAll('-','/')+'</small>'
  host.append(foot);host.classList.add('large')
 }
 host.onpointermove=e=>{
  const box=area.getBoundingClientRect(),at=100*(e.clientX-box.left)/box.width
  let best=0
  points.forEach(([d],i)=>{if(Math.abs(x(d)-at)<Math.abs(x(points[best][0])-at))best=i})
  cross.hidden=false;mark(best);pick(best)
 }
 host.onpointerleave=()=>{cross.hidden=true;mark(vs.length-1);pick(null)}
 return host
}
