// node scripts/serve.mjs [port] [folder]   shows dist/ at http://127.0.0.1:8790/ on this computer only.
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {gzipSync} from 'node:zlib'
import {pathToFileURL} from 'node:url'
const port=Number(process.argv[2]??8790),root=process.argv[3]?pathToFileURL(process.argv[3]+'/'):new URL('../dist/',import.meta.url)
const types={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',json:'application/json',svg:'image/svg+xml',png:'image/png',xml:'application/xml',txt:'text/plain; charset=utf-8'}
createServer(async(q,r)=>{
 const path=new URL(q.url,'http://x').pathname;let file=decodeURIComponent(path).replace(/\/$/,'/index.html'),code=200,body
 const url=new URL('.'+file,root)
 try{if(!url.href.startsWith(root.href))throw 0;body=await readFile(url)}catch{
  if(!/\.\w+$/.test(file)){const ok=await readFile(new URL('.'+file+'/index.html',root)).catch(()=>null);if(ok){r.writeHead(301,{location:path+'/'});r.end();return}} // as GitHub Pages does
  code=404;file='/404.html';body=await readFile(new URL('.'+file,root)).catch(()=>Buffer.from('404'))
 }
 const type=types[file.split('.').at(-1)]??'application/octet-stream',zip=!/image\/png/.test(type)&&/gzip/.test(q.headers['accept-encoding']??'')
 r.writeHead(code,{'content-type':type,'cache-control':'max-age=600',...(zip?{'content-encoding':'gzip'}:{})});r.end(zip?gzipSync(body):body)
}).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port+'/'))
