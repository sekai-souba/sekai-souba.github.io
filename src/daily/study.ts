// Pure calculations for the chart page.
import type {Points} from './chart.ts'
export type Bar={time:string,last:string,open:number,high:number,low:number,close:number}
export type Step='D'|'W'|'M'
export function slot(d:string,step:Step){
 if(step==='D')return d
 if(step==='M')return d.slice(0,8)+'01'
 const t=Date.parse(d)
 return new Date(t-((new Date(t).getUTCDay()+6)%7)*864e5).toISOString().slice(0,10)
}
// The sources publish closes only. A bar opens at the previous bar's close, and its high and low are the highest
// and lowest closes, so intraday extremes are not in it.
export function bars(points:Points,step:Step):Bar[]{
 const out:Bar[]=[]
 for(const [d,v] of points){
  const time=slot(d,step),b=out.at(-1)
  if(b?.time===time){b.high=Math.max(b.high,v);b.low=Math.min(b.low,v);b.close=v;b.last=d}
  else{const open=b?.close??v;out.push({time,last:d,open,high:Math.max(open,v),low:Math.min(open,v),close:v})}
 }
 return out
}
export function average(v:number[],n:number){
 return v.map((_,i)=>i<n-1?null:v.slice(i-n+1,i+1).reduce((s,x)=>s+x,0)/n)
}
// Population standard deviation, the usual definition for these bands.
export function bands(v:number[],n=20,width=2){
 return average(v,n).map((m,i)=>{
  if(m===null)return null
  const sd=Math.sqrt(v.slice(i-n+1,i+1).reduce((s,x)=>s+(x-m)**2,0)/n)
  return [m-width*sd,m+width*sd]
 })
}
// Wilder's smoothing, seeded with the simple average of the first n changes.
export function rsi(v:number[],n=14){
 let up=0,down=0
 return v.map((x,i)=>{
  if(!i)return null
  const c=x-v[i-1],u=Math.max(c,0),d=Math.max(-c,0)
  if(i<=n){up+=u/n;down+=d/n}else{up=(up*(n-1)+u)/n;down=(down*(n-1)+d)/n}
  return i<n?null:up+down?100*up/(up+down):50
 })
}
