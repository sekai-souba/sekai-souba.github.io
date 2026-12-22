// Advertisements are off. When ads.json turns a slot on, the build adds its place to the page, and this starts only the
// slots for this kind of screen and only within their dates. Nothing is reloaded, moved or opened by itself.
export function slots(now=Date.now()){
 const day=new Date(now+9*36e5).toISOString().slice(0,10),wide=matchMedia('(min-width:761px)').matches
 for(const slot of document.querySelectorAll('.ad')){
  const {device,from,to}=slot.dataset,code=slot.querySelector('template')
  if((from&&day<from)||(to&&day>to))slot.remove()
  else if((device==='pc')===wide&&getComputedStyle(slot).display!=='none'&&code){
   // An advertisement may not be cut off, so a place wider than the window is taken away.
   if(slot.offsetWidth<parseFloat(slot.style.getPropertyValue('--w')))slot.remove()
   else code.replaceWith(document.importNode(code.content,true))
  }
 }
}
