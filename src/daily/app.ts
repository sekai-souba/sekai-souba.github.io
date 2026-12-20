// The daily page: the list, the calendar and the chart are views chosen by the hash.
// The router is imported first, so a view is visible before the code that measures or draws in it runs.
import './router.ts'
import './site.ts'
import './terminal.ts'
document.querySelector('#wait')?.remove()
