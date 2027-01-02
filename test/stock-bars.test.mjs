import test from 'node:test'
import assert from 'node:assert/strict'
import {readDaily,series,firstDay} from '../src/lib/stock-bars.mjs'

const header='code,date,open,high,low,close,volume\n'
const first='123A,2024-02-29,3,6,2,5,0'
const sample=(records,splits={})=>'<script type="application/json" id="eod">'+JSON.stringify({records,splits})+'</script>'
test('CSV sorts trade dates and keeps missing prices and volumes distinct from zero',()=>{
 const {days,items}=readDaily(header+first+'\n456B,2024/2/28,7,8,6,7,')
 assert.deepEqual(days,['2024-02-28','2024-02-29'])
 assert.deepEqual(items[0].bars,[null,[3,6,2,5,0]])
 assert.deepEqual(items[1].bars,[[7,8,6,7,null],null])
})
test('Japanese column names and quoted CSV fields',()=>{
 const {items}=readDaily('\uFEFF日付,銘柄コード,業種,始値,高値,安値,終値,出来高,銘柄名\r\n20240229,123a,テスト,4,4,3,3,"1,000","A,B""C"')
 assert.equal(items[0].code,'123A')
 assert.equal(items[0].name,'A,B"C')
 assert.equal(items[0].bars[0][4],1000)
})
test('reject ambiguous, duplicate and invalid input',()=>{
 for(const row of ['','1234,2024-02-30,1,2,1,1,0',first+'\n'+first,first.replace('6,2','4,2'),
  first.replace('6,2','6,4'),first.replace('6,2','6,0'),first.replace('6,2','6,'),first+'x',first+'1,2',first+'",',first.replace('123A','<a/>')]){
  assert.throws(()=>readDaily(header+row))
 }
 assert.throws(()=>readDaily(first))
 assert.throws(()=>readDaily(header+first,false,Date.parse('2024-02-28T14:59Z')))
 assert.equal(readDaily(header+first,false,Date.parse('2024-02-28T15:00Z')).items.length,1)
})
test('HTML import reads only the embedded data block and text labels',()=>{
 const records={'2024-02-29':{kind:'day',bars:{'123A':[1,2,1,2,0]}}}
 const text='<li data-code="123A"><small>Test</small><h2 title="A&amp;B"></h2></li><script>throw 1</script>'+sample(records)
 const {items}=readDaily(text,true)
 assert.equal(items[0].name,'A&B')
 assert.deepEqual(items[0].bars,[[1,2,1,2,0]])
 assert.throws(()=>readDaily(sample(records,{'123A':[null]}),true))
 assert.throws(()=>readDaily('<script>throw 1</script>',true))
 assert.throws(()=>readDaily(sample({'2024-02-29':{bars:{'123A':[0,1]}}}),true))
})
test('daily moving averages use prior history, reset on gaps or large moves',()=>{
 const bars=Array.from({length:76},(_,i)=>[100+i,100+i,100+i,100+i,0])
 const {means,jumps}=series([...bars,null,bars[0],bars[75]])
 assert.deepEqual(means[3],[null,null,null])
 assert.deepEqual(means[75],[173,163,138])
 assert.equal(means[77][0],null)
 assert.deepEqual([...jumps],[78])
 assert.equal(firstDay(['2024-02-28','2024-02-29','2024-06-30'],4),1)
 assert.equal(firstDay(['2023-02-27','2023-02-28','2024-02-29'],12),1)
})
const closes=values=>values.map(v=>v===null?null:[v,v,v,v,10])
test('BB uses twenty closes and population variance, bias uses its own 25-day mean',()=>{
 const values=Array.from({length:25},(_,i)=>i%2?110:90)
 const {bands,bias}=series(closes(values))
 assert.equal(bands[18],null)
 assert.deepEqual(bands[19],[80,100,120])
 assert.equal(bias[23],null)
 assert.ok(Math.abs(bias[24]-(90/((13*90+12*110)/25)-1)*100)<1e-10)
})
test('RSI uses fourteen changes then Wilder smoothing and handles flat prices',()=>{
 const values=Array.from({length:15},(_,i)=>100+i)
 const {rsi}=series(closes([...values,112]))
 assert.equal(rsi[13],null);assert.equal(rsi[14],100)
 assert.ok(Math.abs(rsi[15]-100*13/15)<1e-10)
 assert.equal(series(closes(values.reverse())).rsi[14],0)
 assert.equal(series(closes(Array(15).fill(100))).rsi[14],50)
})
test('missing bars and large jumps restart all indicator windows',()=>{
 const {bands,rsi,bias}=series(closes([...Array(25).fill(100),null,...Array(25).fill(101),...Array(25).fill(201)]))
 for(const i of [26,51]){
  assert.equal(rsi[i+13],null);assert.equal(rsi[i+14],50)
  assert.equal(bands[i+18],null);assert.ok(bands[i+19])
  assert.equal(bias[i+23],null);assert.equal(bias[i+24],0)
 }
})
test('the complete 225-chart wall can be imported from one file',()=>{
 const rows=Array.from({length:225},(_,i)=>first.replace('123A',String(i+1000)))
 assert.equal(readDaily(header+rows.join('\n')).items.length,225)
})
