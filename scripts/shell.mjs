// The parts every page shares: header with the menu, footer, and the places for advertisements.
import {escape} from '../src/lib/card.mjs'
export const menu=[['/','ホーム'],['/#major','主要指数'],['/#japan','日本'],['/#us','米国'],['/#europe','欧州'],['/#asia','アジア'],['/#fx','為替'],['/#commodities','商品'],['/#crypto','暗号資産'],['/#bonds','国債利回り'],['/interest-rate-gap/','日米金利差'],['/calendar/','経済指標'],['/daily.html','日次チャート'],['/#favorites','お気に入り']]
const logo='<svg viewBox="0 0 36 30" width="30" height="25" aria-hidden="true"><path d="M3 25V14M12 25V6M21 25V12M30 25V2" stroke="currentColor" stroke-width="5"/></svg>'
export const header=here=>'<header class="site"><a class="brand" href="/">'+logo+'<span>世界の<em>相場</em></span></a><nav class="menu" aria-label="メニュー">'+
 menu.map(([to,name])=>'<a href="'+to+'"'+(to===here?' aria-current="page"':'')+'>'+name+'</a>').join('')+'</nav><time class="clock" id="clock"></time></header>'
export const footer=links=>'<footer class="site"><nav aria-label="サイトの情報">'+links.map(([to,name])=>'<a href="'+to+'">'+name+'</a>').join('')+'</nav><p>情報提供を目的としたサイトで、投資の勧誘や助言ではありません。投資判断の前に、公表元や取引所の最新情報をご確認ください。</p></footer>'
// Advertisements. A slot is written into the page only when the whole switch and its own are on and today is within its dates.
const day=/^\d{4}-\d\d-\d\d$/
export function check(ads){
 const ids=new Set(),bad=why=>{throw Error('ads.json: '+why)}
 for(const s of ads.slots){
  if(!/^AD\d\d$/.test(s.id)||ids.has(s.id))bad('id '+s.id)
  ids.add(s.id)
  if(!['pc','mobile'].includes(s.device)||!['top','left','middle','commodities','bottom'].includes(s.position))bad(s.id+' place')
  if(!(s.width>0&&s.height>0))bad(s.id+' size')
  for(const d of [s.from,s.to])if(d!==null&&!day.test(d))bad(s.id+' date')
  if(s.enabled&&!s.code.trim())bad(s.id+' is on but has no code')
 }
 return ads
}
export const active=(ads,today)=>ads.enabled?ads.slots.filter(s=>s.enabled&&(!s.from||today>=s.from)&&(!s.to||today<=s.to)):[]
export const ad=(ads,position,today)=>active(ads,today).filter(s=>s.position===position).map(s=>
 '<aside class="ad '+s.position+'" aria-label="'+escape(ads.label)+'" data-ad="'+s.id+'" data-device="'+s.device+'"'+(s.from?' data-from="'+s.from+'"':'')+(s.to?' data-to="'+s.to+'"':'')+' style="--w:'+s.width+'px;--h:'+s.height+'px"><small>'+escape(ads.label)+'</small><div><template>'+s.code+'</template></div></aside>').join('')
