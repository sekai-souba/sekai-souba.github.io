// The four calculated or converted quotes at the top of the daily page, prepared by scripts/build.mjs.
export type Quote={label:string,k:string,price:number,pct:number,unit:string,digits:number,day:string,prior:string,basis:string}
declare const __QUOTES__:Quote[]
export const items=__QUOTES__
export const stamp=(q:Quote)=>q.day.slice(5).replace('-','/')+' '+q.basis
export function notice(){
 const p=document.createElement('p')
 p.className='boardnote'
 p.innerHTML='<b>このページはリアルタイムではありません。</b>為替・ドル指数はECBの1日1回の参考レート、国債は日次、原油・天然ガスは米EIAが週次で公表する日次の現物価格です。ドル指数は当サイトの計算値で、ICEの指数とは異なります。公表された値を1日3回、自動で取り込みます。リアルタイムのチャートは<a href="./">トップページ</a>にあります。'
 return p
}
