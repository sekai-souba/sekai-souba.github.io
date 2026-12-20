// Builds the whole site in a temporary folder and checks what a visitor and a search engine would receive.
import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,readFileSync,readdirSync,existsSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {check,ad} from '../scripts/shell.mjs'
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
  assert.ok(html.includes('static.cloudflareinsights.com')&&html.includes(config.googleVerification),p)
 }
 assert.match(read('404.html'),/noindex/);assert.ok(!map.includes('404'));assert.match(read('robots.txt'),/Sitemap: https:\/\/example\.github\.io\/sitemap\.xml/)
})
test('the explanations can be read without JavaScript',()=>{for(const p of ['nikkei225','interest-rate-gap','calendar']){const words=read(p+'/index.html').replace(/<script[\s\S]*?<\/script>/g,'').replace(/<[^>]+>/g,'');assert.ok(words.length>1500,p+' '+words.length)}})
test('nothing is left to fill in on the published site',()=>{
 for(const p of pages)assert.ok(!/未入力|公開前に入力|undefined|NaN|\[object/.test(read(p)),p)
 assert.equal(existsSync(join(site,'operator','index.html')),!!config.operator);assert.equal(existsSync(join(site,'contact','index.html')),!!config.contact)
})
test('no advertisement, no place for one, while the switch is off',()=>{for(const p of pages)assert.ok(!/class="ad |data-ad=/.test(read(p)),p)})
test('advertisement places appear only when switched on and within their dates',()=>{
 const slot=(id,o={})=>({...ads.slots.find(s=>s.id===id),enabled:true,code:'<b>sample</b>',...o}),on=slots=>({...ads,enabled:true,slots})
 assert.match(ad(on([slot('AD01')]),'top','2027-01-01'),/data-ad="AD01".*--w:728px;--h:90px.*広告/)
 assert.equal(ad({...on([slot('AD01')]),enabled:false},'top','2027-01-01'),'');assert.equal(ad(on([slot('AD01',{enabled:false})]),'top','2027-01-01'),'')
 assert.equal(ad(on([slot('AD01',{from:'2027-02-01'})]),'top','2027-01-01'),'');assert.equal(ad(on([slot('AD01',{to:'2026-12-31'})]),'top','2027-01-01'),'')
 assert.throws(()=>check(on([slot('AD01',{code:' '})])));assert.throws(()=>check(on([slot('AD01',{position:'over the chart'})])));assert.throws(()=>check(on([slot('AD01'),slot('AD01')])))
 const file=join(folder,'ads.json');writeFileSync(file,JSON.stringify(on(ads.slots.map(s=>({...s,enabled:true,code:'<b>sample '+s.id+'</b>'})))))
 const html=read('index.html',make('ads',{ADS:file}));for(const s of ads.slots)assert.equal(html.split('data-ad="'+s.id+'"').length,2,s.id)
 assert.ok(html.indexOf('data-ad="AD03"')>html.indexOf('id="asia"')&&html.indexOf('data-ad="AD03"')<html.indexOf('id="fx"')&&html.indexOf('data-ad="AD07"')>html.indexOf('id="commodities"')&&html.indexOf('data-ad="AD07"')<html.indexOf('id="crypto"'))
})
