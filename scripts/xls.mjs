// Minimal reader for the numeric cells of a legacy .xls (OLE2 + BIFF8), as published by the US EIA.
// It reads numbers only, never formulas, links or macros, and throws on anything unexpected.
function need(ok){if(!ok)throw Error('Invalid workbook')}
function workbook(b){
  need(b.length>=512&&b.readUInt32LE(0)===0xe011cfd0&&b.readUInt32LE(4)===0xe11ab1a1)
  const size=1<<b.readUInt16LE(30),max=Math.floor(b.length/size)
  need(size===512||size===4096)
  const at=n=>{need(n>=0&&(n+2)*size<=b.length+size-1);return b.subarray((n+1)*size,(n+2)*size)}
  const fatSectors=[]
  for(let i=0;i<109;i++){const n=b.readInt32LE(76+i*4);if(n>=0)fatSectors.push(n)}
  for(let n=b.readInt32LE(68),guard=0;n>=0;guard++){
    need(guard<max)
    const s=at(n);for(let i=0;i<size/4-1;i++){const v=s.readInt32LE(i*4);if(v>=0)fatSectors.push(v)}
    n=s.readInt32LE(size-4)
  }
  const fat=fatSectors.flatMap(n=>{const s=at(n);return Array.from({length:size/4},(_,i)=>s.readInt32LE(i*4))})
  const chain=start=>{const out=[];for(let n=start;n>=0;n=fat[n]){need(out.length<max&&n<fat.length);out.push(at(n))}return Buffer.concat(out)}
  const dir=chain(b.readInt32LE(48))
  for(let p=0;p+128<=dir.length;p+=128){
    const len=dir.readUInt16LE(p+64)
    if(len>=2&&len<=64&&dir.toString('utf16le',p,p+len-2)==='Workbook'){
      const bytes=dir.readUInt32LE(p+120)
      need(bytes>=b.readUInt32LE(56))
      const stream=chain(dir.readInt32LE(p+116))
      need(stream.length>=bytes)
      return stream.subarray(0,bytes)
    }
  }
  need(false)
}
const rk=v=>{let n;if(v&2)n=v>>2;else{const d=Buffer.alloc(8);d.writeInt32LE(v&~3,4);n=d.readDoubleLE(0)}return v&1?n/100:n}
// Returns {sheetName:[[row,column,number],...]}.
export function numbers(file){
  const s=workbook(file),sheets={}
  const records=function*(p){
    while(p+4<=s.length){
      const id=s.readUInt16LE(p),len=s.readUInt16LE(p+2)
      need(p+4+len<=s.length)
      yield [id,s.subarray(p+4,p+4+len)]
      if(id===10)return
      p+=4+len
    }
  }
  for(const [id,r] of records(0)){
    need(id!==47) // encrypted
    if(id!==133)continue
    const n=r[6],name=r[7]&1?r.toString('utf16le',8,8+n*2):r.toString('latin1',8,8+n),cells=[]
    for(const [k,c] of records(r.readUInt32LE(0))){
      if(k===515)cells.push([c.readUInt16LE(0),c.readUInt16LE(2),c.readDoubleLE(6)])
      else if(k===638)cells.push([c.readUInt16LE(0),c.readUInt16LE(2),rk(c.readInt32LE(6))])
      else if(k===189)for(let i=0;i<(c.length-6)/6;i++)cells.push([c.readUInt16LE(0),c.readUInt16LE(2)+i,rk(c.readInt32LE(6+i*6))])
    }
    sheets[name]=cells
  }
  return sheets
}
