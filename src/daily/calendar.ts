// The line with the next economic release. The full list is the page /calendar/.
type Event={at:number,title:string,country:string,stamp:string}
declare const __CALENDAR__:Event[]
function countdown(delta:number){
 const sec=Math.ceil(delta/1000),d=Math.floor(sec/86400)
 return (d?d+'日 ':'')+[Math.floor(sec/3600)%24,Math.floor(sec/60)%60,sec%60].map(n=>String(n).padStart(2,'0')).join(':')
}
export function schedule(main:HTMLElement){
 const banner=document.createElement('a')
 banner.className='next';banner.href='/calendar/'
 main.prepend(banner)
 let shown:Event|undefined
 function render(){
  const now=Date.now(),next=__CALENDAR__.find(e=>e.at>now)
  if(!next){banner.textContent='発表予定の更新待ち';return}
  if(next!==shown){shown=next;banner.innerHTML='<span>次の発表　'+next.country+'</span><b>'+next.title+'</b><small>'+next.stamp+' JST</small><strong></strong>'}
  banner.querySelector('strong')!.textContent='あと '+countdown(next.at-now)
 }
 render();setInterval(render,1000)
}
