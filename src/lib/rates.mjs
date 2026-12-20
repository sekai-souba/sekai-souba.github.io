// Yields, yield gaps and currency strength, calculated from the official daily figures in data/.
// data: {jgb,treasury,bill,de10,gb10,fx} each {codes,rows:{date:[…]}}. Points are [date,value] in date order.
const column=(set,code)=>{const i=set.codes.indexOf(code);return Object.entries(set.rows).map(([d,r])=>[d,r[i]])}
// Only days on which both countries published a figure are compared.
const minus=(a,b)=>{const other=new Map(b);return a.filter(([d])=>other.has(d)).map(([d,v])=>[d,Number((v-other.get(d)).toFixed(4))])}
export function points(data,id){
 const us=y=>column(data.treasury,y+'Y'),jp=y=>column(data.jgb,y+'Y')
 const m=id.match(/^(us|jp)(\d+)y$/)
 if(m)return (m[1]==='us'?us:jp)(m[2])
 return ({de10y:()=>column(data.de10,'10Y'),gb10y:()=>column(data.gb10,'10Y'),gap10:()=>minus(us(10),jp(10)),gap2:()=>minus(us(2),jp(2)),
  'us10-2':()=>minus(us(10),us(2)),'us10-3m':()=>minus(us(10),column(data.bill,'3M')),'jp10-2':()=>minus(jp(10),jp(2)),'jp30-10':()=>minus(jp(30),jp(10)),
  usdindex:()=>dollar(data.fx),
  usdjpy:()=>{const {codes,rows}=data.fx,a=codes.indexOf('JPY'),b=codes.indexOf('USD');return Object.entries(rows).map(([d,r])=>[d,Number((r[a]/r[b]).toFixed(3))])}})[id]()
}
// Reference dollar index: the public DXY weights applied to the ECB rates of the day. It is not the ICE index.
export const dollar=fx=>{const c=x=>fx.codes.indexOf(x);return Object.entries(fx.rows).map(([d,r])=>{
 const usd=r[c('USD')],x=k=>r[c(k)]/usd
 return [d,Number((50.14348112*usd**-0.576*x('JPY')**0.136*x('GBP')**0.119*x('CAD')**0.091*x('SEK')**0.042*x('CHF')**0.036).toFixed(3))]
})}
// Packed files hold day steps and columns; this turns them back into rows by date.
export function unpack(s){let t=0;return {...s,rows:Object.fromEntries(s.days.map((n,i)=>[new Date((t+=n)*864e5).toISOString().slice(0,10),s.cols.map(c=>c[i])]))}}
export const origin=id=>/^us/.test(id)?'米財務省':/^jp/.test(id)?'財務省':({de10y:'ドイツ連銀',gb10y:'英イングランド銀行',gap10:'米財務省・財務省',gap2:'米財務省・財務省'})[id]
// Stretches of days below zero, e.g. an inverted yield curve: [first day, last day, number of days with data].
export function inversions(list){
 const out=[];let run=null
 for(const [d,v] of list){if(v<0){if(run){run[1]=d;run[2]++}else out.push(run=[d,d,1])}else run=null}
 return out
}
// The last day on or before a date that has figures.
export const atOrBefore=(days,date)=>{let lo=0,hi=days.length-1,found=null;while(lo<=hi){const mid=(lo+hi)>>1;if(days[mid]<=date){found=days[mid];lo=mid+1}else hi=mid-1}return found}
// How far each currency moved against the average of the others, in percent, between two days.
export function strength(fx,from,to){
 const names=['EUR',...fx.codes],log=d=>[0,...fx.rows[d].map(v=>-Math.log(v))],a=log(from),b=log(to),moves=names.map((_,i)=>b[i]-a[i])
 const total=moves.reduce((s,x)=>s+x,0)
 return names.map((c,i)=>[c,100*(moves[i]-(total-moves[i])/(names.length-1))]).sort((x,y)=>y[1]-x[1])
}
// Correlation of week-to-week changes of two series, from the last common day of each week. Weeks are used because the
// figures are taken at different hours (Tokyo afternoon, Frankfurt afternoon, New York afternoon), which blurs daily changes.
export function correlation(a,b){
 const other=new Map(b),weeks=new Map()
 for(const [d,v] of a)if(other.has(d)){const t=Date.parse(d);weeks.set(t-((new Date(t).getUTCDay()+6)%7)*864e5,[v,other.get(d)])}
 const both=[...weeks.values()]
 const x=both.slice(1).map((p,i)=>p[0]-both[i][0]),y=both.slice(1).map((p,i)=>p[1]-both[i][1]),n=x.length
 if(n<20)return null
 const mx=x.reduce((s,v)=>s+v,0)/n,my=y.reduce((s,v)=>s+v,0)/n
 const sum=f=>x.reduce((s,_,i)=>s+f(i),0)
 return sum(i=>(x[i]-mx)*(y[i]-my))/Math.sqrt(sum(i=>(x[i]-mx)**2)*sum(i=>(y[i]-my)**2))
}
