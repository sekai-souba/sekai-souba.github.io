// TradingView's official widgets. Every price is drawn by the widget itself; nothing is read from it or stored.
import {frame} from '../lib/catalog.mjs'
const mini='https://widgets.tradingview-widget.com/w/ja/tv-mini-chart.js',embedded='https://s3.tradingview.com/external-embedding/embed-widget-'
export const el=(tag,name,text)=>{const e=document.createElement(tag);if(name)e.className=name;if(text)e.textContent=text;return e}
let ready=null,tries=0
// One script draws all the small charts over one connection. After a failure it is asked for again only when a visitor presses the button.
const library=()=>ready??=import(mini+(tries?'?retry='+tries:'')).then(()=>customElements.whenDefined('tv-mini-chart'))
const cards=new Set(),queue=[]
let range='1D',busy=false
function failed(card){
 const p=el('p','failed','チャートを読み込めませんでした。'),b=el('button','','再読み込み')
 b.onclick=retry;p.append(b);card.box.replaceChildren(p);card.shown=false
}
async function drain(){
 if(busy)return
 busy=true
 try{await library()}catch{for(const c of cards)if(c.near)failed(c);queue.length=0;busy=false;return}
 // A few at a time, nearest first in page order, so that the page stays responsive.
 while(queue.length){for(const card of queue.splice(0,6))if(card.near&&!card.shown)draw(card);await new Promise(r=>setTimeout(r,120))}
 busy=false
}
function draw(card){
 const w=document.createElement('tv-mini-chart')
 w.setAttribute('symbol',card.item.symbol);w.setAttribute('time-frame',frame(card.item,range));w.setAttribute('theme','dark');w.setAttribute('transparent','')
 card.box.replaceChildren(w);card.shown=true;card.widget=w
}
const wait=card=>{if(!card.shown&&!queue.includes(card)){queue.push(card);drain()}}
// A chart that is passed within moments is not asked for. This also keeps the widget right: when a chart leaves the screen while it is still
// loading and another one of the same market is made at that instant, the second shows 0.0 for good.
const pause=400
const watch=new IntersectionObserver(list=>{const first=![...cards].some(c=>c.shown);for(const e of list){const card=e.target.card;card.near=e.isIntersecting;clearTimeout(card.timer);if(card.near&&!card.shown)card.timer=setTimeout(wait,first?0:pause,card)}},{rootMargin:'300px 0px'})
export function add(box,item){const card={box,item,near:false,shown:false};box.card=card;cards.add(card);watch.observe(box)}
export function remove(box){if(box.card){watch.unobserve(box);clearTimeout(box.card.timer);cards.delete(box.card);box.replaceChildren()}}
const drop=c=>{if(c.shown){c.box.replaceChildren();c.shown=false;c.widget=null}}
// Charts are made anew for another range: one whose range is changed while it loads can stay on its loading picture.
let turning=0
export function setRange(r){
 range=r;clearTimeout(turning);for(const c of cards)drop(c)
 turning=setTimeout(()=>{for(const c of cards)if(c.near)wait(c)},pause)
}
// Charts that are no longer on view stop receiving prices.
export function tidy(){for(const c of cards)if(!c.box.offsetParent)drop(c)}
export function retry(){if(tries<5){tries++;ready=null}for(const c of cards)drop(c);setTimeout(()=>{for(const c of cards)if(c.near)wait(c)},pause)}
let asleep=0
document.addEventListener('visibilitychange',()=>{
 clearTimeout(asleep)
 if(document.hidden)asleep=setTimeout(()=>{for(const c of cards)drop(c)},5*60e3) // a tab left in the background for five minutes
 else for(const c of cards)if(c.near)wait(c)
})
// The larger widgets come in a frame of their own.
export function embed(place,name,path,widget,options){
 const box=el('div','tradingview-widget-container'),inner=el('div','tradingview-widget-container__widget'),credit=el('div','tradingview-widget-copyright'),a=el('a','',name),script=el('script')
 a.href='https://jp.tradingview.com/'+path+'/';a.rel='noopener nofollow';a.target='_blank'
 a.title=name+'を TradingView で開く';credit.append(a,' by TradingView')
 script.src=embedded+widget+'.js';script.async=true
 script.textContent=JSON.stringify({width:'100%',height:'100%',locale:'ja',autosize:true,...options})
 script.onerror=()=>{const p=el('p','failed','読み込めませんでした。'),b=el('button','','再読み込み');b.onclick=()=>embed(place,name,path,widget,options);p.append(b);place.replaceChildren(p)}
 box.append(inner,credit,script);place.replaceChildren(box)
}
export const large=(place,item,options={})=>embed(place,item.name+'のチャート','symbols/'+item.symbol.replace(':','-'),'advanced-chart',
 {symbol:item.symbol,interval:'D',timezone:'Asia/Tokyo',theme:'dark',style:'1',backgroundColor:'#0c1622',gridColor:'#172536',allow_symbol_change:false,hide_side_toolbar:true,save_image:false,...options})
// Run once when the element comes near the screen.
export const soon=(place,run)=>new IntersectionObserver((list,o)=>{if(list.some(e=>e.isIntersecting)){o.disconnect();run()}},{rootMargin:'300px 0px'}).observe(place)
