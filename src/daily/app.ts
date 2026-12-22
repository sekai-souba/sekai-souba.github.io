// The daily page: the list, the calendar and the chart are views chosen by the hash.
// The router is imported first, so a view is visible before the code that measures or draws in it runs.
import './router.ts'
import './site.ts'
import './terminal.ts'
import {slots} from '../top/ads.js'
document.querySelector('#wait')?.remove()
// Places are hidden in the chart view, so a visitor who starts there gets them on returning to the list.
slots()
addEventListener('hashchange',()=>slots())
