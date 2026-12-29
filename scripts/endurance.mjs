import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
const b=await chromium.launch()
try{
 const p=await b.newPage({viewport:{width:640,height:360}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto((process.env.SKYWREN_URL||'http://127.0.0.1:5173')+'/?scene=flight')
 await p.waitForFunction(()=>window.__game?.frames>5)
 const k=p.keyboard, start=Date.now(), state=()=>p.evaluate(()=>window.__game)
 await k.down('Space');await k.down('Shift')
 await p.waitForFunction(()=>window.__game.position.y===260&&window.__game.energy<1)
 await k.up('Space');await k.up('Shift')
 await p.waitForFunction(()=>window.__game.energy===100)
 await k.down('s')
 await p.waitForFunction(()=>window.__game.position.z>580)
 await k.up('s')
 await p.waitForFunction(()=>window.__game.speed===0)
 await k.down('w')
 await p.waitForFunction(()=>window.__game.position.z<403)
 await k.up('w')
 await p.waitForFunction(()=>window.__game.speed===0)
 await k.down('c')
 await p.waitForFunction(()=>window.__game.grounded)
 await k.up('c')
 console.log('surface',await state())
 for(let i=0;Date.now()-start<300000;i++){
  await k.down('Space')
  await p.waitForFunction(()=>window.__game.position.y>90)
  await k.up('Space')
  const key=['w','d','s','a'][i%4]
  await k.down(key);await k.press('q')
  await p.waitForTimeout(3900);await k.up(key)
  await p.waitForTimeout(1200)
  const {position:{x,y,z}}=await state()
  assert(x>=0&&x<=600&&z>=0&&z<=600&&y>=0&&y<=260)
 }
 const end=await state()
 console.log(end,errors)
 writeFileSync('evidence/flight.json',JSON.stringify({end,errors,elapsed:Date.now()-start,average:end.frames*1000/(Date.now()-start)}))
 assert.equal(errors.length,0)
}finally{await b.close()}
