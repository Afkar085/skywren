import { chromium } from 'playwright'
import { writeFileSync, mkdirSync } from 'node:fs'
const id=process.argv[2]||'final'
const b=await chromium.launch({channel:'chromium',args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']})
try{
const p=await b.newPage({viewport:{width:1280,height:720}})
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
p.on('response',r=>{if(r.status()>=400)console.log(r.status(),r.url())})
await p.goto((process.env.SKYWREN_URL||'http://127.0.0.1:5173')+'/corner.html?clean',{timeout:120000})
await p.waitForFunction(()=>window.corner,null,{timeout:120000})
const stats=await p.evaluate(()=>window.corner)
if(errors.length)throw Error(errors[0]);console.log(stats)
mkdirSync('art/review',{recursive:true})
writeFileSync('art/review/'+id+'.json',JSON.stringify(stats))
await p.screenshot({path:'art/review/'+id+'.jpg',quality:94})
}finally{await b.close()}
