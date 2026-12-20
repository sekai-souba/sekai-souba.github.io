// The row of stock exchanges: open or closed, their own time, and the time left.
import {status,left} from '../lib/hours.mjs'
const words={open:'取引中',break:'昼休み',closed:'閉場'}
export function strip(){
 const cells=[...document.querySelectorAll('#hours [data-market]')].map(node=>({m:__MARKETS__.find(m=>m.id===node.dataset.market),node,state:node.querySelector('.state'),here:node.querySelector('.here'),left:node.querySelector('.left')}))
 function draw(){
  if(document.hidden)return
  const now=Date.now()
  for(const c of cells){
   const s=status(c.m,now)
   c.node.dataset.state=s.state
   c.state.textContent=words[s.state]+(s.state!=='closed'&&s.short?'・短縮':'')
   c.here.textContent='現地 '+s.here.time+(s.sure?'':' 参考')
   c.left.textContent=s.until?s.next+'まで '+left(s.until-now):''
   c.node.title=c.m.exchange+(s.why?'（'+s.why+'）':'')+(s.short&&s.state!=='closed'?'（'+s.short+'のため短縮取引）':'')+(s.sure?'':'　通常取引時間に基づく参考表示')
  }
 }
 draw();setInterval(draw,1000);document.addEventListener('visibilitychange',draw)
}
