// A simulated standard gamepad. A real controller still needs a try by hand.
import {expect,test} from '@playwright/test'
const fake=()=>{
 const pad={connected:true,mapping:'standard',index:0,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}
 navigator.getGamepads=()=>[pad];window.__pad=pad
}
const state=page=>page.evaluate(()=>{const {position:{x,y,z},...g}=window.__game;return {...g,x,y,z}})
const button=async(page,i,ms=80)=>{await page.evaluate(i=>{window.__pad.buttons[i]={pressed:true,value:1}},i);await page.waitForTimeout(ms);await page.evaluate(i=>{window.__pad.buttons[i]={pressed:false,value:0}},i);await page.waitForTimeout(80)}
const stick=(page,...axes)=>page.evaluate(a=>{window.__pad.axes=a},axes)
test('gamepad: menu, walk, suit up, fly, wheel',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message))
 await page.addInitScript(fake);await page.goto('/?seed=123');await page.waitForFunction(()=>window.__game?.frames>10)
 await button(page,0);let s=await state(page);expect(s.state).toBe('workshop')
 await page.waitForTimeout(700)
 await stick(page,0,-.55,0,0);await page.waitForTimeout(400);s=await state(page);expect(s.speed).toBeGreaterThan(.4);expect(s.speed).toBeLessThan(1.6)
 await stick(page,0,-1,0,0);await page.waitForFunction(()=>window.__game.position.z<251);await stick(page,0,0,0,0)
 await button(page,2);expect((await state(page)).state).toBe('suitup');await button(page,2);expect((await state(page)).state).toBe('rescue')
 const y=(await state(page)).y;await button(page,0,900);expect((await state(page)).y).toBeGreaterThan(y+4)
 const yaw=(await state(page)).yaw;await stick(page,0,0,1,0);await page.waitForTimeout(500);await stick(page,0,0,0,0);expect(yaw-(await state(page)).yaw).toBeGreaterThan(.5)
 await page.evaluate(()=>{window.__pad.buttons[7]={pressed:true,value:1};window.__pad.axes=[0,-1,0,0]});await page.waitForFunction(()=>window.__game.speed>60)
 await button(page,4);expect((await state(page)).rolls).toBe(1)
 await page.evaluate(()=>{window.__pad.buttons[7]={pressed:false,value:0};window.__pad.axes=[0,0,0,0]})
 await button(page,9);expect((await state(page)).paused).toBe(true);await page.waitForTimeout(400);await button(page,9);expect((await state(page)).paused).toBe(false)
 await page.goto('/?scene=rescue&manual&seed=123');await page.waitForFunction(()=>window.__game?.frames>5)
 await page.evaluate(()=>window.place({x:390,y:33,z:700}));await page.evaluate(()=>{window.clearFoes();window.advance(1)})
 await button(page,2);expect((await state(page)).state).toBe('wheel')
 await stick(page,0,0,0,1);await page.waitForFunction(()=>window.__game.pick===4);await stick(page,0,0,0,0)
 await button(page,2);s=await state(page);expect(s.state).toBe('locking');expect(s.pieces).not.toContain(4)
 expect(errors).toEqual([])
})
