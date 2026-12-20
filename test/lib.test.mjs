import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {status,moment,local,left,sessions} from '../src/lib/hours.mjs'
import {groups,items,find,major,starter,featured,frame,pages,kinds,delays} from '../src/lib/catalog.mjs'
import {points,inversions,correlation,strength,unpack,atOrBefore} from '../src/lib/rates.mjs'
import {expand,within,releases} from '../src/lib/events.mjs'
import {fix,signed,card} from '../src/lib/card.mjs'
import {parseBill,parseBundesbank,parseBoE} from '../scripts/sources.mjs'
import {parseBEA,parseFOMC,parseCensus,parseBOJ,parseECB as parseGC,parseMPC,parseGDP,tidy,ending,holidays} from '../scripts/calendar.mjs'
// The opening hours are tested with the holiday lists as they were in December 2026.
const lists=file=>Object.fromEntries(JSON.parse(readFileSync(new URL(file,import.meta.url),'utf8')).markets.map(m=>[m.id,m])),markets=lists('markets-2026.json'),at=s=>Date.parse(s+'+09:00')
const now=(id,s)=>{const r=status(markets[id],at(s));return [r.state,r.next,r.until&&local(r.until,'Asia/Tokyo').date+' '+local(r.until,'Asia/Tokyo').time,r.sure]}
// ---- opening hours
test('Tokyo: morning, lunch, afternoon, evening, weekend and holidays',()=>{
 assert.deepEqual(now('tokyo','2026-12-21T08:59'),['closed','開場','2026-12-21 09:00',true])
 assert.deepEqual(now('tokyo','2026-12-21T09:00'),['open','昼休み','2026-12-21 11:30',true])
 assert.deepEqual(now('tokyo','2026-12-21T11:30'),['break','再開','2026-12-21 12:30',true])
 assert.deepEqual(now('tokyo','2026-12-21T15:29'),['open','閉場','2026-12-21 15:30',true])
 assert.deepEqual(now('tokyo','2026-12-21T15:30'),['closed','開場','2026-12-22 09:00',true])
 assert.deepEqual(now('tokyo','2026-12-30T16:00'),['closed','開場','2027-01-04 09:00',true]) // 31 Dec to 3 Jan closed
})
test('New York: Japan time moves by an hour with daylight saving time',()=>{
 assert.deepEqual(now('newyork','2026-12-21T23:30'),['open','閉場','2026-12-22 06:00',true])
 assert.deepEqual(now('newyork','2027-03-12T23:29'),['closed','開場','2027-03-12 23:30',true])
 assert.deepEqual(now('newyork','2027-03-15T22:30'),['open','閉場','2027-03-16 05:00',true]) // clocks changed on 14 March
 assert.deepEqual(now('newyork','2026-12-25T03:00'),['closed','開場','2026-12-28 23:30',true]) // early close at 13:00 on the 24th, then Christmas
 assert.equal(status(markets.newyork,at('2026-12-25T02:00')).short,'クリスマスイブ')
})
test('London and Frankfurt: holidays and early closes',()=>{
 assert.deepEqual(now('london','2026-12-24T21:31'),['closed','開場','2026-12-29 17:00',true])
 assert.deepEqual(now('frankfurt','2026-12-30T21:30'),['open','閉場','2026-12-30 22:00',true])
 assert.deepEqual(now('frankfurt','2026-12-24T18:00'),['closed','開場','2026-12-28 17:00',true])
})
test('Hong Kong half day has no afternoon; Shanghai after its known list is marked as a guide',()=>{
 assert.deepEqual(sessions(markets.hongkong,'2026-12-24'),[['09:30','12:00']])
 assert.deepEqual(now('hongkong','2026-12-24T13:30'),['closed','開場','2026-12-28 10:30',true])
 assert.equal(now('shanghai','2027-01-05T11:00')[3],false);assert.equal(now('shanghai','2026-12-21T11:00')[3],true)
})
test('every holiday and short day is a weekday inside the stated range',()=>{
 for(const m of Object.values(lists('../data/markets.json')))for(const d of [...Object.keys(m.holidays),...Object.keys(m.short)]){assert.ok(new Date(d).getUTCDay()%6,m.id+' '+d);if(m.id!=='shanghai'&&m.id!=='frankfurt')assert.ok(d<=m.until,m.id+' '+d)}
})
test('time left and wall clocks',()=>{
 assert.equal(left(1000),'0:01'.padStart(5,'0'));assert.equal(left(3661e3),'1:01:01');assert.equal(left(864e5+36e5),'1日 1時間')
 assert.equal(moment('2027-07-01','09:30','America/New_York'),Date.parse('2027-07-01T13:30Z'));assert.equal(moment('2027-01-04','09:30','America/New_York'),Date.parse('2027-01-04T14:30Z'))
})
// ---- catalogue
test('every market has one id, a known kind and delay, and the lists refer to existing markets',()=>{
 assert.equal(new Set(items.map(i=>i.id)).size,items.length)
 for(const i of items)assert.ok(kinds[i.kind]&&delays[i.delay]&&(i.symbol||['bonds','gaps'].includes(i.group)),i.id)
 for(const id of [...major,...starter,...featured,...Object.keys(pages)])assert.ok(find(id),id)
 for(const id of featured)assert.ok(find(id).symbol)
 assert.ok(starter.length>=12&&starter.length<=30)
})
test('a CFD, a future and an ETF say so in their name, and closing prices never ask for a short period',()=>{
 for(const i of items)if(['cfd','future','etf'].includes(i.kind))assert.match(i.name,{cfd:/CFD/,future:/先物/,etf:/ETF/}[i.kind])
 for(const i of items.filter(i=>i.delay==='close'))for(const r of ['1D','1M'])assert.equal(frame(i,r),'3M')
 assert.equal(frame(find('usdjpy'),'1D'),'1D')
 assert.match(card(find('nikkei')),/現物.*終値/);assert.ok(groups.length>8)
})
// ---- yields
const set=(codes,rows)=>({codes,rows})
test('a gap uses only the days both countries published',()=>{
 const data={treasury:set(['2Y','10Y'],{'2026-01-01':[4,5],'2026-01-02':[4,5.1],'2026-01-05':[4,5.2]}),jgb:set(['2Y','10Y','30Y'],{'2026-01-01':[1,2,3],'2026-01-05':[1,2.1,3.5]}),bill:set(['3M'],{'2026-01-01':[5.5]}),fx:set(['USD','JPY'],{'2026-01-01':[1.1,165]})}
 assert.deepEqual(points(data,'gap10'),[['2026-01-01',3],['2026-01-05',3.1]]);assert.deepEqual(points(data,'us10-3m'),[['2026-01-01',-0.5]])
 assert.deepEqual(points(data,'jp30-10'),[['2026-01-01',1],['2026-01-05',1.4]]);assert.deepEqual(points(data,'usdjpy'),[['2026-01-01',150]])
})
test('inversions, nearest earlier day and unpacking',()=>{
 assert.deepEqual(inversions([['a',1],['b',-1],['c',-2],['d',0],['e',-1]]),[['b','c',2],['e','e',1]])
 assert.equal(atOrBefore(['2026-01-01','2026-01-05'],'2026-01-04'),'2026-01-01');assert.equal(atOrBefore(['2026-01-01'],'2025-01-01'),null)
 assert.deepEqual(unpack({codes:['x'],days:[20454,1,3],cols:[[1,2,3]]}).rows,{'2026-01-01':[1],'2026-01-02':[2],'2026-01-05':[3]})
})
test('correlation and currency strength',()=>{
 const week=i=>new Date(Date.UTC(2026,0,5+7*i)).toISOString().slice(0,10),a=Array.from({length:30},(_,i)=>[week(i),Math.sin(i)])
 assert.ok(Math.abs(correlation(a,a.map(([d,v])=>[d,5-2*v]))+1)<1e-9);assert.equal(correlation(a.slice(0,10),a),null)
 const s=strength(set(['USD','JPY'],{a:[1,100],b:[1,110]}),'a','b');assert.deepEqual(s.map(x=>x[0]).at(-1),'JPY');assert.ok(Math.abs(s.reduce((n,x)=>n+x[1],0))<1e-9)
})
test('figures are rounded half up, with a sign',()=>{assert.equal(fix(2.945),'2.95');assert.equal(fix(-2.945),'-2.95');assert.equal(signed(0.04,1),'0.0');assert.equal(signed(-0.04,1),'0.0');assert.equal(signed(1.25,1),'+1.3')})
// ---- new official files
test('the new yield files are read, and another series or an error page is refused',()=>{
 assert.deepEqual(parseBundesbank('"","BBSIS.D.I.ZAR.ZI.EUR.S1311.B.A604.R10XX.R.A.A._Z._Z.A","flags"\n"","Term structure 10.0 years",""\n2026-12-17,3.19,\n2026-12-19,.,No value available\n'),[['2026-12-17',[3.19]]])
 assert.deepEqual(parseBoE('DATE,IUDMNPY\r\n15 Dec 2026,4.9374\r\n16 Dec 2026,4.9287\r\n'),[['2026-12-15',[4.9374]],['2026-12-16',[4.9287]]])
 assert.deepEqual(parseBill('<?xml version="1.0"?><feed><m:properties><d:NEW_DATE m:type="Edm.DateTime">2026-12-18T00:00:00</d:NEW_DATE><d:BC_3MONTH m:type="Edm.Double">4.42</d:BC_3MONTH></m:properties></feed>'),[['2026-12-18',[4.42]]])
 const page='<!DOCTYPE html><html><body>Access Denied</body></html>'
 for(const f of [parseBundesbank,parseBoE,parseBill])assert.throws(()=>f(page))
})
// ---- calendar
test('official schedules become Japan time',()=>{
 const d=n=>Array.from({length:7},(_,i)=>'2027-0'+(i+1)+'-'+n+'T12:30:00+00:00')
 const bea=parseBEA(JSON.stringify({'Gross Domestic Product':{release_dates:d(28)},'Personal Income and Outlays':{release_dates:d(27)},'U.S. International Trade in Goods and Services':{release_dates:d('05')}}))
 assert.deepEqual(bea[0],['2027-01-28T21:30','usgdp','10～12月期・速報']);assert.deepEqual(bea[3],['2027-04-28T21:30','usgdp','1～3月期・速報'])
 const row=(m,x)=>'<div class="fomc-meeting__month col"><strong>'+m+'</strong></div><div class="fomc-meeting__date col">'+x+'</div>'
 const fomc=parseFOMC('<h4>2027 FOMC Meetings</h4>'+row('January','26-27')+row('March','16-17*')+row('Apr/May','30-1')+row('June','8-9*')+row('July','27-28')+row('September','14-15*')+row('October','26-27')+row('December','7-8*'))
 assert.deepEqual(fomc[0],['2027-01-28T04:00','fomc']);assert.deepEqual(fomc[3],['2027-03-18T03:30','fedpress']);assert.equal(fomc[4][0].slice(0,10),'2027-05-02')
 const mpc=parseMPC('<h1>Upcoming MPC dates</h1><h2>2027 confirmed dates</h2><table>'+['4 February','18 March','29 April','17 June','29 July','16 September','4 November','16 December'].map(x=>'<tr><td>Thursday '+x+'</td><td>x</td></tr>').join('')+'</table>')
 assert.deepEqual(mpc[0],['2027-02-04T21:00','boe']);assert.deepEqual(mpc[3],['2027-06-17T20:00','boe'])
 for(const f of [parseFOMC,parseCensus,parseBOJ,parseGC,parseMPC,parseGDP])assert.throws(()=>f('<html><body>Access Denied</body></html>'))
 assert.throws(()=>parseBEA('{}'))
})
test('old releases leave, notes are kept, bad ones are refused, and a list that runs out gives a warning',()=>{
 assert.deepEqual(tidy([['2027-01-20T22:30','nfp','12月'],['2027-01-01T22:30','nfp'],['2027-01-19T12:00','boj','','about']],'2027-01-15'),[['2027-01-19T12:00','boj','','about'],['2027-01-20T22:30','nfp','12月']])
 assert.throws(()=>tidy([['2027-13-01T22:30','nfp']],'2027-01-15'));assert.throws(()=>tidy([['2027-01-20T22:30','none']],'2027-01-15'))
 const c={checked:{BLS:'2027-01-01'},events:[['2027-01-20T22:30','nfp']]};assert.equal(ending(c,'2027-01-07').length,1);assert.equal(ending(c,'2027-01-05').length,0);assert.equal(ending({checked:{ISM:'x'},events:[]},'2027-01-05').length,1)
 assert.equal(holidays([{exchange:'A',until:'2027-12-31'},{exchange:'B',until:'2026-12-31',remind:'2027-01-08'}],'2027-01-07').length,0);assert.equal(holidays([{exchange:'A',until:'2027-01-10'}],'2027-01-07').length,1)
})
test('today, tomorrow, this week and next week, from Monday, in Japan time',()=>{
 const e=s=>expand([s,'nfp']),t=at('2026-12-20T23:30') // a Sunday
 assert.ok(within(e('2026-12-20T22:30'),'today',t)&&within(e('2026-12-21T00:00'),'tomorrow',t)&&within(e('2026-12-14T08:30'),'week',t)&&!within(e('2026-12-21T08:30'),'week',t)&&within(e('2026-12-27T23:59'),'next',t)&&!within(e('2026-12-28T00:00'),'next',t))
 assert.ok(Object.values(releases).every(([title,,stars,source])=>title&&stars>=1&&stars<=3&&source))
})
