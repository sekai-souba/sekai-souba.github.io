// The TradingView charts of the written pages. The build adds this file only to pages that have such charts.
import {find} from '../lib/catalog.mjs'
import {add,setRange,large} from './widgets.js'
import {soon} from './soon.js'
const $=q=>document.querySelector(q),all=q=>[...document.querySelectorAll(q)]
for(const card of all('.card')){const item=find(card.dataset.id);if(item.symbol)add(card.querySelector('.frame'),item)}
const range=r=>{for(const b of all('[data-range]'))b.setAttribute('aria-pressed',String(b.dataset.range===r));setRange(r)}
for(const b of all('[data-range]'))b.onclick=()=>range(b.dataset.range)
range('1D')
// The large chart. Other markets of the page can be put in it.
const big=$('#bigchart')
if(big){
 const show=(id,options={})=>{for(const b of all('[data-pick]'))b.setAttribute('aria-pressed',String(b.dataset.pick===id));large(big,find(id),options)}
 for(const b of all('[data-pick]'))b.onclick=()=>show(b.dataset.pick)
 soon(big,()=>show(big.dataset.id))
 for(const b of all('.big'))b.onclick=()=>{show(b.closest('.card').dataset.id);big.scrollIntoView({block:'center'})}
}else for(const b of all('.big'))b.hidden=true
// Two markets in one official widget, each with its own scale.
for(const box of all('[data-compare]'))soon(box,()=>{const [a,b]=box.dataset.compare.split(' ').map(find);large(box,a,{compareSymbols:[{symbol:b.symbol,position:'NewPriceScale'}]})})
