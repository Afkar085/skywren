import {test,expect} from '@playwright/test'
import {mkdirSync} from 'node:fs'
import {POINTS} from '../scripts/player.mjs'
test('left boot, right boot and back jets stay off after delivery',async({page:p})=>{
 await p.goto('/?scene=rescue&manual&seed=123')
 await p.waitForFunction(()=>window.__game?.frames>5)
 const go=n=>p.evaluate(n=>window.advance(n),n),live=new Set([4,5,6])
 const check=()=>expect.poll(()=>p.evaluate(()=>[...new Set(window.__game.burners)].sort())).toEqual([...live])
 const shots=process.env.HARNESS_SHOTS
 const inspect=async(label,expected)=>{
  await expect.poll(()=>p.evaluate(()=>window.__game.harness.load)).toBe(expected)
  const h=await p.evaluate(()=>window.__game.harness)
  expect(h.jets).toBe(2)
  if(expected===1)expect(h.plume).toBeGreaterThan(.75)
  if(shots){
   mkdirSync(shots,{recursive:true})
   await p.evaluate(()=>window.__shot=[.65,.12,2.8]);await p.waitForTimeout(380)
   await p.screenshot({path:shots+'/'+label+'.jpg'})
  }
 }
 await check();await inspect('full',0)
 for(const [id,expected] of [[5,.25],[6,.5],[2,.5],[3,.5],[4,1]]){
  const [x,y,z]=POINTS[await p.evaluate(()=>window.__game.activeRescue)]
  await p.evaluate(a=>window.place(a),{x:x+2.2,y:y+2.2,z:z+3.4,yaw:0,speed:0});await p.evaluate(()=>window.clearFoes())
  await go(1);await p.keyboard.press('e');await go(1);await p.keyboard.press(String(id));await go(202)
  live.delete(id);await check();await go(132)
  await p.evaluate(()=>window.place({x:315,y:90,z:320,speed:0}));await go(1);await inspect(id,expected)
 }
 expect(await p.evaluate(()=>window.__game.pieces)).toEqual([1])
 await p.keyboard.down('w');await go(30)
 expect(await p.evaluate(()=>window.__game.speed)).toBeLessThan(11)
 await p.keyboard.up('w')
 const [x,y,z]=POINTS[7]
 await p.evaluate(a=>window.place(a),{x,y:y+3,z,speed:0});await go(1)
 await p.keyboard.press('e');await go(165)
 await expect.poll(()=>p.evaluate(()=>window.__game.harness.load)).toBe(0)
 expect(await p.evaluate(()=>window.__game.pieces)).toHaveLength(6)
})