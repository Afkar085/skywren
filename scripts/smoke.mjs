import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch()
try{
 const page=await browser.newPage({viewport:{width:640,height:360}})
 page.on('pageerror',console.error)
 await page.goto((process.env.SKYWREN_URL||'http://127.0.0.1:5173')+'/?scene=flight')
 const key=page.keyboard
 const state=()=>page.evaluate(()=>window.__game)
 await page.waitForFunction(()=>window.__game?.frames>2)
 await key.down('w')
 await key.down('Shift')
 await page.waitForFunction(()=>window.__game.speed>70)
 await key.press('q')
 assert((await state()).rolls>0)
 await key.up('w')
 await key.up('Shift')
 await page.waitForFunction(()=>window.__game.speed===0)
 console.log(await state())
 console.log(await page.evaluate(async()=>{
 const {move}=await import('/src/collision.ts')
 const {V,solids}=await import('/src/world.ts')
 let count=0
 for(const b of [solids.at(-1),solids.find(b=>b.round)])for(const speed of [10,40,75])for(let i=0;i<10;i++){
 const angle=i*.14,n=new V(Math.cos(angle),0,Math.sin(angle))
 const start=new V(b.x,10,b.z).addScaledVector(n,(b.round?b.w:b.w/Math.max(n.x,n.z))+.56)
 const vel=n.clone().multiplyScalar(-speed)
 for(let j=0;j<5;j++){
 move(start,vel,1/60)
 const x=Math.abs(start.x-b.x),z=Math.abs(start.z-b.z)
 if((b.round?Math.hypot(x,z)-b.w:Math.hypot(Math.max(0,x-b.w),Math.max(0,z-b.d)))<.5499)throw Error('penetration')
 }
 if(speed>=40&&vel.length()<1)throw Error('stuck')
 count++
 }
 return count+' wall tests'
 }))
 for(let i=0;i<20;i++){
 await key.down('Space')
 await page.waitForFunction(()=>window.__game.position.y>2&&!window.__game.grounded)
 await key.up('Space');await key.down('c')
 await page.waitForFunction(()=>window.__game.grounded)
 await key.up('c')
 }
 console.log('landings',(await state()).landings)
 await page.goto((process.env.SKYWREN_URL||'http://127.0.0.1:5173')+'/?scene=workshop')
 await page.waitForFunction(()=>window.__game?.grounded)
 await key.down('w')
 await page.waitForFunction(()=>window.__game.speed===2)
 await key.down('Shift')
 await page.waitForFunction(()=>window.__game.speed===6)
 await key.press('Space')
 await page.waitForFunction(()=>window.__game.position.y>40.3)
 await page.waitForFunction(()=>window.__game.grounded)
 await page.waitForFunction(()=>window.__game.position.y===0)
 console.log('walk/run/jump/roof/street passed')
}finally{await browser.close()}
