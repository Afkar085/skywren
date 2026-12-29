// Screenshots of any moment. usage: node scripts/shots.mjs out.png "?scene=rescue&seed=123" [seconds] [w h]
import {chromium} from 'playwright'
const base=process.env.SKYWREN_URL||'http://127.0.0.1:5173'
const [,,out,query='',wait='1',w='960',h='540']=process.argv
const b=await chromium.launch({channel:'chromium',args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']})
try{
 const p=await b.newPage({viewport:{width:+w,height:+h}})
 p.on('pageerror',e=>console.log('ERROR',e.message))
 await p.goto(base+'/'+query);await p.waitForFunction(()=>window.__game?.frames>5)
 await p.waitForTimeout(+wait*1000);await p.screenshot({path:out})
}finally{await b.close()}
