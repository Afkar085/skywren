// Machines, training, single suit parts, the catch in the air, and standing on the landmarks.
import {expect,test} from '@playwright/test'
const errors=[]
test.beforeEach(({page})=>{errors.length=0;page.on('pageerror',e=>errors.push(e.message))})
test.afterEach(()=>expect(errors).toEqual([]))
const open=async(page,q)=>{await page.goto('/'+q);await page.waitForFunction(()=>window.__game?.frames>5)}
const state=page=>page.evaluate(()=>{const {position:{x,y,z},...g}=window.__game;return {...g,x,y,z}})
// Small pieces with a drawn frame between them, because aiming uses the camera.
const run=async(page,seconds)=>{for(let n=Math.round(seconds*60);n>0;n-=6){await page.evaluate(n=>window.advance(n),Math.min(6,n));await page.evaluate(()=>new Promise(r=>requestAnimationFrame(r)))}return state(page)}
const drop=async(page,x,y,z)=>{await page.evaluate(a=>window.place(a),{x,y,z});await page.keyboard.down('c');await page.evaluate(()=>{for(let i=0;i<600&&!window.__game.walking;i++)window.advance(1)});await page.keyboard.up('c');return state(page)}
test('a place can only be saved when its machines are destroyed',async({page})=>{
 await open(page,'?scene=rescue&manual&seed=123');let s=await state(page);expect([s.activeRescue,s.foes]).toEqual([6,5])
 await page.evaluate(()=>window.place({x:390,y:33,z:700}));await run(page,.1);await page.keyboard.press('e');expect((await run(page,.1)).state).toBe('rescue')
 await page.evaluate(()=>window.place({x:396,y:42,z:738}));await run(page,2)
 await page.keyboard.down('g')
 for(let i=0;i<60&&(await state(page)).foes;i++){await page.evaluate(()=>{const n=window.__game.nearest,q=window.__game.position;if(n)window.place({x:396,y:42,z:738,yaw:Math.atan2(q.x-n.x,q.z-n.z),pitch:Math.atan2(n.y-q.y-1,Math.hypot(q.x-n.x,q.z-n.z))})});await run(page,.3)}
 await page.keyboard.up('g');s=await run(page,.1);expect([s.foes,s.kills,s.score]).toEqual([0,5,500])
 await page.evaluate(()=>window.place({x:390,y:33,z:700}));await run(page,.1);await page.keyboard.press('e');expect((await run(page,.05)).state).toBe('wheel')
})
test('training teaches one thing at a time, then the first rescue starts',async({page})=>{
 await open(page,'?manual');await page.getByRole('button',{name:'Training'}).click()
 await page.keyboard.down('w');await run(page,2);await page.keyboard.up('w');await page.keyboard.press('e');await run(page,.05);await page.keyboard.press('e')
 expect((await run(page,.05)).state).toBe('train')
 const goal=page.locator('#goal');await expect(goal).toContainText('Fly')
 await page.evaluate(()=>window.place({x:300,y:80,z:560}));await page.keyboard.down('w');await run(page,1.2);await expect(goal).toContainText('Boost')
 await page.keyboard.down('Shift');await run(page,1.2);await expect(goal).toContainText('Roll');await page.keyboard.up('Shift');await page.keyboard.up('w')
 await page.keyboard.press('q');await run(page,.1);await expect(goal).toContainText('Scan')
 await page.keyboard.press('r');await run(page,.1);await expect(goal).toContainText('Fight');expect((await state(page)).foes).toBe(3)
 await page.keyboard.down('g');for(let i=0;i<60&&(await state(page)).state==='train';i++){await page.evaluate(()=>{const n=window.__game.nearest;if(n)window.place({x:n.x,y:n.y+6,z:n.z+30,yaw:0,pitch:-.17})});await run(page,.3)}
 await page.keyboard.up('g');const s=await state(page);expect([s.state,s.index,s.score]).toEqual(['rescue',0,0])
})
test('free roam: single parts, thrusters only, F while falling',async({page})=>{
 await open(page,'?scene=roam&manual')
 await page.keyboard.press('2');expect((await run(page,1)).pieces).toEqual([1,3,4,5,6])
 await page.keyboard.press('b');expect((await run(page,1)).pieces).toEqual([4,5,6]);expect(await page.evaluate(()=>window.attached())).toEqual([4,5,6])
 await page.keyboard.press('f');expect((await run(page,1)).pieces).toHaveLength(6)
 await page.keyboard.press('f');expect((await run(page,2.4)).suited).toBe(false)
 await page.keyboard.down('ArrowUp');let s=await run(page,.4);expect(s.speed).toBeCloseTo(2,1)
 await page.keyboard.down('Shift');for(let i=0;i<60&&(await state(page)).grounded;i++)s=await run(page,.1)
 await page.keyboard.up('Shift');await page.keyboard.up('ArrowUp');expect((await state(page)).grounded).toBe(false)
 await page.keyboard.press('f');s=await run(page,2);expect([s.walking,s.suited,s.pieces.length,s.speed]).toEqual([false,true,6,0]);expect(s.y).toBeGreaterThan(5)
 await page.mouse.move(400,200);await page.mouse.wheel(0,-600);await page.waitForFunction(()=>window.__game.zoom<.7)
})
test('she stands on the wheel, crosses the bridges and rides the cable car',async({page})=>{
 await open(page,'?scene=flight&manual')
 for(const [x,y,z,h] of [[120,100,600,91.45],[120,75,603,62.4],[110,20,606,1.2],[690,75,470,61.15],[487,45,388,36.8]]){const s=await drop(page,x,y,z);expect([s.grounded,+s.y.toFixed(2)]).toEqual([true,h])}
 for(const [x,z,end] of [[150,372,262],[360,465,350],[480,465,350],[600,419,302]]){
  await drop(page,x,4,z);await page.keyboard.down('w');await page.keyboard.down('Shift');await page.evaluate(()=>window.advance(900));await page.keyboard.up('w');await page.keyboard.up('Shift')
  const s=await state(page);expect([x,s.z<end]).toEqual([x,true])
 }
 const cabin=await page.evaluate(()=>{for(let i=0;i<9000;i++){window.advance(1);const m=window.movers.find(m=>Math.abs(m.vz)>.03&&m.z>360&&m.z<440&&m.vz>0);if(m)return {x:m.x,y:m.h+.3,z:m.z+1}}})
 const a=await drop(page,cabin.x,cabin.y,cabin.z),b=await page.evaluate(()=>{window.advance(180);const {x,y,z}=window.__game.position;return {x,y,z,on:window.__game.grounded}})
 expect(b.on).toBe(true);expect(Math.abs(b.z-a.z)).toBeGreaterThan(5);expect(b.y).toBeGreaterThan(30)
})
test('the suit lives on the terrace: parts fly home and are called from there',async({page})=>{
 await open(page,'?scene=roam&manual')
 // Distance of every loose plate from her and from the terrace.
 const where=()=>page.evaluate(()=>{const h=window.__game.position,t={x:300,y:40,z:250};return window.suit.plates.filter(p=>p.group>=0&&!p.parent).map(p=>{const e=p.slot.matrixWorld.elements,c=p.centre,x=e[0]*c.x+e[4]*c.y+e[8]*c.z+e[12],y=e[1]*c.x+e[5]*c.y+e[9]*c.z+e[13],z=e[2]*c.x+e[6]*c.y+e[10]*c.z+e[14];return {on:p.on,her:Math.hypot(x-h.x,y-h.y,z-h.z),home:Math.hypot(x-t.x,y-t.y,z-t.z)}})})
 await page.evaluate(()=>window.place({x:120,y:91.6,z:600}));await page.keyboard.down('c');await page.evaluate(()=>{for(let i=0;i<300&&!window.__game.walking;i++)window.advance(1)});await page.keyboard.up('c')
 expect((await state(page)).grounded).toBe(true)
 await page.keyboard.press('f');await run(page,4);let list=await where()
 expect(list).toHaveLength(24);for(const p of list){expect(p.on).toBe(false);expect(p.home).toBeLessThan(4);expect(p.her).toBeGreaterThan(300)}
 await page.keyboard.press('f');await run(page,.2);list=await where();expect(list.some(p=>p.home<300&&p.her>30)).toBe(true)
 await run(page,1.3);list=await where();expect(list.every(p=>p.on&&p.her<2)).toBe(true)
})
