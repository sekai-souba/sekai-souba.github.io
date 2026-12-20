// node scripts/build.mjs   builds the static site in dist/ from src/ and data/. It never contacts a data source.
// SITE_URL=https://example.github.io/ adds the canonical addresses, sitemap.xml and the robots.txt line for search engines.
import {build} from 'esbuild'
import {readFileSync,writeFileSync,mkdirSync,rmSync,copyFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {sources} from './sources.mjs'
const root=new URL('../',import.meta.url),out=new URL('dist/',root),read=f=>readFileSync(new URL(f,root),'utf8').replaceAll('\r\n','\n'),json=f=>JSON.parse(read(f))
const config=json('site.json'),calendar=json('data/calendar.json'),status=json('data/status.json')
const site=process.env.SITE_URL?process.env.SITE_URL.replace(/^http:/,'https:').replace(/\/*$/,'/'):null
if(site&&!/^https:\/\/[^\s"<>]+\/$/.test(site))throw Error('SITE_URL must be an https address')
// ---- data
const data=Object.fromEntries(Object.keys(sources).map(k=>{
 const {codes,rows}=json('data/'+k+'.json'),s=status[k]??{}
 if(JSON.stringify(codes)!==JSON.stringify(sources[k].codes)||Object.keys(rows).length<2000)throw Error('Data rejected: '+k)
 return [k,{codes,rows,at:s.at??null,failed:!!s.failed,released:s.released??null}]
}))
// Reference dollar index: the public DXY weights applied to the ECB rates of the day. It is not the ICE index.
const fx=data.fx,col=c=>fx.codes.indexOf(c)
data.usd={codes:['usd'],at:fx.at,failed:fx.failed,released:null,rows:Object.fromEntries(Object.entries(fx.rows).map(([d,r])=>{
 const usd=r[col('USD')],x=c=>r[col(c)]/usd
 return [d,[Number((50.14348112*usd**-0.576*x('JPY')**0.136*x('GBP')**0.119*x('CAD')**0.091*x('SEK')**0.042*x('CHF')**0.036).toFixed(3))]]
}))}
const tail=(k,n)=>Object.entries(data[k].rows).slice(-n)
const quotes=[['usd','ドル指数（参考）','ECB算出','ECB'],['wti','WTI原油 現物','USD/bbl','現物'],['brent','ブレント原油 現物','USD/bbl','現物'],['natgas','天然ガス 現物','USD/mmBtu','現物']].map(([k,label,unit,basis])=>{
 const [[prior,[before]],[day,[price]]]=tail(k,2)
 return {k,label,unit,digits:2,price,day,basis,prior,pct:100*(price-before)/Math.abs(before)}
})
const series=Object.fromEntries(Object.entries(data).map(([k,s])=>[k,{...s,rows:Object.fromEntries(Object.entries(s.rows).slice(-90))}]))
// Day numbers and columns instead of repeated date strings keep the page small. The long charts use three maturities only.
const chart={jgb:['2Y','10Y','30Y'],treasury:['2Y','10Y','30Y']}
const history=Object.fromEntries(Object.entries(data).map(([k,s])=>{
 const codes=chart[k]??s.codes,days=Object.keys(s.rows),rows=Object.values(s.rows)
 return [k,{codes,at:s.at,failed:s.failed,days:days.map((d,i)=>(Date.parse(d)-(i?Date.parse(days[i-1]):0))/864e5),cols:codes.map(c=>rows.map(r=>r[s.codes.indexOf(c)]))}]
}))
// ---- scripts and styles
const bundle=await build({absWorkingDir:fileURLToPath(root),entryPoints:['src/daily/app.ts'],bundle:true,write:false,minify:true,target:'es2021',legalComments:'inline',charset:'utf8',
 define:{__QUOTES__:JSON.stringify(quotes),__SERIES__:JSON.stringify(series),__HISTORY__:JSON.stringify(history),__CALENDAR__:JSON.stringify(calendar)}})
const files={'app.js':bundle.outputFiles[0].text,'style.css':read('src/style.css'),'live.js':read('src/live.js'),'live.css':read('src/live.css')}
const tag=f=>f+'?v='+createHash('sha256').update(files[f]).digest('hex').slice(0,10)
// ---- pages
const escape=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c])
// The latest official figures as plain text, readable without JavaScript and by search engines.
function latest(){
 const pair=(a,b)=>r=>(b==='EUR'?1:r[col(b)])/(a==='EUR'?1:r[col(a)])
 const list=[['ドル円','usdjpy','fx',pair('USD','JPY'),2,'円','ECB参考レート'],['ユーロ円','eurjpy','fx',pair('EUR','JPY'),2,'円','ECB参考レート'],
  ...[2,10,30].map(y=>['日本国債 '+y+'年利回り','jp'+y+'y','jgb',r=>r[sources.jgb.codes.indexOf(y+'Y')],3,'%','財務省']),
  ...[2,10,30].map(y=>['米国債 '+y+'年利回り','us'+y+'y','treasury',r=>r[sources.treasury.codes.indexOf(y+'Y')],2,'%','米財務省']),
  ['WTI原油 現物','wti','wti',r=>r[0],2,'ドル/バレル','米EIA'],['ブレント原油 現物','brent','brent',r=>r[0],2,'ドル/バレル','米EIA'],['天然ガス 現物','natgas','natgas',r=>r[0],2,'ドル/百万BTU','米EIA']]
 const signed=(n,p)=>(n>0?'+':'')+(Number(n.toFixed(p))||0).toFixed(p)
 return '<section class="latest"><div class="heading"><h2>国債利回り・為替・原油の最新の公表値</h2><small>公的機関の日次データ・リアルタイムではありません</small></div><div class="scroll"><table><thead><tr><th scope="col">項目</th><th scope="col">値</th><th scope="col">前回公表値比</th><th scope="col">基準日</th><th scope="col">出典</th></tr></thead><tbody>'+
  list.map(([name,id,k,calc,digits,unit,from])=>{
   const [[,a],[day,b]]=tail(k,2),old=calc(a),now=calc(b),move=unit==='%'?signed((now-old)*100,1)+' bp':signed(100*(now-old)/Math.abs(old),2)+'%',way=now>old?'up':now<old?'down':'flat'
   return '<tr><th scope="row"><a href="daily.html#'+id+'">'+name+'</a></th><td>'+now.toFixed(digits)+'<small> '+unit+'</small></td><td class="'+way+'">'+move+'</td><td><time datetime="'+day+'">'+day.replaceAll('-','/')+'</time></td><td>'+from+'</td></tr>'
  }).join('')+'</tbody></table></div></section>'
}
const head=path=>(site?'<link rel="canonical" href="'+site+path+'"><meta property="og:url" content="'+site+path+'">':'')+
 (config.googleVerification?'<meta name="google-site-verification" content="'+escape(config.googleVerification)+'">':'')+'<link rel="icon" href="favicon.svg" type="image/svg+xml">'+
 (site&&!path?'<script type="application/ld+json">'+JSON.stringify({'@context':'https://schema.org','@type':'WebSite',name:config.name,url:site,inLanguage:'ja'})+'</script>':'')
// Cloudflare Web Analytics counts page views without cookies. The token is public: it only names the site being counted.
if(config.cloudflareAnalytics&&!/^[0-9a-f]{32}$/.test(config.cloudflareAnalytics))throw Error('cloudflareAnalytics must be a 32-digit token')
const beacon=site&&config.cloudflareAnalytics?"<script type='module' src='https://static.cloudflareinsights.com/beacon.min.js' data-cf-beacon='"+JSON.stringify({token:config.cloudflareAnalytics})+"'></script>\n":''
function page(file,path,extra=[]){
 let text=read('src/'+file)
 for(const [from,to] of [['<!--HEAD-->',head(path)],['</body>',beacon+'</body>'],...extra,...Object.keys(files).filter(f=>text.includes('"'+f+'"')).map(f=>['"'+f+'"','"'+tag(f)+'"'])]){
  if(text.split(from).length!==2)throw Error(file+' changed: '+from)
  text=text.replace(from,()=>to)
 }
 return text
}
files['index.html']=page('index.html','',[['<!--LATEST-->',latest()]])
files['daily.html']=page('daily.html','daily.html')
files['robots.txt']='User-agent: *\nAllow: /\n'+(site?'Sitemap: '+site+'sitemap.xml\n':'')
if(site)files['sitemap.xml']='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+['','daily.html'].map(p=>'<url><loc>'+site+p+'</loc><lastmod>'+Object.values(status).map(s=>s.at).sort().at(-1).slice(0,10)+'</lastmod></url>').join('')+'</urlset>\n'
// Data whose owners do not allow republication, and anything from a private machine, must never reach the site.
const banned=/日経平均|nikkei-225|nasdaqcom|domainfork|historyofmarket|currency-api|stooq|J-?Quants|api_key|127\.0\.0\.1|localhost|[A-Z]:\\\\?Users|market ?scope/i
for(const [name,text] of Object.entries(files)){const hit=text.match(banned);if(hit)throw Error('Not allowed in '+name+': '+text.slice(Math.max(0,hit.index-40),hit.index+60))}
rmSync(out,{recursive:true,force:true});mkdirSync(out,{recursive:true})
for(const [name,text] of Object.entries(files))writeFileSync(new URL(name,out),text)
copyFileSync(new URL('src/favicon.svg',root),new URL('favicon.svg',out))
console.log('dist built',site??'(no address)',Object.fromEntries(Object.entries(files).map(([k,v])=>[k,Buffer.byteLength(v)])))
