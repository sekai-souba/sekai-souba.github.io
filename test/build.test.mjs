// Builds the whole site in a temporary folder and checks what a visitor and a search engine would receive.
import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,readFileSync,readdirSync,existsSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {check,ad,embeds,publisher,widget,separate} from '../scripts/shell.mjs'
const root=fileURLToPath(new URL('../',import.meta.url)),folder=mkdtempSync(join(tmpdir(),'souba-'))
const make=(name,env={})=>{const out=join(folder,name),clean={...process.env};delete clean.PREVIEW;delete clean.SITE_URL;execFileSync(process.execPath,['scripts/build.mjs'],{cwd:root,env:{...clean,OUT:out,...env}});return out}
const site=make('site',{SITE_URL:'https://example.github.io/'}),read=(f,from=site)=>readFileSync(join(from,f),'utf8'),config=JSON.parse(readFileSync(join(root,'site.json'),'utf8')),ads=JSON.parse(readFileSync(join(root,'ads.json'),'utf8'))
const pages=['index.html','daily.html',...readdirSync(site).filter(d=>existsSync(join(site,d,'index.html'))).map(d=>d+'/index.html')]
test.after(()=>rmSync(folder,{recursive:true,force:true}))
test('all the market pages are there',()=>{for(const p of ['nikkei225','dow','sp500','nasdaq','vix','usdjpy','dxy','gold','oil','us-bonds','jp-bonds','interest-rate-gap','calendar','about','privacy','disclaimer','data-sources','update-frequency','advertising','terms'])assert.ok(pages.includes(p+'/index.html'),p)})
test('each page has its own title, description, address and one main heading, and is in the sitemap',()=>{
 const titles=new Set(),texts=new Set(),map=read('sitemap.xml')
 for(const p of pages){
  const html=read(p),title=html.match(/<title>(.+?)<\/title>/)[1],text=html.match(/<meta name="description" content="(.+?)">/)[1],url='https://example.github.io/'+p.replace(/index\.html$/,'')
  assert.ok(!titles.has(title)&&!texts.has(text),p);titles.add(title);texts.add(text)
  assert.ok(html.includes('<link rel="canonical" href="'+url+'">'),p);assert.ok(html.includes('property="og:image"'),p);assert.ok(map.includes('<loc>'+url+'</loc>'),p)
  if(p!=='daily.html')assert.equal(html.match(/<h1/g)?.length,1,p) // the daily page writes its heading by script
  assert.ok(text.length>=20&&text.length<=170,p+' '+text.length)
  for(const [,json] of html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g))JSON.parse(json)
  assert.equal(html.includes('static.cloudflareinsights.com'),p!=='stock-charts/index.html',p)
  assert.ok(html.includes(config.googleVerification),p)
 }
 assert.match(read('404.html'),/noindex/);assert.ok(!map.includes('404'));assert.match(read('robots.txt'),/Sitemap: https:\/\/example\.github\.io\/sitemap\.xml/)
})
test('the explanations can be read without JavaScript',()=>{for(const p of ['nikkei225','interest-rate-gap','calendar']){const words=read(p+'/index.html').replace(/<script[\s\S]*?<\/script>/g,'').replace(/<[^>]+>/g,'');assert.ok(words.length>1500,p+' '+words.length)}})
test('stock charts load the official daily widgets without file prompts or quote extraction',()=>{
 const page=read('stock-charts/index.html')
 assert.ok(read('index.html').split('href="/stock-charts/"').length>=3)
 assert.match(page,/connect-src https:\/\/vunelix\.com/)
 assert.doesNotMatch(page,/stock-life|type="file"|\.csv|日足ファイル|CSV/i)
 const codes=[...page.matchAll(/<article data-code="([0-9A-Z]{4})" data-sector="[^"]+">/g)].map(m=>m[1])
 assert.equal(codes.length,225)
 assert.equal(new Set(codes).size,225)
 for(const code of ['7203','285A','9983'])assert.ok(codes.includes(code))
 assert.match(page,/CC BY-SA 4.0/)
 assert.ok(read('stock-charts.js').includes('https://vunelix.com/assets/bundles/js/widgets/charts/vunelix-advanced-chart.js'))
 assert.doesNotMatch(read('stock-charts.js'),/WebSocket|shadowRoot|FileReader|\.arrayBuffer\(/)
 assert.deepEqual([...page.matchAll(/<script [^>]*src="([^"?]+)/g)].map(m=>m[1]),['/stock-charts.js'])
 assert.doesNotMatch(read('stock-charts.js'),/fetch\(|XMLHttpRequest|sendBeacon|localStorage|innerHTML|DOMParser|indexedDB/)
})
test('the indicator boxes switch every chart through the provider function',()=>{
 const page=read('stock-charts/index.html'),script=read('stock-charts.js')
 const boxes=[...page.matchAll(/name="study" value="([a-z0-9]+)"( checked)?/g)].map(m=>[m[1],!!m[2]])
 assert.deepEqual(boxes,[['ma5',true],['ma25',true],['ma75',true],['bb',false],['volume',true],['rsi',false],['bias',false]])
 for(const [id] of boxes)assert.match(script,new RegExp('\\b'+id+':\\{type:'),id)
 assert.match(script,/addIndicator\(/);assert.match(script,/removeIndicator\(/)
 // The deviation is measured from an exponential average; the page has to say so.
 assert.match(page,/乖離率 25日EMA/);assert.match(page,/PPO＝終値とEMAの乖離率/)
})
test('daily, weekly and monthly charts can be chosen, daily first',()=>{
 const page=read('stock-charts/index.html'),script=read('stock-charts.js')
 assert.deepEqual([...page.matchAll(/name="frame" value="(\w+)"( checked)?>([^<]+)/g)].map(m=>[m[1],!!m[2],m[3]]),[['1D',true,'日足'],['1W',false,'週足'],['1M',false,'月足']])
 for(const means of ['5,25,75','13,26,52','12,24,60'])assert.ok(script.includes('['+means+']'),means)
})
test('the once-a-day update of the stock charts is stated where visitors look',()=>{
 assert.match(read('stock-charts/index.html'),/1日1回更新（平日17:00）/)
 assert.match(read('stock-charts/index.html'),/開いたときはその時点のデータ/)
 assert.match(read('update-frequency/index.html'),/日本株の個別銘柄チャート<\/a>.*?1日1回（平日17:00、日本時間）/s)
 assert.match(read('data-sources/index.html'),/Vunelix/)
})
test('every stock has one sector and the sector list counts all 225',()=>{
 const page=read('stock-charts/index.html'),count={}
 for(const [,name] of page.matchAll(/<article data-code="[^"]+" data-sector="([^"]+)">/g))count[name]=(count[name]??0)+1
 const options=[...page.matchAll(/<option value="([^"]+)">([^<]+)（(\d+)）<\/option>/g)].map(m=>{assert.equal(m[1],m[2]);return [m[1],Number(m[3])]})
 assert.deepEqual(Object.fromEntries(options),count)
 assert.equal(options.reduce((n,x)=>n+x[1],0),225);assert.equal(options.length,34)
 // The sectors come from the same CC BY-SA page as the list of stocks.
 assert.match(page,/構成銘柄一覧と業種区分/);assert.match(page,/東証33業種とは異なります/)
})
test('only the verified chart page loads the specific jsDelivr widget dependencies',()=>{
 const chart=read('stock-charts/index.html')
 const policy=chart.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1]
 const cdn='https://cdn.jsdelivr.net/gh/fcsapi/chart-js@latest/src/'
 const allowed=directive=>policy.split(';').map(x=>x.trim()).find(x=>x.startsWith(directive+' ')).split(' ').filter(x=>x.includes('jsdelivr'))
 assert.deepEqual(allowed('script-src'),[cdn+'fcsapi-chart.js',cdn+'chunks/'])
 assert.deepEqual(allowed('style-src'),[cdn+'fcsapi-chart.css'])
 // The widget fetches this file for its shadow DOM instead of linking it.
 assert.deepEqual(allowed('connect-src'),[cdn+'fcsapi-chart.css'])
 assert.doesNotMatch(policy,/unsafe-eval/)
 assert.deepEqual(pages.filter(p=>read(p).includes('name="vunelix-verify"')),['stock-charts/index.html'])
 assert.match(read('privacy/index.html'),/jsDelivr/)
})
test('nothing is left to fill in on the published site',()=>{
 for(const p of pages)assert.ok(!/未入力|公開前に入力|undefined|NaN|\[object/.test(read(p)),p)
 assert.equal(existsSync(join(site,'operator','index.html')),!!config.operator);assert.equal(existsSync(join(site,'contact','index.html')),!!config.contact)
})
test('no advertisement, no place for one, while the switch is off',()=>{
 // The switch is set here, so that the check still means something, and still passes, after it is turned on in ads.json.
 const file=join(folder,'off.json');writeFileSync(file,JSON.stringify({...ads,enabled:false,slots:ads.slots.map(s=>({...s,enabled:true,code:'<b>sample</b>'}))}))
 const off=make('off',{ADS:file});for(const p of [...pages,'404.html'])assert.ok(!/class="ad |data-ad=|adsbygoogle/.test(read(p,off)),p)
})
test('advertisement places appear only when switched on and within their dates',()=>{
 const slot=(id,o={})=>({...ads.slots.find(s=>s.id===id),enabled:true,from:null,to:null,unit:'',code:'<b>sample</b>',...o}),on=slots=>({...ads,enabled:true,slots})
 assert.match(ad(on([slot('AD01')]),'top','2027-01-01'),/data-ad="AD01".*--w:728px;--h:90px.*広告/)
 assert.equal(ad({...on([slot('AD01')]),enabled:false},'top','2027-01-01'),'');assert.equal(ad(on([slot('AD01',{enabled:false})]),'top','2027-01-01'),'')
 assert.equal(ad(on([slot('AD01',{from:'2027-02-01'})]),'top','2027-01-01'),'');assert.equal(ad(on([slot('AD01',{to:'2026-12-31'})]),'top','2027-01-01'),'')
 assert.throws(()=>check(on([slot('AD01',{code:' '})])));assert.throws(()=>check(on([slot('AD01',{position:'over the chart'})])));assert.throws(()=>check(on([slot('AD01'),slot('AD01')])))
})
const carriers=['daily.html','us-bonds/index.html','jp-bonds/index.html','interest-rate-gap/index.html','calendar/index.html']
const scripts=(html,from)=>[...html.matchAll(/<script src="\/([^"?]+)/g)].map(m=>readFileSync(join(from,m[1]),'utf8'))
test('with every place on, advertisements are on the five pages of official data and nowhere else',()=>{
 const file=join(folder,'ads.json');writeFileSync(file,JSON.stringify({...ads,enabled:true,tradingview:false,slots:ads.slots.map(s=>({...s,enabled:true,from:null,to:null,code:'<b>sample '+s.id+'</b>'}))}))
 const all=make('ads',{ADS:file}),ids=html=>[...html.matchAll(/data-ad="(AD\d\d)"/g)].map(m=>m[1]).sort()
 for(const p of [...pages,'404.html'])if(!carriers.includes(p))assert.deepEqual(ids(read(p,all)),[],p)
 for(const p of carriers){
  const html=read(p,all);assert.deepEqual(ids(html),p==='daily.html'?['AD01','AD04','AD05','AD07']:ads.slots.map(s=>s.id).sort(),p)
  assert.ok(!embeds.test(html)&&!widget.test(html),p);for(const code of scripts(html,all))assert.ok(!widget.test(code),p)
 }
 const html=read('us-bonds/index.html',all),middle=html.indexOf('data-ad="AD03"');assert.ok(middle>html.indexOf('data-chart="us-spread"')&&middle<html.indexOf('<section class="text">'))
})
test('pages with a TradingView chart still load the code that draws it',()=>{
 for(const p of ['index.html','nikkei225/index.html','dow/index.html','sp500/index.html','nasdaq/index.html','vix/index.html','usdjpy/index.html','dxy/index.html','gold/index.html','oil/index.html']){const html=read(p);assert.ok(embeds.test(html),p);assert.ok(scripts(html,site).some(t=>widget.test(t)),p)}
})
test('an advertisement and a TradingView chart on one page stop the build',()=>{
 const slot='<aside data-ad="AD01"></aside>',loads='<script src="/x.js?v=1" defer></script>'
 assert.throws(()=>separate({'a.html':slot+'<div id="bigchart"></div>'}),/same page/)
 assert.throws(()=>separate({'a.html':slot+'<article class="card" data-id="gold">'}),/same page/)
 assert.throws(()=>separate({'a.html':slot+loads,'x.js':'import("https://widgets.tradingview-widget.com/w/ja/tv-mini-chart.js")'}),/same page/)
 assert.throws(()=>separate({'a.html':slot+'<script src="https://s3.tradingview.com/tv.js"></script>'}),/same page/)
 separate({'a.html':slot+loads,'x.js':'"https://www.tradingview.com/"','b.html':'<div id="bigchart"></div>'})
})
// ---- Google AdSense
const id='0123456789012345',google=(name,o={},env={})=>{const file=join(folder,name+'.json');writeFileSync(file,JSON.stringify({...ads,enabled:true,adsense:'pub-'+id,tradingview:false,slots:ads.slots.map((s,i)=>({...s,enabled:true,from:null,to:null,unit:'100000000'+i,code:''})),...o}));return make(name,{ADS:file,...env})}
const charted=['index.html','nikkei225/index.html','dow/index.html','sp500/index.html','nasdaq/index.html','vix/index.html','usdjpy/index.html','dxy/index.html','gold/index.html','oil/index.html']
const mark='<meta name="google-adsense-account" content="ca-pub-'+id+'">'
test('the AdSense number alone adds what the review needs, and no advertisement',()=>{
 const from=google('review',{enabled:false})
 assert.equal(read('ads.txt',from),'google.com, pub-'+id+', DIRECT, f08c47fec0942fa0\n')
 for(const p of pages){const html=read(p,from);assert.ok(html.includes(mark),p);assert.ok(!/data-ad=|adsbygoogle/.test(html),p)}
 const words=read('privacy/index.html',from);for(const w of ['Google AdSense','adssettings.google.com','aboutads.info','現在、広告は掲載していません'])assert.ok(words.includes(w),w)
})
test('each place carries the code of its own ad unit, in its own size',()=>{
 const from=google('units'),html=read('us-bonds/index.html',from)
 for(const [i,s] of ads.slots.entries())assert.ok(html.includes('style="display:inline-block;width:'+s.width+'px;height:'+s.height+'px" data-ad-client="ca-pub-'+id+'" data-ad-slot="100000000'+i+'"'),s.id)
 for(const p of charted)assert.ok(!/data-ad=|adsbygoogle/.test(read(p,from)),p)
 assert.ok(!read('privacy/index.html',from).includes('現在、広告は掲載していません'))
})
test('the switch for the pages with TradingView charts gives them places at the edges only',()=>{
 const from=google('edges',{tradingview:true}),middle=ads.slots.filter(s=>s.position==='middle').map(s=>s.id),ids=html=>[...html.matchAll(/data-ad="(AD\d\d)"/g)].map(m=>m[1]).sort()
 for(const p of charted){
  const html=read(p,from);assert.deepEqual(ids(html),ads.slots.map(s=>s.id).filter(i=>!middle.includes(i)).sort(),p)
  const inside=html.slice(html.indexOf('<main'),html.indexOf('</main>'));assert.ok(!inside.includes('data-ad='),p)
 }
 for(const p of [...pages,'404.html'])if(!charted.includes(p)&&!carriers.includes(p))assert.deepEqual(ids(read(p,from)),[],p)
 assert.ok(!read('advertising/index.html',from).includes('チャートがあるページには、広告を掲載しません'))
})
test('a preview on this computer shows samples and never the real code',()=>{
 const from=google('preview',{tradingview:true},{PREVIEW:'1'});for(const p of pages)assert.ok(!read(p,from).includes('adsbygoogle'),p);assert.match(read('us-bonds/index.html',from),/見本 AD01 728×90/)
})
test('wrong settings stop the build',()=>{
 const base={...ads,enabled:true,adsense:'pub-'+id,tradingview:false},one=(o,all={})=>check({...base,...all,slots:[{...ads.slots[0],enabled:true,unit:'1234567890',code:'',...o}]})
 one({});assert.equal(publisher({adsense:'ca-pub-'+id}),'pub-'+id);assert.equal(publisher({adsense:id}),'pub-'+id)
 assert.throws(()=>one({unit:''}),/no ad unit number/);assert.throws(()=>one({unit:'12a'}),/digits only/);assert.throws(()=>one({},{adsense:''}),/no ad unit number/);assert.throws(()=>one({},{adsense:'pub-123'}),/16 digits/);assert.throws(()=>one({},{tradingview:'yes'}),/true or false/)
})
