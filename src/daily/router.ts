import {catalog,type Dataset} from './catalog.ts'
declare const __SERIES__:Record<string,Dataset>
const ids=new Set(catalog(__SERIES__).map(o=>o.id)),title=document.title
const $=(q:string)=>document.querySelector<HTMLElement>(q)!
let seen='',place=0
addEventListener('scroll',()=>{if(document.body.dataset.view==='list')place=scrollY},{passive:true})
function route(){
 const key=location.hash.slice(1)
 if(key==='calendar'){location.replace('/calendar/');return} // the address used before the calendar had its own page
 const view=ids.has(key)?'chart':'list',kept=place
 document.body.dataset.view=view
 document.body.classList.toggle('terminal',view==='chart')
 $('#list').hidden=view!=='list';$('#chart').hidden=view!=='chart'
 if(view!=='chart')document.title=title
 const part=key==='bonds'||key==='sources'?document.getElementById(key):null
 // Back from a chart returns to the same place in the list.
 if(part)part.scrollIntoView()
 else if(view!==seen)scrollTo(0,view==='list'&&seen==='chart'?kept:0)
 seen=view
}
addEventListener('hashchange',route)
route()
