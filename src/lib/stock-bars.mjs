// Import plain data only. Never insert imported HTML into the document.
const fail=message=>{throw new Error(message)}
const aliases=[
 ['code','コード','銘柄コード','証券コード'],['date','年月日','日付','取引日'],['open','始値'],
 ['high','高値'],['low','安値'],['close','終値'],['volume','出来高','出来高(株)'],
 ['name','銘柄名','会社名'],['sector','業種','業種名']
]
function dayKey(s){
 const m=/^(\d{4})([-/]?)(\d{1,2})\2(\d{1,2})$/.exec(s)
 if(!m||(!m[2]&&s.length!==8))return null
 const day=m[1]+'-'+m[3].padStart(2,'0')+'-'+m[4].padStart(2,'0')
 const date=new Date(day+'T00:00:00Z')
 return Number.isFinite(+date)&&date.toISOString().slice(0,10)===day?day:null
}
function fields(line,n){
 const cells=[]
 let i=0
 do{
  let s=''
  if(line[i]==='"'){
   i++
   for(;;){
    const k=line.indexOf('"',i)
    if(k===-1)fail(n+'行目の引用符を確認してください。')
    s+=line.slice(i,k)
    i=k+1
    if(line[i]!=='"')break
    s+='"';i++
   }
   if(i<line.length&&line[i]!==',')fail(n+'行目の区切りを確認してください。')
  }else{
   const k=line.indexOf(',',i)
   s=line.slice(i,k<0?line.length:k)
   if(s.includes('"'))fail(n+'行目の引用符を確認してください。')
   i=k<0?line.length:k
  }
  cells.push(s.trim())
  if(cells.length>100)fail('列数が多すぎます。')
  i++
 }while(i<=line.length)
 return cells
}
function numeric(s){
 if(!s)return null
 if(!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(s))return NaN
 return Number(s.replaceAll(',',''))
}
function csv(text,add){
 const rows=text.trim().split(/\r\n?|\n/)
 if(rows.length>500001)fail('CSV は50万行以内に分けてください。')
 const header=fields(rows[0],1).map(v=>v.normalize('NFKC').toLowerCase())
 const idx=aliases.map(names=>header.findIndex(h=>names.includes(h)))
 if(idx.slice(0,7).includes(-1))fail('列名を確認してください。コード・日付・始値・高値・安値・終値・出来高の列が必要です。')
 for(let i=1;i<rows.length;i++){
  if(!rows[i].trim())continue
  const cells=fields(rows[i],i+1)
  if(cells.length!==header.length)fail((i+1)+'行目の列数が先頭行と異なります。')
  const [code,date,o,h,l,c,v,name,sector]=idx.map(k=>cells[k])
  add(code,date,[o,h,l,c,v].map(numeric),name,sector,(i+1)+'行目')
 }
 return {}
}
const unescapeLabel=s=>s.replaceAll('&quot;','"').replaceAll('&#x27;',"'").replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&')
function wall(text,add){
 const marker='<script type="application/json" id="eod">'
 const pos=text.indexOf(marker),end=text.indexOf('</script>',pos+marker.length)
 if(pos<0||end<0)fail('日足データを含む一覧 HTML を選んでください。')
 const data=JSON.parse(text.slice(pos+marker.length,end))
 if(!data?.records||Array.isArray(data.records)||typeof data.records!=='object')fail('日足の形式を確認してください。')
 const labels=new Map()
 for(const m of text.matchAll(/<li data-code="([0-9A-Z]{4})">[^]{0,100}?<small>([^<]{0,100})<\/small>[^]{0,400}?<h2 title="([^"]{0,150})"/g)){
  labels.set(m[1],[unescapeLabel(m[3]),unescapeLabel(m[2])])
 }
 for(const [date,record] of Object.entries(data.records)){
  if(record.kind==='closed')continue
  if(!record.bars||typeof record.bars!=='object')fail('日足の形式を確認してください。')
  for(const [code,bar] of Object.entries(record.bars)){
   const [name,sector]=labels.get(code)??[]
   add(code,date,bar,name,sector,'一覧データ')
  }
 }
 const splits=data.splits??{}
 for(const events of Object.values(splits)){
  if(!Array.isArray(events)||events.some(event=>!Array.isArray(event)||typeof event[0]!=='string'||!dayKey(event[0])))fail('分割情報の形式を確認してください。')
 }
 return splits
}
export function readDaily(text,html=false,now=Date.now()){
 const stocks=new Map(),dates=new Set(),today=new Date(now+9*3600000).toISOString().slice(0,10)
 function add(raw,date,b,name='',sector='',row){
  const code=raw.toUpperCase(),day=dayKey(date)
  if(!/^[0-9][0-9A-Z]{3}$/.test(code)||!day||day>today)fail(row+'の4桁のコードまたは取引日を確認してください。')
  if(b!==null){
   if(!Array.isArray(b)||b.length!==5||b.slice(0,4).some(v=>!Number.isFinite(v)||v<=0||v>1e12)||
     b[1]<Math.max(b[0],b[2],b[3])||b[2]>Math.min(b[0],b[3])||
     (b[4]!==null&&(!Number.isFinite(b[4])||b[4]<0||b[4]>Number.MAX_SAFE_INTEGER)))fail(row+'の四本値または出来高が不正です。')
  }
  if(!stocks.has(code))stocks.set(code,{code,name:'',sector:'',byDay:new Map()})
  const item=stocks.get(code)
  if(item.byDay.has(day))fail(row+'に同じ銘柄と日付の重複があります。')
  item.byDay.set(day,b)
  if(name)item.name=name.slice(0,120)
  if(sector)item.sector=sector.slice(0,80)
  dates.add(day)
  if(stocks.size>1000||dates.size>5000||stocks.size*dates.size>1500000)fail('一度に表示する銘柄数または日数を減らしてください。')
 }
 const splits=html?wall(text,add):csv(text,add)
 const days=[...dates].sort()
 if(!days.length||![...stocks.values()].some(s=>[...s.byDay.values()].some(Boolean)))fail('表示できる日足がありません。')
 const items=Array.from(stocks.values(),({code,name,sector,byDay})=>({
  code,name,sector,bars:days.map(d=>byDay.get(d)??null),splits:splits[code]??[]
 }))
 return {days,items}
}
export function series(bars){
 const jumps=new Set(),sums=[0,0,0]
 const bands=Array(bars.length).fill(null),rsi=Array(bars.length).fill(null),bias=Array(bars.length).fill(null)
 let run=0,gain=0,loss=0
 const means=bars.map((b,i)=>{
  if(!b){run=0;return []}
  if(bars[i-1]&&Math.abs(b[3]/bars[i-1][3]-1)>=.35){jumps.add(i);run=0}
  if(!run){sums.fill(0);gain=0;loss=0}
  run++
  const avg=[5,25,75].map((n,k)=>{
   sums[k]+=b[3]
   if(run>n)sums[k]-=bars[i-n][3]
   return run<n?null:sums[k]/n
  })
  if(avg[1]!==null)bias[i]=(b[3]/avg[1]-1)*100
  // Twenty closes, population standard deviation. Center before squaring.
  if(run>=20){
   let center=0,variance=0
   for(let j=i-19;j<=i;j++)center+=bars[j][3]
   center/=20
   for(let j=i-19;j<=i;j++)variance+=(bars[j][3]-center)**2
   const width=2*Math.sqrt(variance/20)
   bands[i]=[center-width,center,center+width]
  }
  // Wilder's RSI starts with the arithmetic mean of fourteen price changes.
  if(run>1){
   const change=b[3]-bars[i-1][3]
   const up=Math.max(0,change),down=Math.max(0,-change)
   if(run<=15){
    gain+=up;loss+=down
    if(run===15){gain/=14;loss/=14}
   }else{
    gain=(13*gain+up)/14;loss=(13*loss+down)/14
   }
   if(run>=15)rsi[i]=gain+loss===0?50:100*gain/(gain+loss)
  }
  return avg
 })
 return {means,jumps,bands,rsi,bias}
}
export function firstDay(days,months){
 const end=new Date(days.at(-1)+'T00:00:00Z'),d=end.getUTCDate()
 end.setUTCDate(1)
 end.setUTCMonth(end.getUTCMonth()-months)
 const last=new Date(Date.UTC(end.getUTCFullYear(),end.getUTCMonth()+1,0)).getUTCDate()
 end.setUTCDate(Math.min(d,last))
 const cutoff=end.toISOString().slice(0,10)
 return days.findIndex(day=>day>=cutoff)
}
