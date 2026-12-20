// What is on the site: every instrument, its source and its figures. The list and the chart page share this file.
import {items,stamp} from './board.ts'
import {md,type Points} from './chart.ts'
export type Dataset={rows:Record<string,number[]>,codes:string[],at:string|null,failed:boolean,released?:string|null}
export type Item={id:string,k:string,group:'quotes'|'fx'|'rates',title:string,tag:string,digits:number,unit:string,points:Points,outside:string,price?:number,pct?:number|null,stamp?:string}
export const names:Record<string,string>={fx:'為替',jgb:'日本国債',treasury:'米国債',usd:'ドル指数（参考）',wti:'WTI原油 現物',brent:'ブレント原油 現物',natgas:'天然ガス 現物'}

const src:Record<string,string>={fx:'ECB',jgb:'財務省',treasury:'米財務省 / FRB',wti:'米EIA',brent:'米EIA',natgas:'米EIA',usd:'ECB レートから計算'}
const links:Record<string,string>={fx:'https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html',usd:'https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html',treasury:'https://home.treasury.gov/resource-center/data-chart-center/interest-rates',jgb:'https://www.mof.go.jp/jgbs/reference/interest_rate/index.htm',wti:'https://www.eia.gov/dnav/pet/hist/RWTCd.htm',brent:'https://www.eia.gov/dnav/pet/hist/RBRTEd.htm',natgas:'https://www.eia.gov/dnav/ng/hist/rngwhhdD.htm'}
// Symbols on the external chart site. Futures or an index stand in where the same spot series does not exist there.
const outside:Record<string,string>={usd:'TVC-DXY',wti:'TVC-USOIL',brent:'TVC-UKOIL',natgas:'NYMEX-NG1!'}
export const link=(url:string,name:string)=>'<a target="_blank" rel="noopener noreferrer" href="'+url+'">'+name+' ↗</a>'
export const origin=(k:string)=>link(links[k],src[k])
export const signed=(n:number,p=2)=>(n>0?'+':'')+n.toFixed(p)
const fmt=(v:number,n:number)=>v.toLocaleString('en-US',{minimumFractionDigits:n,maximumFractionDigits:n})
export const clock=new Intl.DateTimeFormat('ja-JP',{timeZone:'Asia/Tokyo',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'})
export const state=(s:Dataset)=>(s.failed?'更新失敗・保存値を表示　':'')+(s.at?'取得 '+clock.format(new Date(s.at))+' JST':'取得時刻未記録')
export function catalog(data:Record<string,Dataset>):Item[]{
 const points=(k:string,calc=(r:number[])=>r[0]):Points=>Object.entries(data[k].rows).map(([d,r])=>[d,calc(r)])
 const out:Item[]=items.map(q=>({id:q.k,k:q.k,group:'quotes',title:q.label,tag:q.unit,digits:q.digits,unit:q.unit,points:points(q.k),outside:outside[q.k],price:q.price,pct:q.pct,stamp:stamp(q)}))
 for(const [pair,title] of [['USD/JPY','ドル円'],['EUR/JPY','ユーロ円'],['GBP/JPY','ポンド円'],['AUD/JPY','豪ドル円'],['EUR/USD','ユーロドル'],['GBP/USD','ポンドドル']]){
  const [a,b]=pair.split('/'),val=(r:number[],c:string)=>c==='EUR'?1:r[data.fx.codes.indexOf(c)]
  out.push({id:(a+b).toLowerCase(),k:'fx',group:'fx',title,tag:pair,digits:b==='JPY'?3:5,unit:b,points:points('fx',r=>val(r,b)/val(r,a)),outside:'FX-'+a+b})
 }
 for(const k of ['jgb','treasury'])for(const y of [2,10,30]){
  const tag=(k==='jgb'?'JP':'US')+y+'Y'
  out.push({id:tag.toLowerCase(),k,group:'rates',title:names[k]+y+'年',tag,digits:3,unit:'%',points:points(k,r=>r[data[k].codes.indexOf(y+'Y')]),outside:'TVC-'+tag.slice(0,2)+String(y).padStart(2,'0')+'Y'})
 }
 return out
}
export function figures(o:Item){
 const bond=o.unit==='%',last=o.points.at(-1)!,prior=o.points.at(-2)!
 const move=(a:number,b:number)=>bond?signed((b-a)*100,1)+' bp':signed(100*(b-a)/Math.abs(a))+'%'
 const pct=o.pct===undefined?100*(last[1]-prior[1])/Math.abs(prior[1]):o.pct
 const show=(n:number)=>fmt(n,o.digits)+(bond?'%':'')
 return {
  move,show,price:show(o.price??last[1]),pct:pct===null?'—':signed(pct)+'%',color:!pct?'flat':pct>0?'up':'down',
  stamp:o.stamp??md(last[0])+(bond?' '+move(prior[1],last[1]):''),
  basis:'騰落率は '+md(last[0])+' と '+md(prior[0])+' の比較'
 }
}
