// Every market on the site. The build and the browser both read this list, so a name, its kind and its delay are written once.
// [id, name, TradingView symbol, kind, delay]   kind and delay are shown on every card.
// Each symbol was seen to draw in the official widget on 2026-12-20. Those that did not are in `missing` with the reason.
export const kinds={spot:['現物','取引所などが算出する指数そのもの'],cfd:['CFD','差金決済取引の価格。取引所の指数や先物とは別の値'],future:['先物','取引所の先物（期近）'],etf:['ETF','指数などに連動する上場投資信託の価格。指数の値ではない'],
 fx:['為替','FX会社・情報提供元の気配値'],metal:['スポット','店頭の現物価格にもとづくCFD'],crypto:['暗号資産','取引所の約定価格'],official:['公表値','公的機関の日次の公表値'],calc:['計算値','公表値から当サイトが計算']}
export const delays={live:['リアルタイム','配信元から届くと動く'],late:['遅延','取引所の規則により遅れて表示'],close:['終値','1日1回、終値だけを表示'],day:['日次','公表後に1日3回取り込み']}
export const groups=[
 {id:'japan',title:'日本の株価指数',tab:'日本',items:[
  ['nikkei','日経平均','INDEX:NKY','spot','close'],['jp225','日経225 CFD','OANDA:JP225YJPY','cfd','live'],['nk225f','日経225先物','OSE:NK2251!','future','late'],['topixf','TOPIX先物','OSE:TOPIX1!','future','late']]},
 {id:'us',title:'米国の株価指数',tab:'米国',items:[
  ['us30','NYダウ CFD','OANDA:US30USD','cfd','live'],['spx500','S&P500 CFD','OANDA:SPX500USD','cfd','live'],['nas100','NASDAQ100 CFD','OANDA:NAS100USD','cfd','live'],['us2000','ラッセル2000 CFD','OANDA:US2000USD','cfd','live'],
  ['vix','VIX CFD','CAPITALCOM:VIX','cfd','live'],['oneq','NASDAQ総合 連動ETF','NASDAQ:ONEQ','etf','late'],['soxq','SOX 連動ETF','NASDAQ:SOXQ','etf','late']]},
 {id:'europe',title:'欧州の株価指数',tab:'欧州',items:[
  ['dax','ドイツDAX','XETR:DAX','spot','close'],['de40','ドイツ40 CFD','CAPITALCOM:GER40','cfd','live'],['uk100','英国100 CFD','OANDA:UK100GBP','cfd','live'],['cac40','フランスCAC40','EURONEXT:PX1','spot','late'],
  ['sx5e','EURO STOXX 50','STOXX:SX5E','spot','late'],['ftsemib','イタリアFTSE MIB','INDEX:FTSEMIB','spot','close'],['ibex35','スペインIBEX35','BME:IBC','spot','late']]},
 {id:'asia',title:'アジア・その他の株価指数',tab:'アジア',items:[
  ['shcomp','上海総合','SSE:000001','spot','close'],['cn50','中国A50 CFD','OANDA:CN50USD','cfd','live'],['hsi','香港ハンセン','HSI:HSI','spot','close'],['hk33','香港33 CFD','OANDA:HK33HKD','cfd','live'],
  ['taiex','台湾加権','INDEX:TAIEX','spot','close'],['ewy','韓国株ETF','AMEX:EWY','etf','late'],['sensex','インドSENSEX','BSE:SENSEX','spot','close'],['indy','NIFTY50 連動ETF','NASDAQ:INDY','etf','late'],
  ['au200','豪州200 CFD','OANDA:AU200AUD','cfd','live'],['ibov','ブラジル ボベスパ','BMFBOVESPA:IBOV','spot','late']]},
 {id:'fx',title:'為替',tab:'為替',items:[
  ['usdjpy','ドル円','OANDA:USDJPY','fx','live'],['eurjpy','ユーロ円','OANDA:EURJPY','fx','live'],['gbpjpy','ポンド円','OANDA:GBPJPY','fx','live'],['audjpy','豪ドル円','OANDA:AUDJPY','fx','live'],
  ['nzdjpy','NZドル円','OANDA:NZDJPY','fx','live'],['cadjpy','カナダドル円','OANDA:CADJPY','fx','live'],['chfjpy','スイスフラン円','OANDA:CHFJPY','fx','live'],['cnhjpy','人民元円（オフショア）','FX_IDC:CNHJPY','fx','live'],
  ['mxnjpy','メキシコペソ円','FX_IDC:MXNJPY','fx','live'],['zarjpy','南アランド円','OANDA:ZARJPY','fx','live'],['eurusd','ユーロドル','OANDA:EURUSD','fx','live'],['gbpusd','ポンドドル','OANDA:GBPUSD','fx','live'],
  ['audusd','豪ドル米ドル','OANDA:AUDUSD','fx','live'],['usdcnh','ドル人民元（オフショア）','OANDA:USDCNH','fx','live'],['dxy','ドル指数 CFD','CAPITALCOM:DXY','cfd','live']]},
 {id:'commodities',title:'商品',tab:'商品',items:[
  ['gold','金','OANDA:XAUUSD','metal','live'],['silver','銀','OANDA:XAGUSD','metal','live'],['platinum','プラチナ','OANDA:XPTUSD','metal','live'],['palladium','パラジウム','OANDA:XPDUSD','metal','live'],
  ['copper','銅 CFD','OANDA:XCUUSD','cfd','live'],['wti','WTI原油 CFD','OANDA:WTICOUSD','cfd','live'],['brent','ブレント原油 CFD','OANDA:BCOUSD','cfd','live'],['natgas','天然ガス CFD','OANDA:NATGASUSD','cfd','live'],
  ['wheat','小麦 CFD','OANDA:WHEATUSD','cfd','live'],['soybean','大豆 CFD','OANDA:SOYBNUSD','cfd','live'],['corn','トウモロコシ CFD','OANDA:CORNUSD','cfd','live']]},
 {id:'crypto',title:'暗号資産',tab:'暗号資産',items:[
  ['btc','ビットコイン','COINBASE:BTCUSD','crypto','live'],['eth','イーサリアム','COINBASE:ETHUSD','crypto','live'],['xrp','リップル XRP','COINBASE:XRPUSD','crypto','live'],['sol','ソラナ SOL','COINBASE:SOLUSD','crypto','live']]},
 // Official figures, drawn from data/ by the build. There is no widget for government bond yields.
 {id:'bonds',title:'国債利回り',tab:'国債利回り',items:[
  ...[2,5,10,20,30].map(y=>['us'+y+'y','米国債'+y+'年',null,'official','day']),...[2,5,10,20,30].map(y=>['jp'+y+'y','日本国債'+y+'年',null,'official','day']),
  ['de10y','ドイツ国債10年',null,'official','day'],['gb10y','英国債10年',null,'official','day']]},
 {id:'gaps',title:'金利差',tab:'金利差',items:[
  ['gap10','日米金利差（10年）',null,'calc','day'],['gap2','日米金利差（2年）',null,'calc','day'],['us10-2','米国 長短金利差（10年−2年）',null,'calc','day'],['us10-3m','米国 長短金利差（10年−3か月）',null,'calc','day'],
  ['jp10-2','日本 長短金利差（10年−2年）',null,'calc','day'],['jp30-10','日本 超長期（30年−10年）',null,'calc','day']]}
].map(g=>({...g,items:g.items.map(([id,name,symbol,kind,delay])=>({id,name,symbol,kind,delay,group:g.id}))}))
export const items=groups.flatMap(g=>g.items)
export const find=id=>items.find(i=>i.id===id)
// The page of this site that explains a market, where there is one.
export const pages={nikkei:'nikkei225',jp225:'nikkei225',nk225f:'nikkei225',us30:'dow',spx500:'sp500',nas100:'nasdaq',oneq:'nasdaq',vix:'vix',usdjpy:'usdjpy',dxy:'dxy',gold:'gold',wti:'oil',brent:'oil',
 ...Object.fromEntries([2,5,10,20,30].flatMap(y=>[['us'+y+'y','us-bonds'],['jp'+y+'y','jp-bonds']])),gap10:'interest-rate-gap',gap2:'interest-rate-gap','us10-2':'us-bonds','us10-3m':'us-bonds','jp10-2':'jp-bonds','jp30-10':'jp-bonds'}
// First view of the standard page, and what compact, list and full screen show until a visitor chooses.
export const major=['jp225','us30','spx500','nas100','vix','hk33','usdjpy','eurjpy','gold','wti','btc','gap10']
export const starter=['jp225','nk225f','topixf','us30','spx500','nas100','us2000','vix','de40','uk100','hk33','cn50','usdjpy','eurjpy','gbpjpy','audjpy','eurusd','dxy','gold','wti','btc','us10y','jp10y','gap10']
// Symbols offered in the large daily chart.
export const featured=['jp225','us30','spx500','nas100','usdjpy','gold','btc']
export const ranges=[['1D','1日'],['1M','1か月'],['3M','3か月'],['12M','1年'],['60M','5年']]
// A market with closing prices only cannot draw one day or one month; asking for it also stops the other charts on the page.
export const frame=(item,range)=>item.delay==='close'&&(range==='1D'||range==='1M')?'3M':range
// Wanted, but not possible with the official widget or with data that may be republished.
const closed='公式ウィジェットでは「TradingViewでのみ利用可能」と表示され、埋め込めない'
export const missing=[
 ['TOPIX（現物）',closed,'TOPIX先物を掲載'],['東証グロース市場250指数','公式ウィジェットに該当する銘柄がない',''],['日経平均VI','公式ウィジェットに該当する銘柄がない',''],
 ['NYダウ・S&P500・NASDAQ100・ラッセル2000（現物）',closed,'CFDを掲載'],['NASDAQ総合（現物）',closed,'連動ETF（ONEQ）を掲載'],['SOX（現物）',closed,'連動ETF（SOXQ）を掲載'],['VIX（現物）',closed,'VIX CFDを掲載'],
 ['ダウ先物・S&P500先物・NASDAQ100先物',closed,'CFDを掲載'],['FTSE100（現物）',closed,'英国100 CFDを掲載'],['韓国KOSPI',closed,'韓国株ETF（EWY）を掲載。KOSPIとは別の指数に連動'],
 ['インドNIFTY50（現物）',closed,'連動ETF（INDY）を掲載'],['豪州ASX200（現物）',closed,'豪州200 CFDを掲載'],['ICEドル指数 DXY（現物）',closed,'ドル指数 CFDと、当サイト計算の参考値を掲載'],
 ['イタリア国債10年','日次の公表値で、再掲載の条件を確認できたものがない',''],['豪州国債10年','豪州準備銀行のサイトが自動取得を受け付けない','']
]
