// The parts every page shares: header with the menu, footer, and the places for advertisements.
import {escape} from '../src/lib/card.mjs'
export const menu=[['/','ホーム'],['/#major','主要指数'],['/#japan','日本'],['/stock-charts/','日本株チャート'],['/#us','米国'],['/#europe','欧州'],['/#asia','アジア'],['/#fx','為替'],['/#commodities','商品'],['/#crypto','暗号資産'],['/#bonds','国債利回り'],['/interest-rate-gap/','日米金利差'],['/calendar/','経済指標'],['/daily.html','日次チャート'],['/#favorites','お気に入り']]
const logo='<svg viewBox="0 0 36 30" width="30" height="25" aria-hidden="true"><path d="M3 25V14M12 25V6M21 25V12M30 25V2" stroke="currentColor" stroke-width="5"/></svg>'
export const header=here=>'<header class="site"><a class="brand" href="/">'+logo+'<span>世界の<em>相場</em></span></a><nav class="menu" aria-label="メニュー">'+
 menu.map(([to,name])=>'<a href="'+to+'"'+(to===here?' aria-current="page"':'')+'>'+name+'</a>').join('')+'</nav><time class="clock" id="clock"></time></header>'
export const footer=links=>'<footer class="site"><nav aria-label="サイトの情報">'+links.map(([to,name])=>'<a href="'+to+'">'+name+'</a>').join('')+'</nav><p>情報提供を目的としたサイトで、投資の勧誘や助言ではありません。投資判断の前に、公表元や取引所の最新情報をご確認ください。</p></footer>'
// TradingView's free widgets are not licensed for commercial use, so its charts and advertisements share a page only when
// `tradingview` in ads.json is true. That switch is for the day TradingView gives permission.
// `embeds` finds the places where the browser will put a chart; `widget` finds the code or address that loads one.
export const embeds=/class="card"|id="bigchart"|data-compare=/,widget=/tradingview-widget|s3\.tradingview\.com|embed-widget-/
export function separate(files,permitted=false){
 if(permitted)return
 for(const [name,text] of Object.entries(files))if(name.endsWith('.html')&&text.includes('data-ad="')){
  const parts=[text,...[...text.matchAll(/<script src="\/([^"?]+)/g)].map(m=>files[m[1]]??'')]
  if(embeds.test(text)||parts.some(t=>widget.test(t)))throw Error(name+': an advertisement and a TradingView chart are on the same page')
 }
}
// Advertisements. A slot is written into the page only when the whole switch and its own are on and today is within its dates.
const day=/^\d{4}-\d\d-\d\d$/
// Google AdSense: the publisher number, and for each place the number of its ad unit. The code is Google's fixed-size one.
export const publisher=ads=>ads.adsense?'pub-'+ads.adsense.replace(/^(ca-)?pub-/,''):''
const google=(ads,s)=>'<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-'+publisher(ads)+'" crossorigin="anonymous"></script>'+
 '<ins class="adsbygoogle" style="display:inline-block;width:'+s.width+'px;height:'+s.height+'px" data-ad-client="ca-'+publisher(ads)+'" data-ad-slot="'+s.unit+'"></ins><script>(adsbygoogle=window.adsbygoogle||[]).push({});</script>'
export function check(ads){
 const ids=new Set(),bad=why=>{throw Error('ads.json: '+why)}
 if(ads.adsense&&!/^((ca-)?pub-)?\d{16}$/.test(ads.adsense))bad('adsense must be pub- and 16 digits')
 if(typeof ads.tradingview!=='boolean')bad('tradingview must be true or false')
 for(const s of ads.slots){
  if(s.unit&&!/^\d{6,}$/.test(s.unit))bad(s.id+' unit must be digits only')
  if(!/^AD\d\d$/.test(s.id)||ids.has(s.id))bad('id '+s.id)
  ids.add(s.id)
  if(!['pc','mobile'].includes(s.device)||!['top','left','middle','bottom'].includes(s.position))bad(s.id+' place')
  if(!(s.width>0&&s.height>0))bad(s.id+' size')
  for(const d of [s.from,s.to])if(d!==null&&!day.test(d))bad(s.id+' date')
  if(s.enabled&&!s.code.trim()&&!(s.unit&&ads.adsense))bad(s.id+' is on but has no ad unit number (with adsense) and no code')
 }
 return ads
}
export const active=(ads,today)=>ads.enabled?ads.slots.filter(s=>s.enabled&&(!s.from||today>=s.from)&&(!s.to||today<=s.to)):[]
// `sample` shows a labelled box instead of the code, so that looking at the site on this computer never loads a real advertisement.
export const ad=(ads,position,today,sample=false)=>active(ads,today).filter(s=>s.position===position).map(s=>
 '<aside class="ad '+s.position+'" aria-label="'+escape(ads.label)+'" data-ad="'+s.id+'" data-device="'+s.device+'"'+(s.from?' data-from="'+s.from+'"':'')+(s.to?' data-to="'+s.to+'"':'')+' style="--w:'+s.width+'px;--h:'+s.height+'px"><small>'+escape(ads.label)+'</small><div><template>'+(sample?'<b class="sample">見本 '+s.id+' '+s.width+'×'+s.height+'</b>':s.code.trim()||google(ads,s))+'</template></div></aside>').join('')
