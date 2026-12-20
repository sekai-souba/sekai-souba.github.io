// Table rows that the build writes into the pages, so that they can be read without JavaScript.
import {escape} from './card.mjs'
const week='日月火水木金土'
export const when=e=>e.day.slice(5).replace('-','/').replace(/^0/,'')+'（'+week[new Date(e.day).getUTCDay()]+'）'+(e.about?'正午ごろ':e.time)
export const event=e=>'<li data-at="'+e.at+'" data-country="'+e.country+'" data-stars="'+e.stars+'" data-day="'+e.day+'"'+(e.about?' data-about':'')+'><time datetime="'+e.day+(e.about?'':'T'+e.time+'+09:00')+'">'+when(e)+'</time><span>'+e.country+'</span><span class="stars" title="重要度 '+e.stars+'／3" aria-label="重要度 '+e.stars+'">'+'★'.repeat(e.stars)+'</span><span class="what">'+escape(e.title)+'</span><a class="from" href="'+e.link+'" target="_blank" rel="noopener">'+escape(e.source)+' ↗</a><span class="left"></span></li>'
