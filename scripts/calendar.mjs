// Run by scripts/update.mjs, or alone with: node scripts/calendar.mjs
// Refreshes data/calendar.json from the official schedules that can be read automatically,
// and adds the hand-checked list in data/calendar-manual.json. A schedule that fails keeps its saved dates.
import {readFileSync,writeFileSync,renameSync,existsSync} from 'node:fs'
import {moment,local} from '../src/lib/hours.mjs'
import {releases} from '../src/lib/events.mjs'
const at=f=>new URL('../data/'+f,import.meta.url),check=(ok,why='unexpected format')=>{if(!ok)throw Error(why)}
const two=n=>String(n).padStart(2,'0'),months='January February March April May June July August September October November December'.split(' ')
const jst=ms=>{const p=local(ms,'Asia/Tokyo');return p.date+'T'+p.time}
const abroad=(date,time,tz)=>jst(moment(date,time,tz)),NY='America/New_York'
const plain=html=>html.replace(/<(script|style)\b[\s\S]*?<\/\1>/g,' ').replace(/<[^>]+>/g,'|').replace(/&nbsp;/g,' ').replace(/\s*\|[\s|]*/g,'|')
const before=(date,n)=>Number(new Date(Date.UTC(Number(date.slice(0,4)),Number(date.slice(5,7))-1-n,1)).toISOString().slice(5,7))+'月'
// U.S. Bureau of Economic Analysis: a list of release times for each report
export function parseBEA(text){
 const all=JSON.parse(text),take=(name,key,note)=>{
  const list=all[name]?.release_dates;check(Array.isArray(list)&&list.length>6&&list.every(d=>/^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(d)),name)
  return list.map(d=>[jst(Date.parse(d)),key,note(d)])
 }
 // The estimate follows from the month: the advance figure comes in the first month after the quarter, then two revisions.
 const gdp=d=>{const m=Number(d.slice(5,7)),q=Math.ceil(m/3)-1||4;return (q*3-2)+'～'+q*3+'月期・'+['速報','改定','確定'][(m-1)%3]}
 return [...take('Gross Domestic Product','usgdp',gdp),...take('Personal Income and Outlays','pce',d=>before(d,1)),...take('U.S. International Trade in Goods and Services','trade',d=>before(d,2))]
}
// Federal Reserve: the second day of each meeting; the decision is at 14:00 and the press conference at 14:30 in Washington
export function parseFOMC(html){
 const out=[]
 for(const part of html.split(/(?=\d{4} FOMC Meetings)/).slice(1)){
  const year=part.slice(0,4)
  for(const [,m,d] of part.matchAll(/fomc-meeting__month[^>]*>\s*<strong>([A-Za-z\/]+)<\/strong>[\s\S]*?fomc-meeting__date[^>]*>\s*([^<]+)</g)){
   if(/unscheduled|notation|cancel/i.test(d))continue
   const month=months.findIndex(x=>x.startsWith(m.split('/').at(-1).slice(0,3))),days=d.match(/^(\d{1,2})-(\d{1,2})\*?$/);check(month>=0&&days,'FOMC date '+m+' '+d)
   const date=year+'-'+two(month+1)+'-'+two(days[2])
   out.push([abroad(date,'14:00',NY),'fomc'],[abroad(date,'14:30',NY),'fedpress'])
  }
 }
 check(out.length>=16,'too few meetings');return out
}
// U.S. Census Bureau: each row carries its time and its month, e.g. A202701150830 … A202612
export function parseCensus(html){
 const out=[...plain(html).matchAll(/Advance Monthly Sales for Retail and Food Services\|([A-Z][a-z]+) (\d{1,2}), (\d{4})\|(\d{1,2}):(\d\d) AM\|([A-Z][a-z]+) \d{4}/g)].map(([,m,d,y,h,min,period])=>
  [abroad(y+'-'+two(months.indexOf(m)+1)+'-'+two(d),two(h)+':'+min,NY),'retail',(months.indexOf(period)+1)+'月'])
 check(out.length>=6&&out.every(e=>!e[2].startsWith('0')));return out
}
// Bank of Japan: the last day of each meeting. The time of the result is not fixed (usually around noon); the governor speaks at 15:30.
export function parseBOJ(html){
 const text=plain(html).replace(/[\s|]+/g,''),out=[]
 for(const [,year,part] of text.matchAll(/表(\d{4})年([\s\S]*?)(?=表\d{4}年|$)/g))
  for(const [,m1,,m2,d2] of part.matchAll(/(\d{1,2})月(\d{1,2})日（[月火水木金土日]）・(?:(\d{1,2})月)?(\d{1,2})日（[月火水木金土日]）/g)){
   const date=year+'-'+two(m2??m1)+'-'+two(d2)
   out.push([date+'T12:00','boj','','about'],[date+'T15:30','bojpress'])
  }
 check(out.length>=16,'too few meetings');return out
}
// European Central Bank: the second day of each monetary policy meeting; decision 14:15, press conference 14:45 in Frankfurt
export function parseECB(html){
 const out=[...plain(html).matchAll(/(\d\d)\/(\d\d)\/(\d{4})\|[^|]*monetary policy meeting[^|]*\(Day 2\), followed by press conference/g)].flatMap(([,d,m,y])=>{
  const date=y+'-'+m+'-'+d;return [[abroad(date,'14:15','Europe/Berlin'),'ecb'],[abroad(date,'14:45','Europe/Berlin'),'ecbpress']]})
 check(out.length>=8);return out
}
// Bank of England: "Thursday 4 February" below a heading with the year; the decision is at noon in London
export function parseMPC(html){
 const text=plain(html),out=[]
 for(const part of text.split(/(?=\|20\d\d (?:confirmed|provisional)? ?dates)/i).slice(1)){
  const year=part.slice(1,5)
  for(const [,d,m] of part.matchAll(/\|Thursday (\d{1,2}) ([A-Z][a-z]+)\|/g))out.push([abroad(year+'-'+two(months.indexOf(m)+1)+'-'+two(d),'12:00','Europe/London'),'boe'])
 }
 check(out.length>=8&&out.length<40);return out
}
// Cabinet Office of Japan: quarterly GDP, preliminary figures
export function parseGDP(html){
 const out=[...plain(html).matchAll(/\d{4}年(\d{1,2}-\d{1,2})月期（([12])次速報）\|(\d{4})（[^）]*）年(\d{1,2})月(\d{1,2})日（[^）]*）\|(\d{1,2})時(\d{1,2})分/g)].map(([,q,n,y,m,d,h,min])=>[y+'-'+two(m)+'-'+two(d)+'T'+two(h)+':'+two(min),'jpgdp',q.replace('-','～')+'月期・'+n+'次速報'])
 check(out.length>=1);return out
}
export const schedules={
 BEA:['https://apps.bea.gov/API/signup/release_dates.json',parseBEA],FRB:['https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm',parseFOMC],
 '米国勢調査局':['https://www.census.gov/economic-indicators/calendar-listview.html',parseCensus],'日本銀行':['https://www.boj.or.jp/mopo/mpmsche_minu/index.htm',parseBOJ],
 ECB:['https://www.ecb.europa.eu/press/calendars/mgcgc/html/index.en.html',parseECB],'英イングランド銀行':['https://www.bankofengland.co.uk/monetary-policy/upcoming-mpc-dates',parseMPC],'内閣府':['https://www.esri.cao.go.jp/jp/sna/kouhyou/kouhyou_top.html',parseGDP]
}
// Past releases stay for a week, so that "this week" still shows them.
export function tidy(list,today){
 const keep=new Date(Date.parse(today)-8*864e5).toISOString().slice(0,10),seen=new Map()
 for(const e of list){
  check(/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(e[0])&&Number.isFinite(Date.parse(e[0]+':00+09:00'))&&releases[e[1]],'bad event '+e)
  if(e[0].slice(0,10)>=keep)seen.set(e[0]+e[1],e.length>2&&!e.slice(2).some(Boolean)?e.slice(0,2):e)
 }
 return [...seen.values()].sort((a,b)=>a[0]+a[1]<b[0]+b[1]?-1:1)
}
// Sources whose last known date is less than two weeks away need a person, or a look at why the schedule was not read.
export function ending(calendar,today){
 const last={}
 for(const [stamp,key] of calendar.events){const s=releases[key][3];last[s]=stamp.slice(0,10)>(last[s]??'')?stamp.slice(0,10):last[s]}
 return Object.keys(calendar.checked).filter(s=>!last[s]||(Date.parse(last[s])-Date.parse(today))/864e5<14).map(s=>'calendar: '+s+' ends on '+(last[s]??'(nothing)')+', add the next releases')
}
// The same for the holiday lists of the exchanges. "remind" sets a later day for one whose next list is not out yet.
export const holidays=(markets,today)=>markets.filter(m=>today>=(m.remind??new Date(Date.parse(m.until)-14*864e5).toISOString().slice(0,10))).map(m=>'markets: the holidays of '+m.exchange+' are known until '+m.until+', add the next year')
export async function refresh(){
 const read=f=>existsSync(at(f))?JSON.parse(readFileSync(at(f),'utf8')):null
 const today=jst(Date.now()).slice(0,10),saved=read('calendar.json'),manual=read('calendar-manual.json')
 const checked={...manual.checked},failed=[],events=manual.events.map(e=>[...e])
 for(const [source,[url,parse]] of Object.entries(schedules)){
  try{
   const r=await fetch(url,{signal:AbortSignal.timeout(30000)});check(r.ok,'HTTP '+r.status)
   const list=parse(await r.text());check(list.every(([,k])=>releases[k][3]===source));events.push(...list);checked[source]=today
   console.log(source,'ok',tidy(list,today).length+' upcoming')
  }catch(e){
   failed.push(source);events.push(...(saved?.events??[]).filter(([,k])=>releases[k]?.[3]===source&&!manual.events.some(m=>m[1]===k)));checked[source]=saved?.checked?.[source]??null
   console.error(source,'FAILED, saved dates kept:',e.cause?.code??e.message)
  }
 }
 const out={checked,failed,events:tidy(events,today)}
 check(out.events.length>20,'calendar too short')
 writeFileSync(at('calendar.json.tmp'),'{"checked":'+JSON.stringify(checked)+',\n"failed":'+JSON.stringify(failed)+',\n"events":[\n'+out.events.map(e=>JSON.stringify(e)).join(',\n')+'\n]}\n');renameSync(at('calendar.json.tmp'),at('calendar.json'))
}
if(import.meta.main)await refresh()
