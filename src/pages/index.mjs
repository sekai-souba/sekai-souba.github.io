// All written pages, in the order of the menu. A page whose body is null is left out of the site, and so are links to it.
import {guides} from './guides.mjs'
import {info} from './info.mjs'
export const site={pages:[...guides,...info]}
