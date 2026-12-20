// Opening hours of the stock exchanges. Pure calculations: the caller passes the time.
const formats=new Map()
const format=tz=>{if(!formats.has(tz))formats.set(tz,new Intl.DateTimeFormat('en-CA',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}));return formats.get(tz)}
// The wall clock of a time zone. Daylight saving time comes from the browser's own time zone tables.
export function local(ms,tz){
 const p=Object.fromEntries(format(tz).formatToParts(ms).map(x=>[x.type,x.value]))
 return {date:p.year+'-'+p.month+'-'+p.day,time:p.hour+':'+p.minute,wall:Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute,p.second)}
}
// The moment at which a clock in that zone shows the date and time.
export function moment(date,time,tz){
 const wall=Date.parse(date+'T'+time+':00Z');let ms=wall
 for(let i=0;i<3;i++)ms+=wall-local(ms,tz).wall
 return ms
}
export const addDays=(date,n)=>new Date(Date.parse(date)+n*864e5).toISOString().slice(0,10)
const weekday=date=>new Date(date).getUTCDay()
// [[open,close],…] of one local day, empty when the exchange is closed.
export function sessions(m,date){
 if(weekday(date)%6===0||m.holidays[date])return []
 const end=m.short[date]?.[0]
 return m.sessions.filter(([open])=>!end||open<end).map(([open,close])=>[open,end&&close>end?end:close])
}
// Is the holiday list checked for this day? If not, the state is only a guide based on the usual hours.
export const known=(m,date)=>date<=m.until
export function status(m,now){
 const here=local(now,m.tz),today=sessions(m,here.date).map(s=>s.map(t=>moment(here.date,t,m.tz)))
 const base={here,sure:known(m,here.date),short:m.short[here.date]?.[1]??null}
 const on=today.findIndex(([a,b])=>now>=a&&now<b)
 if(on>=0)return {...base,state:'open',until:today[on][1],next:on<today.length-1?'昼休み':'閉場'}
 const later=today.find(([a])=>now<a)
 if(later)return {...base,state:today.some(([,b])=>now>=b)?'break':'closed',until:later[0],next:today.some(([,b])=>now>=b)?'再開':'開場',why:null}
 for(let i=1;i<20;i++){
  const date=addDays(here.date,i),list=sessions(m,date)
  if(list.length)return {...base,state:'closed',until:moment(date,list[0][0],m.tz),next:'開場',sure:base.sure&&known(m,date),why:today.length?null:m.holidays[here.date]??'週末'}
 }
 return {...base,state:'closed',until:null,next:'開場',why:'休場'}
}
// Time left: to the second on the last day, in days and hours before that.
export function left(ms){
 const s=Math.max(0,Math.ceil(ms/1000)),d=Math.floor(s/86400),h=Math.floor(s/3600)%24,two=n=>String(n).padStart(2,'0'),m=two(Math.floor(s/60)%60)
 return d?d+'日 '+h+'時間':(h?h+':':'')+m+':'+two(s%60)
}
