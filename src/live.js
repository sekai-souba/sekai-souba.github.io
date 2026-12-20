// Realtime board. Every price is drawn by TradingView's official embed inside its own frame; nothing is read from it or stored.
const groups=[
 ['stocks','株価指数','CFD価格・取引所の指数とは別',[
  ['日経225 CFD','OANDA:JP225YJPY'],['NYダウ CFD','OANDA:US30USD'],['S&P500 CFD','OANDA:SPX500USD'],['NASDAQ100 CFD','OANDA:NAS100USD'],
  ['ラッセル2000 CFD','OANDA:US2000USD'],['VIX CFD','CAPITALCOM:VIX'],['ドイツ40 CFD','CAPITALCOM:GER40'],['英国100 CFD','OANDA:UK100GBP']]],
 ['fx','為替','',[
  ['ドル円','OANDA:USDJPY'],['ユーロ円','OANDA:EURJPY'],['ポンド円','OANDA:GBPJPY'],['豪ドル円','OANDA:AUDJPY'],
  ['ユーロドル','OANDA:EURUSD'],['ポンドドル','OANDA:GBPUSD'],['豪ドル米ドル','OANDA:AUDUSD'],['ドル指数 CFD','CAPITALCOM:DXY']]],
 ['commodities','商品','原油・天然ガス・銅はCFD価格',[
  ['金','OANDA:XAUUSD'],['銀','OANDA:XAGUSD'],['WTI原油 CFD','OANDA:WTICOUSD'],['ブレント原油 CFD','OANDA:BCOUSD'],
  ['天然ガス CFD','OANDA:NATGASUSD'],['銅 CFD','OANDA:XCUUSD']]],
 ['crypto','暗号資産','',[['ビットコイン','COINBASE:BTCUSD'],['イーサリアム','COINBASE:ETHUSD']]]
]
// Symbols offered in the large daily chart.
const featured=['OANDA:JP225YJPY','OANDA:US30USD','OANDA:SPX500USD','OANDA:NAS100USD','OANDA:USDJPY','OANDA:XAUUSD','COINBASE:BTCUSD']
const source='https://s3.tradingview.com/external-embedding/embed-widget-'
const el=(tag,name,text)=>{const e=document.createElement(tag);if(name)e.className=name;if(text)e.textContent=text;return e}
let range='1D'
try{range=localStorage.getItem('range')||range}catch{}
const cards=[]
function embed(place,name,path,widget,options){
 const box=el('div','tradingview-widget-container'),inner=el('div','tradingview-widget-container__widget'),credit=el('div','tradingview-widget-copyright'),a=el('a','','チャート'),script=el('script')
 a.href='https://jp.tradingview.com/'+path+'/';a.rel='noopener nofollow';a.target='_blank'
 a.title=name+'を TradingView で開く';credit.append(a,' by TradingView')
 script.src=source+widget+'.js';script.async=true
 script.textContent=JSON.stringify({width:'100%',height:'100%',locale:'ja',autosize:true,...options})
 script.onerror=()=>box.prepend(el('p','failed','チャートを読み込めませんでした。時間をおいて再読み込みしてください。'))
 box.append(inner,credit,script);place.replaceChildren(box)
}
const chart=(place,{name,symbol},widget,options)=>embed(place,name+'のチャート','symbols/'+symbol.replace(':','-'),widget,{symbol,...options})
function load(card){chart(card.box,card,'mini-symbol-overview',{dateRange:range,colorTheme:'dark',isTransparent:true,largeChartUrl:''});card.shown=range}
// Frames start only when they come near the screen, so the first view is quick on a phone.
const seen=new IntersectionObserver(list=>{for(const e of list){const card=cards.find(c=>c.box===e.target);card.near=e.isIntersecting;if(card.near&&card.shown!==range)load(card)}},{rootMargin:'400px 0px'})
const board=document.querySelector('#board')
for(const [id,title,note,items] of groups){
 const section=el('section'),head=el('div','heading'),grid=el('div','grid')
 section.id=id;head.append(el('h2','',title));if(note)head.append(el('small','',note))
 for(const [name,symbol] of items){const tile=el('article','card'),box=el('div','frame');tile.append(el('h3','',name),box);grid.append(tile);cards.push({name,symbol,box});seen.observe(box)}
 section.append(head,grid);board.append(section)
}
const live=document.querySelector('#live .frame'),picks=document.querySelector('#live .bar')
function feature(symbol){
 const card=cards.find(c=>c.symbol===symbol)
 for(const b of picks.children)b.setAttribute('aria-pressed',String(b.value===symbol))
 chart(live,card,'advanced-chart',{interval:'D',timezone:'Asia/Tokyo',theme:'dark',style:'1',backgroundColor:'#0c1622',gridColor:'#172536',allow_symbol_change:false,hide_side_toolbar:true,save_image:false})
}
for(const symbol of featured){const b=el('button','',cards.find(c=>c.symbol===symbol).name);b.value=symbol;b.onclick=()=>feature(symbol);picks.append(b)}
feature(featured[0])
// One table whose figures change as prices arrive. It is below the charts, so it also waits until it comes near the screen.
const quotes=document.querySelector('#quotes .frame'),table=()=>embed(quotes,'市場の一覧','markets','market-quotes',{colorTheme:'dark',isTransparent:true,showSymbolLogo:true,
 symbolsGroups:groups.map(([,title,,items])=>({name:title,symbols:items.map(([displayName,name])=>({name,displayName}))}))})
new IntersectionObserver((list,watch)=>{if(list.some(e=>e.isIntersecting)){watch.disconnect();table()}},{rootMargin:'400px 0px'}).observe(quotes)
const buttons=[...document.querySelectorAll('[data-range]')]
function mark(){for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.range===range))}
for(const b of buttons)b.onclick=()=>{range=b.dataset.range;try{localStorage.setItem('range',range)}catch{};mark();for(const c of cards)if(c.near)load(c)}
mark()
const time=new Intl.DateTimeFormat('ja-JP',{timeZone:'Asia/Tokyo',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'}),clock=document.querySelector('#clock')
const tick=()=>{clock.textContent=time.format(Date.now())+' JST'};tick();setInterval(tick,1000)
