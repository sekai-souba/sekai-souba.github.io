import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {merge,tidy} from '../scripts/update.mjs'
import {parseECB,parseJGB,parseTreasury,parseEIA,sources} from '../scripts/sources.mjs'
import {releases} from '../src/lib/events.mjs'
const one={codes:['x'],min:0}
test('new rows are added to the saved rows',()=>assert.deepEqual(merge({'2026-12-01':[100],'2026-12-02':[101]},{'2026-12-02':[101],'2026-12-03':[102]}),{'2026-12-01':[100],'2026-12-02':[101],'2026-12-03':[102]}))
test('a file that does not overlap, disagrees or is older is refused',()=>{
 assert.throws(()=>merge({'2026-12-01':[100]},{'2026-12-03':[100]}),/overlap/)
 assert.throws(()=>merge({'2026-12-01':[100]},{'2026-12-01':[150]}),/disagrees/)
 assert.throws(()=>merge({'2026-12-01':[100],'2026-12-02':[100]},{'2026-12-01':[100]}),/older/)
})
test('impossible dates and values are refused',()=>{
 for(const row of [['2026-02-30',[1]],['2999-01-01',[1]],['2026/12/01',[1]],['2026-12-01',[NaN]],['2026-12-01',[-1]],['2026-12-01',[1,2]]])assert.throws(()=>tidy([row],one))
})
test('an error page or a file in another format is refused',()=>{
 const html='<!DOCTYPE html><html><body>Access Denied</body></html>'
 for(const f of [parseECB,parseJGB,parseTreasury])assert.throws(()=>f(html))
 assert.throws(()=>parseEIA(Buffer.from(html),'RWTC'))
})
test('the ministry file is read by its column names, with Japanese era dates',()=>{
 const csv='title\n基準日,1年,2年,3年,4年,5年,6年,7年,8年,9年,10年,15年,20年,25年,30年,40年\nR8.12.1,1,2,3,4,5,6,7,8,9,10,15,20,25,30,40\nR8.12.2,-,2,3,4,5,6,7,8,9,10,15,20,25,30,40\n※note,,\n'
 assert.deepEqual(parseJGB(csv),[['2026-12-01',[1,2,3,5,7,10,20,30]]])
})
test('the saved data is complete and in date order',()=>{
 for(const [k,s] of Object.entries(sources)){
  const {codes,rows}=JSON.parse(readFileSync(new URL('../data/'+k+'.json',import.meta.url),'utf8')),days=Object.keys(rows)
  assert.deepEqual(codes,s.codes);assert.ok(days.length>2000)
  assert.deepEqual(Object.keys(tidy(Object.entries(rows),s)),days)
 }
 const {events,checked,failed}=JSON.parse(readFileSync(new URL('../data/calendar.json',import.meta.url),'utf8'))
 assert.ok(events.length&&events.every(([at,key],i)=>/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(at)&&releases[key]&&(!i||events[i-1][0]<=at)))
 assert.deepEqual(new Set(Object.keys(checked)),new Set(Object.values(releases).map(r=>r[3])));assert.ok(Array.isArray(failed))
})
