// Counts down the rows of economic releases that the build wrote into the page.
import {left} from '../lib/hours.mjs'
export function countdowns(place){
 if(!place)return
 const rows=[...place.querySelectorAll('[data-at]')].map(node=>({node,at:Number(node.dataset.at),text:node.querySelector('.left'),about:node.hasAttribute('data-about')}))
 function draw(){
  if(document.hidden)return
  const now=Date.now();let first=true
  for(const r of rows){
   const past=r.at<=now;r.node.classList.toggle('past',past);r.node.classList.toggle('next',!past&&first);if(!past)first=false
   r.text.textContent=past?'発表予定時刻を経過':(r.about?'およそ ':'あと ')+left(r.at-now)
  }
 }
 draw();setInterval(draw,1000);document.addEventListener('visibilitychange',draw)
}
