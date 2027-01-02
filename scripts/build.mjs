// node scripts/build.mjs   builds the static site in dist/ from src/ and data/. It never contacts a data source.
// SITE_URL=https://example.github.io/ adds the canonical addresses, sitemap.xml and the robots.txt line for search engines.
// PREVIEW=1 leaves the access counter out, so that looking at a local copy is not counted.
import {build} from 'esbuild'
import {readFileSync,writeFileSync,mkdirSync,rmSync,copyFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {sources} from './sources.mjs'
import {header,footer,ad,check,embeds,publisher,separate} from './shell.mjs'
import {groups,items,find,major,featured,ranges,missing} from '../src/lib/catalog.mjs'
import {card,figure,escape,signed} from '../src/lib/card.mjs'
import {points,origin,dollar} from '../src/lib/rates.mjs'
import {sessions,moment,local,addDays,known} from '../src/lib/hours.mjs'
import {expand} from '../src/lib/events.mjs'
import {event} from '../src/lib/rows.mjs'
import {site as written} from '../src/pages/index.mjs'
const root=new URL('../',import.meta.url),out=process.env.OUT?pathToFileURL(process.env.OUT+'/'):new URL('dist/',root),read=f=>readFileSync(new URL(f,root),'utf8').replaceAll('\r\n','\n'),json=f=>JSON.parse(read(f))
// OUT and ADS let the tests build elsewhere, with another advertisement file.
const config=json('site.json'),calendar=json('data/calendar.json'),status=json('data/status.json'),hours=json('data/markets.json'),ads=check(JSON.parse(readFileSync(process.env.ADS??new URL('ads.json',root),'utf8')))
const site=process.env.SITE_URL?process.env.SITE_URL.replace(/^http:/,'https:').replace(/\/*$/,'/'):null
if(site&&!/^https:\/\/[^\s"<>/]+\/$/.test(site))throw Error('SITE_URL must be an https address without a folder')
const now=Date.now(),today=local(now,'Asia/Tokyo').date
// ---- data
const data=Object.fromEntries(Object.keys(sources).map(k=>{
 const {codes,rows}=json('data/'+k+'.json'),s=status[k]??{}
 if(JSON.stringify(codes)!==JSON.stringify(sources[k].codes)||Object.keys(rows).length<2000)throw Error('Data rejected: '+k)
 return [k,{codes,rows,at:s.at??null,failed:!!s.failed,released:s.released??null}]
}))
// The reference dollar index is calculated from the ECB rates.
const fx=data.fx,col=c=>fx.codes.indexOf(c)
const usd={codes:['usd'],at:fx.at,failed:fx.failed,released:null,rows:Object.fromEntries(dollar(fx).map(([d,v])=>[d,[v]]))}
const daily={fx:data.fx,jgb:data.jgb,treasury:data.treasury,wti:data.wti,brent:data.brent,natgas:data.natgas,usd},tail=(k,n)=>Object.entries(daily[k].rows).slice(-n)
const quotes=[['usd','ドル指数（参考）','ECB算出','ECB'],['wti','WTI原油 現物','USD/bbl','現物'],['brent','ブレント原油 現物','USD/bbl','現物'],['natgas','天然ガス 現物','USD/mmBtu','現物']].map(([k,label,unit,basis])=>{
 const [[prior,[before]],[day,[price]]]=tail(k,2)
 return {k,label,unit,digits:2,price,day,basis,prior,pct:100*(price-before)/Math.abs(before)}
})
const series=Object.fromEntries(Object.entries(daily).map(([k,s])=>[k,{...s,rows:Object.fromEntries(Object.entries(s.rows).slice(-90))}]))
// Day numbers and columns instead of repeated date strings keep the files small.
const pack=(s,codes=s.codes)=>{const days=Object.keys(s.rows),rows=Object.values(s.rows);return {codes,at:s.at,failed:s.failed,days:days.map((d,i)=>(Date.parse(d)-(i?Date.parse(days[i-1]):0))/864e5),cols:codes.map(c=>rows.map(r=>r[s.codes.indexOf(c)]))}}
const some=['2Y','10Y','30Y'],history=Object.fromEntries(Object.entries(daily).map(([k,s])=>[k,pack(s,k==='jgb'||k==='treasury'?some:undefined)]))
const events=calendar.events.map(e=>expand(e)),soon=events.filter(e=>e.at>now-36e5)
// ---- scripts and styles
const entry=async(file,define={})=>(await build({absWorkingDir:fileURLToPath(root),entryPoints:[file],bundle:true,write:false,minify:true,target:'es2022',format:'iife',legalComments:'inline',charset:'utf8',define})).outputFiles[0].text
const files={}
files['app.js']=await entry('src/daily/app.ts',{__QUOTES__:JSON.stringify(quotes),__SERIES__:JSON.stringify(series),__HISTORY__:JSON.stringify(history),
 __CALENDAR__:JSON.stringify(soon.slice(0,40).map(e=>({at:e.at,title:e.title,country:e.country,stamp:e.day.slice(5).replace('-','/')+' '+(e.about?'正午ごろ':e.time)})))})
files['live.js']=await entry('src/top/main.js',{__MARKETS__:JSON.stringify(hours.markets)})
files['page.js']=await entry('src/top/page.js')
files['charts.js']=await entry('src/top/charts.js')
files['rates.js']=await entry('src/top/rates.js')
files['rates.json']=JSON.stringify({fx:pack(data.fx),jgb:pack(data.jgb),treasury:pack(data.treasury),bill:pack(data.bill),de10:pack(data.de10),gb10:pack(data.gb10)})
files['live.css']=read('src/base.css')+read('src/live.css')
files['stock-charts.css']=read('src/base.css')+read('src/stock-charts.css')
files['stock-charts.js']=await entry('src/stock-charts.js')
files['style.css']=read('src/style.css')+read('src/base.css')
const tag=f=>'/'+f+'?v='+createHash('sha256').update(files[f]).digest('hex').slice(0,10)
// ---- parts of the pages
const own=id=>{const list=points(data,id);return figure(list,origin(id))}
const cards=ids=>ids.map(id=>{const item=find(id);return card(item,item.symbol?'':own(id))}).join('')
const heading=(title,note='')=>'<div class="heading"><h2>'+title+'</h2>'+(note?'<small>'+note+'</small>':'')+'</div>'
const notes={japan:'現物指数は1日1回の終値、先物は遅延表示、CFDは取引所の指数とは別の値',us:'ダウ・S&amp;P500・NASDAQの現物指数は埋め込めないため、CFDとETFで代用',europe:'「終値」の指数は1日1回だけ更新',asia:'韓国とインドNIFTYは、指数ではなくETFの価格',fx:'FX会社・情報提供元の気配値',commodities:'金・銀などは店頭価格、原油・銅・穀物はCFD。先物とは別の値',crypto:'Coinbase・米ドル建て。土日も動きます',bonds:'公的機関の日次の公表値。前回公表値との差は1 bp＝0.01ポイント',gaps:'日米両方の値がそろう日だけで計算'}
const board=id=>{const g=groups.find(x=>x.id===id);return '<section id="'+id+'">'+heading(g.title,notes[id]+(id==='japan'?'　<a href="/stock-charts/">日本株のチャート一覧 →</a>':'')+(id==='gaps'?'　<a href="/interest-rate-gap/">詳しいグラフ →</a>':''))+'<div class="grid'+(id==='bonds'||id==='gaps'?' dense':'')+'">'+cards(g.items.map(i=>i.id))+'</div></section>'}
const strip='<ul id="hours" aria-label="証券取引所の開場状況">'+hours.markets.map(m=>'<li data-market="'+m.id+'"><b>'+m.name+'</b><span class="state"></span><span class="here">'+m.sessions.map(s=>s.join('–')).join('、')+'</span><span class="left"></span></li>').join('')+'</ul>'
// Opening hours as a table, in local time and in Japan time of the next business day. Daylight saving time is included.
function timetable(){
 const span=list=>list.map(s=>s.join('～')).join('、')
 return '<div class="scroll"><table><thead><tr><th>取引所</th><th>現地時間</th><th>日本時間（次の営業日）</th><th>次の休場・短縮（現地の日付）</th><th>出典</th></tr></thead><tbody>'+hours.markets.map(m=>{
  let d=local(now,m.tz).date;while(!sessions(m,d).length)d=addDays(d,1)
  const jst=sessions(m,d).map(s=>s.map(t=>{const p=local(moment(d,t,m.tz),'Asia/Tokyo');return (p.date>d?'翌':'')+p.time}))
  const from=local(now,m.tz).date,off=[...Object.entries(m.holidays).map(([d,n])=>[d,n+' 休場']),...Object.entries(m.short).map(([d,[t,n]])=>[d,n+' '+t+'まで'])].filter(([d])=>d>=from).sort().slice(0,3)
  return '<tr><th scope="row">'+m.exchange+'</th><td>'+span(m.sessions)+'</td><td>'+span(jst)+'</td><td>'+off.map(([d,n])=>d.slice(5).replace('-','/')+' '+n).join('<br>')+(known(m,addDays(from,60))?'':'<br>'+m.until.replaceAll('-','/')+' より後の休場日は未確認（通常の時間で参考表示）')+'</td><td><a href="'+m.source+'" target="_blank" rel="noopener">公式 ↗</a></td></tr>'
 }).join('')+'</tbody></table></div><p class="note">'+hours.checked.replaceAll('-','/')+' に各取引所の公式の予定を確認。夏時間は自動で反映します。臨時の休場や取引停止には対応していません。</p>'
}
const next='<section id="calendar">'+heading('経済指標の予定','日本時間　<a href="/calendar/">すべての予定・国別の絞り込み →</a>')+'<ol class="events">'+soon.filter(e=>e.stars>1).slice(0,8).map(event).join('')+'</ol></section>'
// The latest official figures as plain text, readable without JavaScript and by search engines.
function latest(){
 const pair=(a,b)=>r=>(b==='EUR'?1:r[col(b)])/(a==='EUR'?1:r[col(a)])
 const list=[['ドル円','usdjpy','fx',pair('USD','JPY'),2,'円','ECB参考レート'],['ユーロ円','eurjpy','fx',pair('EUR','JPY'),2,'円','ECB参考レート'],
  ...[2,10,30].map(y=>['日本国債 '+y+'年利回り','jp'+y+'y','jgb',r=>r[sources.jgb.codes.indexOf(y+'Y')],3,'%','財務省']),
  ...[2,10,30].map(y=>['米国債 '+y+'年利回り','us'+y+'y','treasury',r=>r[sources.treasury.codes.indexOf(y+'Y')],2,'%','米財務省']),
  ['WTI原油 現物','wti','wti',r=>r[0],2,'ドル/バレル','米EIA'],['ブレント原油 現物','brent','brent',r=>r[0],2,'ドル/バレル','米EIA'],['天然ガス 現物','natgas','natgas',r=>r[0],2,'ドル/百万BTU','米EIA']]
 return '<section class="latest">'+heading('国債利回り・為替・原油の最新の公表値','公的機関の日次データ・リアルタイムではありません')+'<div class="scroll"><table><thead><tr><th scope="col">項目</th><th scope="col">値</th><th scope="col">前回公表値比</th><th scope="col">基準日</th><th scope="col">出典</th></tr></thead><tbody>'+
  list.map(([name,id,k,calc,digits,unit,from])=>{
   const [[,a],[day,b]]=tail(k,2),old=calc(a),value=calc(b),move=unit==='%'?signed((value-old)*100,1)+' bp':signed(100*(value-old)/Math.abs(old),2)+'%',way=value>old?'up':value<old?'down':'flat'
   return '<tr><th scope="row"><a href="/daily.html#'+id+'">'+name+'</a></th><td>'+value.toFixed(digits)+'<small> '+unit+'</small></td><td class="'+way+'">'+move+'</td><td><time datetime="'+day+'">'+day.replaceAll('-','/')+'</time></td><td>'+from+'</td></tr>'
  }).join('')+'</tbody></table></div></section>'
}
const unsupported='<details class="more" id="unsupported"><summary>掲載できていない指数と、その理由</summary><div class="scroll"><table><thead><tr><th>項目</th><th>理由</th><th>代わりに掲載しているもの</th></tr></thead><tbody>'+missing.map(([a,b,c])=>'<tr><th scope="row">'+escape(a)+'</th><td>'+escape(b)+'</td><td>'+(escape(c)||'なし')+'</td></tr>').join('')+'</tbody></table></div></details><details class="more" id="timetable"><summary>各取引所の取引時間と休場日</summary>'+timetable()+'</details>'
const buttons=(attr,list)=>list.map(([v,n])=>'<button data-'+attr+'="'+v+'">'+escape(n)+'</button>').join('')
// ---- pages
const kit={ads,calendar,data,events,hours,cards,event,config,points,escape,signed,status,now},todo=[]
const shown=written.pages.flatMap(p=>{const html=p.body(kit);if(p.todo&&!(p.needs&&config[p.needs]))todo.push(p.todo);return html===null?[]:[{...p,html}]})
const links=shown.filter(p=>!p.guide).map(p=>['/'+p.path+'/',p.name]),image='og.png'
const ld=o=>'<script type="application/ld+json">'+JSON.stringify({'@context':'https://schema.org',...o}).replaceAll('<','\\u003c')+'</script>'
function head(path,title,description,extra=''){
 return '<meta name="theme-color" content="#0a111c"><link rel="icon" href="/favicon.svg" type="image/svg+xml">'+
 '<meta property="og:type" content="website"><meta property="og:locale" content="ja_JP"><meta property="og:site_name" content="'+config.name+'"><meta property="og:title" content="'+escape(title)+'"><meta property="og:description" content="'+escape(description)+'">'+
 (site?'<link rel="canonical" href="'+site+path+'"><meta property="og:url" content="'+site+path+'"><meta property="og:image" content="'+site+image+'"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">':'')+
 (config.googleVerification?'<meta name="google-site-verification" content="'+escape(config.googleVerification)+'">':'')+(ads.adsense?'<meta name="google-adsense-account" content="ca-'+publisher(ads)+'">':'')+extra
}
// Cloudflare Web Analytics counts page views without cookies. The token is public: it only names the site being counted.
if(config.cloudflareAnalytics&&!/^[0-9a-f]{32}$/.test(config.cloudflareAnalytics))throw Error('cloudflareAnalytics must be a 32-digit token')
const beacon=site&&!process.env.PREVIEW&&config.cloudflareAnalytics?"<script type='module' src='https://static.cloudflareinsights.com/beacon.min.js' data-cf-beacon='"+JSON.stringify({token:config.cloudflareAnalytics})+"'></script>\n":''
// Only a page marked `ads:true` has places for advertisements, and such a page may not hold a TradingView chart.
// The pages with those charts have places at the edges only, and only when `tradingview` in ads.json is true.
const place=(on,...where)=>on?where.map(w=>ad(ads,w,today,!!process.env.PREVIEW)).join(''):''
const top=(here,on)=>place(on,'top')+header(here)+place(on,'left'),bottom=on=>place(on,'bottom')+footer(links)
function fill(text,parts,name){
 const assets=Object.keys(files).filter(f=>text.includes('"/'+f+'"')).map(f=>['"/'+f+'"','"'+tag(f)+'"'])
 for(const [from,to] of [...parts,['</body>',(name==='stock-charts'?'':beacon)+'</body>'],...assets]){
  if(text.split(from).length!==2)throw Error(name+' changed: '+from)
  text=text.replace(from,()=>to)
 }
 return text
}
const meta=text=>[text.match(/<title>(.*?)<\/title>/)[1],text.match(/<meta name="description" content="(.*?)">/)[1]]
const home=read('src/index.html'),[homeTitle,homeText]=meta(home)
files['index.html']=fill(home,[['<!--HEAD-->',head('',homeTitle,homeText,site?ld({'@type':'WebSite',name:config.name,url:site,inLanguage:'ja'}):'')],['<!--TOP-->',top('/',ads.tradingview)],['<!--HOURS-->',strip],['<!--RANGES-->',buttons('range',ranges)],['<!--MAJOR-->',cards(major)],
 ['<!--FEATURED-->',buttons('pick',featured.map(id=>[id,find(id).name]))],['<!--GROUPS-->',groups.filter(g=>g.items[0].symbol).map(g=>'<option value="'+g.id+'">'+g.title+'</option>').join('')],
 ['<!--BOARD-->','<div id="board">'+['japan','us','europe','asia'].map(board).join('')+board('fx')+board('commodities')+['crypto','bonds','gaps'].map(board).join('')+'</div>'],
 ['<!--CALENDAR-->',next],['<!--LATEST-->',latest()],['<!--MISSING-->',unsupported],['<!--BOTTOM-->',bottom(ads.tradingview)]],'index.html')
const page=read('src/daily.html'),[dailyTitle,dailyText]=meta(page)
files['daily.html']=fill(page,[['<!--HEAD-->',head('daily.html',dailyTitle,dailyText)],['<!--TOP-->',place(true,'top')+header('/daily.html')],['<!--BOTTOM-->',bottom(true)]],'daily.html')
const stocks=read('src/stock-charts.html'),[stocksTitle,stocksText]=meta(stocks)
files['stock-charts/index.html']=fill(stocks,[['<!--HEAD-->',head('stock-charts/',stocksTitle,stocksText)],['<!--TOP-->',header('/stock-charts/')],['<!--BOTTOM-->',footer(links)]],'stock-charts')
// The written pages: one folder each, so that the address ends with a slash.
for(const p of shown){
 const charts=embeds.test(p.html);if(p.ads&&charts)throw Error(p.path+': marked for advertisements but has a TradingView chart')
 // The middle place comes after the charts, before the first explanation.
 const middle=place(p.ads,'middle'),html=middle?p.html.replace('<section class="text">',s=>middle+s):p.html
 if(middle&&html===p.html)throw Error(p.path+': no place for the middle advertisement')
 const path=p.path+'/',places=p.ads||(charts&&ads.tradingview),crumbs=[['/','ホーム'],['/'+path,p.name]]
 const structured=site?ld({'@type':'BreadcrumbList',itemListElement:crumbs.map(([to,name],i)=>({'@type':'ListItem',position:i+1,name,item:site+to.slice(1)}))})+(p.faq?ld({'@type':'FAQPage',mainEntity:p.faq.map(([q,a])=>({'@type':'Question',name:q,acceptedAnswer:{'@type':'Answer',text:a}}))}):''):''
 const related=(p.related??[]).map(id=>shown.find(x=>x.path===id)).filter(Boolean)
 files[path+'index.html']=fill('<!doctype html>\n<html lang="ja">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n<title>'+escape(p.title)+'</title>\n<meta name="description" content="'+escape(p.description)+'">\n<!--HEAD-->\n<link rel="stylesheet" href="/live.css">\n'+[...p.scripts??['page.js'],...charts?['charts.js']:[]].map(f=>'<script src="/'+f+'" defer></script>').join('')+'\n</head>\n<body class="page">\n<!--TOP-->\n<main>\n'+
  '<nav class="crumbs" aria-label="パンくずリスト"><a href="/">ホーム</a> › <span aria-current="page">'+escape(p.name)+'</span></nav>\n<h1>'+escape(p.heading)+'</h1>\n'+html+
  (p.faq?'\n<section class="text"><h2>よくある質問</h2>'+p.faq.map(([q,a])=>'<h3>'+escape(q)+'</h3><p>'+escape(a)+'</p>').join('')+'</section>':'')+
  (related.length?'\n<nav class="related" aria-label="関連ページ"><h2>関連ページ</h2>'+related.map(r=>'<a href="/'+r.path+'/"><b>'+escape(r.name)+'</b><small>'+escape(r.hint)+'</small></a>').join('')+'</nav>':'')+
  '\n</main>\n<!--BOTTOM-->\n</body></html>\n',[['<!--HEAD-->',head(path,p.title,p.description,structured)],['<!--TOP-->',top('/'+path,places)],['<!--BOTTOM-->',bottom(places)]],p.path)
}
files['404.html']=fill('<!doctype html>\n<html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ページが見つかりません｜世界の相場</title><meta name="robots" content="noindex"><link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="/live.css"></head><body class="page"><!--TOP--><main><h1>ページが見つかりません</h1><section class="text"><p>アドレスが変わったか、入力に誤りがあります。下のページからお探しください。</p><ul>'+
 [['/','世界の相場 トップページ'],...shown.filter(p=>p.guide).map(p=>['/'+p.path+'/',p.name])].map(([to,name])=>'<li><a href="'+to+'">'+escape(name)+'</a></li>').join('')+'</ul></section></main><!--BOTTOM--></body></html>\n',[['<!--TOP-->',header('')],['<!--BOTTOM-->',footer(links)]],'404.html')
// The line with which AdSense confirms who may sell places on this site.
if(ads.adsense)files['ads.txt']='google.com, '+publisher(ads)+', DIRECT, f08c47fec0942fa0\n'
files['robots.txt']='User-agent: *\nAllow: /\n'+(site?'Sitemap: '+site+'sitemap.xml\n':'')
const changed=Object.values(status).map(s=>s.at).sort().at(-1).slice(0,10)
if(site)files['sitemap.xml']='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+Object.keys(files).filter(f=>f.endsWith('.html')&&f!=='404.html').map(f=>f.replace(/index\.html$/,'')).map(p=>{const w=shown.find(x=>x.path+'/'===p);return '<url><loc>'+site+p+'</loc><lastmod>'+(w?.edited??changed)+'</lastmod></url>'}).join('')+'</urlset>\n'
// Every link inside the site must lead to a page that exists.
for(const [name,text] of Object.entries(files))if(name.endsWith('.html'))for(const [,to] of text.matchAll(/ href="(\/[^"?#]*)/g)){const f=to.slice(1)+(to.endsWith('/')?'index.html':'');if(!files[f]&&f!=='favicon.svg')throw Error(name+': no such page '+to)}
separate(files,ads.tradingview)
// Data whose owners do not allow republication, and anything from a private machine, must never reach the site.
const banned=/nikkei-225|nasdaqcom|domainfork|historyofmarket|currency-api|stooq|J-?Quants|api_key|127\.0\.0\.1|localhost|[A-Z]:\\\\?Users|market ?scope/i
for(const [name,text] of Object.entries(files)){const hit=text.match(banned);if(hit)throw Error('Not allowed in '+name+': '+text.slice(Math.max(0,hit.index-40),hit.index+60))}
rmSync(out,{recursive:true,force:true});mkdirSync(out,{recursive:true})
for(const [name,text] of Object.entries(files)){mkdirSync(new URL('./',new URL(name,out)),{recursive:true});writeFileSync(new URL(name,out),text)}
for(const f of ['favicon.svg',image])copyFileSync(new URL('src/'+f,root),new URL(f,out))
console.log('dist built',site??'(no address)',Object.keys(files).length+' files',Object.fromEntries(Object.entries(files).filter(([k])=>!k.includes('/')).map(([k,v])=>[k,Buffer.byteLength(v)])))
const waiting=ads.enabled?todo:[...todo,'広告は全枠OFF']
if(waiting.length)console.log('公開前・運用の確認項目:\n'+waiting.map(t=>' - '+t).join('\n'))
