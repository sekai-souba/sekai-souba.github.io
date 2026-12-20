// The six official daily series on this site: where each comes from and how its file is read.
// Every parser checks the file it gets and throws on anything unexpected, so a wrong file never replaces good data.
import {numbers} from './xls.mjs'
export const start='2016-12-01'
export const terms=['1Y','2Y','3Y','5Y','7Y','10Y','20Y','30Y'],money=['USD','JPY','GBP','AUD','CAD','SEK','CHF']
const check=(ok,why='unexpected format')=>{if(!ok)throw Error(why)}
async function get(url,{encoding,limit=16e6,missing=false}={}){
 const r=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(30000)})
 if(missing&&r.status===404)return null
 check(r.ok,'HTTP '+r.status)
 const b=await r.arrayBuffer()
 check(b.byteLength<limit,'file too large')
 return encoding?new TextDecoder(encoding,{fatal:true}).decode(b):Buffer.from(b)
}
const safe=xml=>check(!/<!DOCTYPE|<!ENTITY/i.test(xml))
// European Central Bank, euro foreign exchange reference rates
export function parseECB(xml){
 safe(xml);check(xml.includes('European Central Bank')&&xml.includes('</gesmes:Envelope>'))
 const out=[]
 for(const [,d,body] of xml.matchAll(/<Cube\s+time=['"]([\d-]+)['"]\s*>([\s\S]*?)<\/Cube>/g)){
  const rates=new Map([...body.matchAll(/<Cube\s+currency=['"]([A-Z]{3})['"]\s+rate=['"]([\d.]+)['"]\s*\/>/g)].map(([,c,v])=>[c,Number(v)]))
  if(money.every(c=>rates.has(c)))out.push([d,money.map(c=>rates.get(c))])
 }
 return out
}
// U.S. Department of the Treasury, daily par yield curve rates
export function parseTreasury(xml){
 safe(xml);check(xml.includes('</feed>'))
 const out=[]
 for(const [,body] of xml.matchAll(/<m:properties>([\s\S]*?)<\/m:properties>/g)){
  const d=body.match(/<d:NEW_DATE[^>]*>([\d-]+)T/)?.[1]
  const v=terms.map(c=>body.match(new RegExp('<d:BC_'+c.replace('Y','YEAR')+'(?:\\s[^>]*)?>([\\d.-]+)<'))?.[1])
  check(d)
  if(v.every(Boolean))out.push([d,v.map(Number)]) // a day without all the yields stays blank
 }
 return out
}
// Ministry of Finance Japan, JGB interest rates
export function parseJGB(csv){
 const lines=csv.trim().split(/\r?\n/).map(l=>l.split(',').map(s=>s.replace(/[\s"]/g,'').normalize('NFKC')))
 const h=lines.findIndex(r=>r.includes('10年')&&r.includes('30年'))
 check(h>=0)
 const columns=terms.map(c=>lines[h].indexOf(c.replace('Y','年'))),out=[]
 check(columns.every(i=>i>0))
 for(const row of lines.slice(h+1)){
  if(!row.join(''))continue
  // The ministry appends a single-cell note (※...) after the data. Anything else undated is an error.
  if(row[0].startsWith('※')&&!row.slice(1).join(''))continue
  const m=row[0].match(/^(令和|平成|昭和|R|H|S)?(\d{1,4}|元)[年.\/-](\d{1,2})[月.\/-](\d{1,2})日?$/)
  check(m)
  const y=({'令和':2018,'平成':1988,'昭和':1925,R:2018,H:1988,S:1925}[m[1]]??0)+(m[2]==='元'?1:Number(m[2]))
  const values=columns.map(i=>row[i])
  if(values.some(v=>v==='-'||v===''||v===undefined))continue
  check(values.every(v=>/^-?\d+(\.\d+)?$/.test(v)))
  out.push([y+'-'+m[3].padStart(2,'0')+'-'+m[4].padStart(2,'0'),values.map(Number)])
 }
 return out
}
// U.S. Energy Information Administration, daily spot prices (one workbook holds the whole history)
export function parseEIA(raw,key){
 const text=raw.toString('latin1')
 check(text.toUpperCase().includes(key),'another series')
 const rows=[]
 for(const [r,c,v] of numbers(raw)['Data 1']??[])(rows[r]??=[])[c]=v
 const list=rows.filter(r=>r?.[0]!==undefined&&r[1]!==undefined)
 check(list.every(([d])=>Number.isInteger(d)))
 return {released:text.match(/Release Date:?[^\d]{0,20}(\d{1,2}\/\d{1,2}\/\d{4})/)?.[1]??null,
  rows:list.map(([d,v])=>[new Date(Date.UTC(1899,11,30)+d*864e5).toISOString().slice(0,10),[v]])}
}
const ecb='https://www.ecb.europa.eu/stats/eurofxref/eurofxref-hist',mof='https://www.mof.go.jp/jgbs/reference/interest_rate/'
const treasury=y=>'https://home.treasury.gov/resource-center/data-chart-center/interest-rates/pages/xml?data=daily_treasury_yield_curve&field_tdr_date_value='+y
const eia=(path,key)=>async()=>parseEIA(await get('https://www.eia.gov/dnav/'+path,{limit:4e6}),key)
// recent() is the small file used every day; full() is the whole history, used when recent() does not reach the saved rows.
// stale is how many days old the latest figure may be before the update job reports a problem.
export const sources={
 fx:{codes:money,stale:8,min:0,recent:async()=>({rows:parseECB(await get(ecb+'-90d.xml',{encoding:'utf-8'}))}),full:async()=>({rows:parseECB(await get(ecb+'.xml',{encoding:'utf-8'}))})},
 jgb:{codes:terms,stale:12,min:-10,recent:async()=>({rows:parseJGB(await get(mof+'jgbcm.csv',{encoding:'shift_jis'}))}),
  // The history file ends with the previous month, so the current month is added to it.
  full:async()=>({rows:[...parseJGB(await get(mof+'data/jgbcm_all.csv',{encoding:'shift_jis'})),...parseJGB(await get(mof+'jgbcm.csv',{encoding:'shift_jis'}))]})},
 treasury:{codes:terms,stale:8,min:-10,
  // One file per year. In the first days of January the new file may not exist yet.
  recent:async today=>{
   const year=Number(today.slice(0,4)),early=today.slice(5)<='01-10',xml=await get(treasury(year),{encoding:'utf-8',missing:early}),rows=xml===null?[]:parseTreasury(xml)
   return {rows:early?[...parseTreasury(await get(treasury(year-1),{encoding:'utf-8'})),...rows]:rows}
  },
  full:async today=>{
   const rows=[]
   for(let y=Number(start.slice(0,4));y<=Number(today.slice(0,4));y++){const xml=await get(treasury(y),{encoding:'utf-8',missing:today.startsWith(y+'-01')});if(xml)rows.push(...parseTreasury(xml))}
   return {rows}
  }},
 // The WTI spot price was below zero on 2020-04-20.
 wti:{codes:['wti'],stale:21,min:-100,recent:eia('pet/hist_xls/RWTCd.xls','RWTC')},
 brent:{codes:['brent'],stale:21,min:0,recent:eia('pet/hist_xls/RBRTEd.xls','RBRTE')},
 natgas:{codes:['natgas'],stale:21,min:0,recent:eia('ng/hist_xls/RNGWHHDd.xls','RNGWHHD')}
}
