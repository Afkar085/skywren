// Browser check for the rescue marker, edge arrow and smoke flare.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const base=process.env.SKYWREN_URL||'http://127.0.0.1:5173'
const shots=process.argv[2]
const b=await chromium.launch({channel:'chromium',args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']})
try{
 const p=await b.newPage({viewport:{width:960,height:540}})
 const errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.goto(base+'/?scene=rescue&seed=123&manual')
 await p.waitForFunction(()=>window.advance&&window.__game.frames>3)
 const read=async()=>{await p.waitForTimeout(120);return p.evaluate(()=>({m:{...window.__marker},text:document.querySelector('#marker').textContent,shown:!document.querySelector('#marker').hidden,ui:document.querySelector('#ui').textContent,d:window.__game.distance}))}
 const turn=async n=>{await p.keyboard.down('ArrowLeft');await p.evaluate(n=>window.advance(n),n);await p.keyboard.up('ArrowLeft')}
 await p.evaluate(()=>window.advance(1))
 const seen={on:0,edge:0}
 for(let i=0;i<16;i++){
  const s=await read()
  assert(s.shown&&/\d+ m/.test(s.text),JSON.stringify(s))
  assert(!/east|north/.test(s.ui),s.ui)
  assert(s.m.x>=0&&s.m.x<=960&&s.m.y>=0&&s.m.y<=540,JSON.stringify(s.m))
  const key=s.m.onScreen?'on':'edge'
  if(!seen[key]&&shots)await p.screenshot({path:`${shots}/marker-${key}.png`})
  seen[key]++
  await turn(13)
 }
 assert(seen.on&&seen.edge,JSON.stringify(seen))
 await p.evaluate(()=>{window.__game.pieces=window.__game.pieces.filter(i=>i!==1)})
 const s=await read()
 assert(!s.shown&&s.m.smoke,'smoke only')
 assert(!/\d+ ?m\b/.test(s.ui),'no distance without helmet: '+s.ui)
 for(let i=0;i<16;i++){if(shots&&i===8)await p.screenshot({path:`${shots}/marker-smoke.png`});await turn(13)}
 assert.deepEqual(errors,[])
 console.log('marker passed',seen)
}finally{await b.close()}
