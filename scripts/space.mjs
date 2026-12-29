// Browser check for Space: tap jumps, hold takes off in the suit only.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const base=process.env.SKYWREN_URL||'http://127.0.0.1:5173'
const b=await chromium.launch({channel:'chromium',args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']})
try{
 const p=await b.newPage({viewport:{width:960,height:540}}),k=p.keyboard
 const g=()=>p.evaluate(()=>{const {position:{y},grounded,walking,suited,state}=window.__game;return {y,grounded,walking,suited,state}})
 const open=async q=>{await p.goto(base+'/?scene='+q);await p.waitForFunction(()=>window.__game?.frames>10);await p.evaluate(()=>{window.top_=0;setInterval(()=>window.top_=Math.max(window.top_,window.__game.position.y),4)})}
 const jumpHeight=async ms=>{const y=(await g()).y;await p.evaluate(()=>window.top_=0);await k.down('Space');await p.waitForTimeout(ms);await k.up('Space');await p.waitForTimeout(900);return await p.evaluate(()=>window.top_)-y}
 await open('workshop')
 for(const ms of [30,700]){const h=await jumpHeight(ms);console.log('no suit',ms,'ms ->',h.toFixed(2),'m');assert(h>1&&h<1.3);assert((await g()).grounded)}
 await open('roam')
 for(const ms of [30,120]){const h=await jumpHeight(ms);console.log('suit tap',ms,'ms ->',h.toFixed(2),'m');assert(h>1&&h<1.3);assert((await g()).grounded)}
 const h=await jumpHeight(900);console.log('suit hold 900 ms ->',h.toFixed(1),'m')
 const s=await g();assert(h>5&&!s.walking&&!s.grounded,JSON.stringify(s))
 console.log('space passed')
}finally{await b.close()}
