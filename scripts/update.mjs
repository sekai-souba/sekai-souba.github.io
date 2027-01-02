// node scripts/update.mjs          fetches the latest official figures into data/
// node scripts/update.mjs --full   reads the whole history of every source again
// node scripts/update.mjs --check  fetches nothing; exits with an error when something needs attention
// A source that fails keeps its saved figures, and the page says so.
import {readFileSync,writeFileSync,renameSync,existsSync} from 'node:fs'
import {sources,start} from './sources.mjs'
import {refresh,ending,holidays} from './calendar.mjs'
const at=f=>new URL('../data/'+f,import.meta.url),read=f=>existsSync(at(f))?JSON.parse(readFileSync(at(f),'utf8')):null
const save=(f,text)=>{writeFileSync(at(f+'.tmp'),text);renameSync(at(f+'.tmp'),at(f))}
const check=(ok,why)=>{if(!ok)throw Error(why)}
const today=()=>new Date(Date.now()+9*36e5).toISOString().slice(0,10),last=rows=>Object.keys(rows).at(-1)
export function tidy(pairs,{codes,min}){
 const rows={}
 for(const [d,v] of pairs){
  check(/^\d{4}-\d\d-\d\d$/.test(d)&&new Date(d).toISOString().slice(0,10)===d&&d<=today(),'bad date '+d)
  if(d<start)continue
  check(Array.isArray(v)&&v.length===codes.length&&v.every(n=>Number.isFinite(n)&&n>min&&n<1e6),'bad value on '+d)
  rows[d]=v
 }
 return Object.fromEntries(Object.entries(rows).sort(([a],[b])=>a<b?-1:1))
}
// The new file must overlap the saved rows and agree with them (2%); another unit or another series would not.
export function merge(saved,fresh){
 if(!saved)return fresh
 const shared=Object.keys(fresh).filter(d=>saved[d]).slice(-60)
 check(shared.length,'no overlap with the saved rows')
 check(shared.every(d=>fresh[d].every((n,i)=>Math.abs(n-saved[d][i])<=0.02*Math.abs(saved[d][i])+0.02)),'disagrees with the saved rows')
 check(last(fresh)>=last(saved),'older than the saved rows')
 return Object.fromEntries(Object.entries({...saved,...fresh}).sort(([a],[b])=>a<b?-1:1))
}
// Is the latest figure older than the source allows on this day?
export function overdue({stale,pause},latest,day){
 if((Date.parse(day)-Date.parse(latest))/864e5<=stale)return false
 if(!pause)return true
 const [first,end]=pause,year=Number(day.slice(0,4)),winter=day.slice(5)<=end?year-1:year
 return !(latest>=winter+'-'+first&&day<=(winter+1)+'-'+end)
}
async function one(k,s,status,whole){
 const saved=read(k+'.json')?.rows??null
 try{
  let got=await (whole&&s.full||s.recent)(today()),fresh=tidy(got.rows,s)
  // A month or year file that starts after the last saved day may have skipped some days.
  if(s.full&&!whole&&(!saved||Object.keys(fresh)[0]>last(saved)||!Object.keys(fresh).length)){got=await s.full(today());fresh=tidy(got.rows,s)}
  if(!saved||whole)check(Object.keys(fresh).length>2000,'history too short')
  const rows=merge(saved,fresh)
  save(k+'.json','{"codes":'+JSON.stringify(s.codes)+',"rows":{\n'+Object.entries(rows).map(([d,v])=>'"'+d+'":'+JSON.stringify(v)).join(',\n')+'\n}}\n')
  status[k]={at:new Date().toISOString(),failed:false,released:got.released??null}
  console.log(k,'ok',last(rows),Object.keys(rows).length+' days','+'+(Object.keys(rows).length-Object.keys(saved??{}).length))
 }catch(e){
  status[k]={...status[k]??{at:null,released:null},failed:true}
  console.error(k,'FAILED, saved figures kept:',e.cause?.code??e.message)
 }
}
const keys=Object.keys(sources)
if(import.meta.main&&process.argv.includes('--check')){
 const status=read('status.json')??{},problems=[]
 for(const k of keys){
  const d=last(read(k+'.json').rows)
  if(status[k]?.failed)problems.push(k+': the last fetch failed')
  if(overdue(sources[k],d,today()))problems.push(k+': latest figure is from '+d)
 }
 problems.push(...ending(read('calendar.json'),today()),...holidays(read('markets.json').markets,today()))
 if(problems.length){console.error(problems.join('\n'));process.exit(1)}
 console.log('all sources current')
}else if(import.meta.main){
 const status=read('status.json')??{}
 for(const k of keys)await one(k,sources[k],status,process.argv.includes('--full'))
 save('status.json',JSON.stringify(status,null,1)+'\n')
 await refresh()
}
