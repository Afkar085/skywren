// BRIEF section 19, lines 1 to 16. Every key press is a real browser key press.
// With ?manual the clock only moves when the test calls advance(), so results do not depend on the computer.
import {expect,test} from '@playwright/test'
const POINTS=[[300,40,250],[150,30,300],[590,55,250],[120,60,600],[150,35,110],[690,60,470],[390,30,700],[460,170,80]]
const BEST=[[],[2,3],[2,3],[5,6],[5,6],[4],[1]]
const errors=[]
test.beforeEach(({page})=>{errors.length=0;page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})})
test.afterEach(()=>expect(errors).toEqual([]))

const state=page=>page.evaluate(()=>{const {position:{x,y,z},...g}=window.__game;return {...g,x,y,z}})
const open=async(page,query='')=>{await page.goto('/'+query);await page.waitForFunction(()=>window.__game?.frames>5)}
const run=async(page,seconds)=>{await page.evaluate(n=>window.advance(n),Math.round(seconds*60));return state(page)}
const press=async(page,key,seconds=1/60)=>{await page.keyboard.press(key);return run(page,seconds)}
const hold=async(page,keys,seconds)=>{for(const k of keys)await page.keyboard.down(k);const s=await run(page,seconds);for(const k of keys)await page.keyboard.up(k);return s}
const place=(page,x,y,z,yaw=0,speed=0)=>page.evaluate(a=>window.place(a),{x,y,z,yaw,speed})
const goTo=async(page,site)=>{const [x,y,z]=POINTS[site];await place(page,x,y+3,z);await page.evaluate(()=>window.clearFoes());return run(page,1/60)}
/** Beats the Grinder with real shots: she hovers over the tower, looks at the nearest target and holds G. */
const beatBoss=async page=>{
 await page.keyboard.down('g')
 for(let i=0;i<220&&(await state(page)).state==='boss';i++){
  await page.evaluate(()=>{const n=window.__game.nearest;if(n)window.place({x:460,y:186,z:80,yaw:Math.atan2(-(n.x-460),-(n.z-80)),pitch:Math.atan2(n.y-187,Math.hypot(n.x-460,n.z-80))})})
  for(let k=0;k<3;k++){await page.evaluate(()=>window.advance(5));await page.evaluate(()=>new Promise(r=>requestAnimationFrame(r)))}
 }
 await page.keyboard.up('g');const s=await run(page,3.4);expect(s.state).toBe('crown');return s
}
const suitUp=async page=>{await hold(page,['w'],2);await press(page,'e');return press(page,'e')}
/** Saves the active place with a piece and waits until the next one starts. */
const save=async(page,piece)=>{const s=await state(page);await goTo(page,s.activeRescue);await press(page,'e');expect((await state(page)).state).toBe('wheel');await press(page,String(piece));return run(page,5.2)}
const miss=async page=>{const s=await state(page);return run(page,s.timer+2.1)}
const inRing=async(page,seconds)=>{
 await page.keyboard.down('w')
 for(let t=0;t<seconds;t+=.1){
 const s=await state(page);if(s.state!=='crown')break
 // Arrow keys steer the force point: 1.6 units per second.
 const keys=[];if(Math.abs(s.ring-s.force)>.05)keys.push(s.ring>s.force?'ArrowRight':'ArrowLeft');if(Math.abs(s.ringY-s.forceY)>.05)keys.push(s.ringY>s.forceY?'ArrowDown':'ArrowUp')
 for(const k of keys)await page.keyboard.down(k);await run(page,.05);for(const k of keys)await page.keyboard.up(k);await run(page,.05)
 }
 await page.keyboard.up('w')
 return state(page)
}

test('1 title, play, free roam, pause, mute, restart',async({page})=>{
 await open(page)
 expect((await state(page)).state).toBe('title')
 await expect(page.getByText('Save five places. Each one costs a piece of your suit.')).toBeVisible()
 await page.getByRole('button',{name:'Play'}).click()
 expect((await state(page)).state).toBe('workshop')
 await page.goto('/?scene=rescue');await page.waitForFunction(()=>window.__game?.frames>5)
 await page.keyboard.press('Escape');let s=await state(page);expect(s.paused).toBe(true)
 await expect(page.getByText('Paused')).toBeVisible()
 await page.waitForTimeout(500);expect((await state(page)).timer).toBe(s.timer)
 await page.keyboard.press('Escape');await page.waitForTimeout(300)
 s=await state(page);expect(s.paused).toBe(false);const before=s.timer
 await page.waitForTimeout(300);expect((await state(page)).timer).toBeLessThan(before)
 await page.keyboard.press('m');expect((await state(page)).muted).toBe(true)
 await page.keyboard.press('m');expect((await state(page)).muted).toBe(false)
 await page.keyboard.press('Escape')
 const t=Date.now();await page.keyboard.press('r');await page.waitForFunction(()=>window.__game.state==='workshop'&&!window.__game.paused);expect(Date.now()-t).toBeLessThan(2000)
 await page.keyboard.press('Escape');await page.getByRole('button',{name:'Title'}).click()
 await page.getByRole('button',{name:'Free Roam'}).click()
 s=await state(page);expect([s.state,s.suited,s.pieces.length]).toEqual(['roam',true,6])
 await page.keyboard.press('f');expect((await state(page)).suited).toBe(false)
 await page.keyboard.press('f');expect((await state(page)).suited).toBe(true)
 await page.keyboard.press('Escape');await page.getByRole('button',{name:'Restart'}).click()
 expect((await state(page)).state).toBe('roam')
})
test('1b losing the mouse pauses',async({page})=>{
 await open(page,'?scene=rescue');await page.mouse.click(400,300)
 await page.waitForFunction(()=>!!document.pointerLockElement)
 await page.evaluate(()=>document.exitPointerLock())
 await page.waitForFunction(()=>window.__game.paused)
})
test('1c Esc then R at any speed restarts and does not pause again',async({page})=>{
 await open(page,'?scene=rescue')
 for(const wait of [0,8,16,33,60,120,300]){
 await page.mouse.click(400,300);await page.waitForFunction(()=>!!document.pointerLockElement)
 await page.keyboard.press('Escape');if(wait)await page.waitForTimeout(wait);await page.keyboard.press('r')
 await page.waitForTimeout(500);const s=await state(page);expect([wait,s.state,s.paused]).toEqual([wait,'workshop',false])
 }
})
test('2 walk, run, jump, land on roof and street',async({page})=>{
 await open(page,'?scene=workshop&manual')
 expect((await hold(page,['w'],.5)).speed).toBeCloseTo(2,1)
 expect((await hold(page,['w','Shift'],.5)).speed).toBeCloseTo(6,1)
 await page.keyboard.press('Space');let top=0
 for(let i=0;i<60;i++)top=Math.max(top,(await run(page,1/60)).y)
 let s=await state(page);expect(top-40).toBeGreaterThan(1);expect(top-40).toBeLessThan(1.3);expect([s.y,s.grounded]).toEqual([40,true])
 s=await hold(page,['w','Shift'],8);expect([s.y,s.grounded]).toEqual([0,true])
 await expect(page.locator('#prompt')).toContainText('Return to the terrace')
 const back=await press(page,'e')
 expect([back.state,back.y,back.suited,back.order]).toEqual(['workshop',40,false,s.order])
 await hold(page,['w'],2)
 expect((await press(page,'e')).state).toBe('suitup')
 await open(page,'?scene=roam&manual')
 expect((await hold(page,['w'],.5)).speed).toBeCloseTo(2.5,1)
 expect((await hold(page,['w','Shift'],.5)).speed).toBeCloseTo(8,1)
})
test('3 suit up long, short and skipped',async({page})=>{
 const time=async()=>{await hold(page,['w'],2);await press(page,'e');expect((await state(page)).state).toBe('suitup');let n=1;while((await run(page,1/60)).state==='suitup')n++;return n/60}
 await open(page,'?manual');await press(page,'Enter')
 expect(await time()).toBeCloseTo(7.8,1)
 await press(page,'Escape');await press(page,'r');expect(await time()).toBeCloseTo(3.1,1)
 await press(page,'Escape');await press(page,'r');expect((await suitUp(page)).state).toBe('rescue')
})
test('4 take off, hover, cruise, boost, energy, brake, roll',async({page})=>{
 await open(page,'?scene=roam&manual')
 let s=await hold(page,['Space'],1.2);expect(s.y).toBeGreaterThan(50);expect(s.walking).toBe(false)
 s=await run(page,3);expect(s.speed).toBe(0);const y=s.y;expect((await run(page,2)).y).toBeCloseTo(y,3)
 await place(page,300,150,560)
 expect((await hold(page,['w'],3)).speed).toBeCloseTo(45,0)
 expect((await hold(page,['w','Shift'],2)).speed).toBeCloseTo(75,0)
 await run(page,3);expect((await state(page)).speed).toBe(0)
 await run(page,10);await place(page,300,150,580)
 s=await hold(page,['w','Shift'],5.1);expect([s.energy<2,s.empty]).toEqual([true,true])
 await page.keyboard.down('w');await page.keyboard.down('Shift');s=await run(page,2);expect(s.speed).toBeLessThan(46);await page.keyboard.up('w');await page.keyboard.up('Shift')
 s=await run(page,8.5);expect([s.energy,s.empty]).toEqual([100,false])
 s=await press(page,'q');expect([s.rolls,s.roll>0]).toEqual([1,true])
 await press(page,'q');expect((await state(page)).rolls).toBe(1)
 await run(page,1.6);expect((await press(page,'q')).rolls).toBe(2)
})
test('5 walls at 10, 40 and 75 m/s from 10 angles',async({page})=>{
 await open(page,'?scene=flight&manual')
 await page.keyboard.down('w')
 const bad=await page.evaluate(()=>{
 const g=window.__game,out=[],r=.55
 const inside=()=>window.solids.some(b=>g.position.y>=(b.base??0)&&g.position.y<b.h-.01&&(b.round?Math.hypot(g.position.x-b.x,g.position.z-b.z)<b.w+r-.02:Math.hypot(Math.max(0,Math.abs(g.position.x-b.x)-b.w),Math.max(0,Math.abs(g.position.z-b.z)-b.d))<r-.02))
 for(const b of [window.solids.find(b=>b.round),window.solids.find(b=>b.h===170),window.solids.filter(b=>!b.base)[3]])for(const speed of [10,40,75])for(let i=0;i<10;i++){
 const a=i/10*Math.PI*2+.1,n=[Math.cos(a),Math.sin(a)],d=(b.round?b.w:b.w/Math.max(Math.abs(n[0]),Math.abs(n[1])))+1.5
 const x=b.x+n[0]*d,z=b.z+n[1]*d
 window.place({x,y:Math.min(10,b.h/2),z,yaw:Math.atan2(n[0],n[1]),speed})
 let hit=false
 for(let t=0;t<60;t++){window.advance(1);if(inside())hit=true}
 if(hit)out.push(['inside',speed,i])
 const from=g.position.clone()
 window.place({...from,yaw:Math.atan2(-n[0],-n[1])});for(let t=0;t<60;t++)window.advance(1)
 if(g.position.distanceTo(from)<3)out.push(['stuck',speed,i])
 }
 return out
 })
 await page.keyboard.up('w');expect(bad).toEqual([])
})
test('6 land and take off 20 times',async({page})=>{
 await open(page,'?scene=roam&manual')
 for(let i=0;i<20;i++){
 let s=await hold(page,['Space'],.8);expect(s.walking).toBe(false);expect(s.y).toBeGreaterThan(42)
 s=await hold(page,['c'],2);expect([s.grounded,s.y]).toEqual([true,40])
 }
 expect((await state(page)).landings).toBe(20)
})
test('7 map edge, maximum height, river surface',async({page})=>{
 await open(page,'?scene=flight&manual')
 for(const [x,z,yaw] of [[60,300,Math.PI/2],[720,200,-Math.PI/2],[200,60,0],[200,720,Math.PI]]){
 await place(page,x,150,z,yaw);const s=await hold(page,['w','Shift'],4)
 for(const a of [s.x,s.z]){expect(a).toBeGreaterThanOrEqual(0);expect(a).toBeLessThanOrEqual(780)}
 }
 await place(page,300,200,300);expect((await hold(page,['Space'],5)).y).toBe(260)
 await place(page,225,20,340);const s=await hold(page,['c'],3);expect([s.y,s.grounded]).toEqual([0,true])
 expect((await hold(page,['Space'],1)).y).toBeGreaterThan(3)
})
test('8 scan, marker, smoke without the helmet',async({page})=>{
 await open(page,'?scene=rescue&seed=123&manual')
 await run(page,.1);await page.waitForTimeout(100)
 await expect(page.locator('#marker b')).toBeVisible();await expect(page.locator('#marker span')).toHaveText(/^\d+ m$/)
 expect((await press(page,'r')).scan).toBeGreaterThan(2.9);expect((await run(page,3.1)).scan).toBe(0)
 await save(page,1);await page.waitForTimeout(100)
 expect((await state(page)).pieces).not.toContain(1)
 await expect(page.locator('#marker b')).toBeHidden()
 expect(await page.evaluate(()=>window.__marker.smoke)).toBe(true)
 expect((await press(page,'r')).scan).toBe(0)
})
test('the rescue objective clears the timer and boost gauge',async({page})=>{
 await open(page,'?scene=rescue&manual&seed=123')
 for(const [width,height] of [[1024,600],[1280,720],[864,360],[412,839]]){
 await page.setViewportSize({width,height})
 const hud=await page.locator('#hud').boundingBox(),goal=await page.locator('#goal').boundingBox()
 expect(hud.x+hud.width<=goal.x||hud.y+hud.height<=goal.y).toBe(true)
 }
})
test('9 each piece at each place',async({page})=>{
 test.setTimeout(480_000) // 36 rescues plus the search for each starting site.
 for(let site=1;site<=6;site++){
 const seed=[null,999910,1099901,899919,99991,699937,799928][site]
 await open(page,'?scene=rescue&manual&seed='+seed);expect((await state(page)).activeRescue).toBe(site)
 for(let piece=1;piece<=6;piece++){
 if(piece>1){await press(page,'Escape');await press(page,'r');await suitUp(page)}
 await goTo(page,site);await press(page,'e');let s=await press(page,String(piece));expect(s.state).toBe('locking')
 const good=BEST[site].includes(piece)
 s=await run(page,1.4);expect(s.state).toBe('locking')
 s=await run(page,.2);expect(s.state).toBe(good?'gap':'locking')
 s=await run(page,1.5);s=await run(page,2)
 expect([s.saved,s.perfect,s.pieces.includes(piece),s.score]).toEqual([1,+good,false,1000+(good?500:0)+49*20])
 expect(s.timer).toBeGreaterThan(good?51:48);expect(s.timer).toBeLessThanOrEqual(good?53:50)
 expect(await page.evaluate(()=>window.attached())).not.toContain(piece)
 }
 }
})
test('9b wheel with the mouse, cancel, slow time',async({page})=>{
 await open(page,'?scene=rescue&manual&seed=123');await page.mouse.click(480,270);await page.waitForFunction(()=>!!document.pointerLockElement)
 let s=await state(page);await goTo(page,s.activeRescue)
 s=await press(page,'e');const t=s.timer;s=await run(page,1);expect(t-s.timer).toBeCloseTo(.2,2)
 expect((await press(page,'e')).state).toBe('rescue')
 await press(page,'e');await page.mouse.move(480,350,{steps:4});s=await run(page,.1);expect(s.pick).toBe(4)
 await page.mouse.down();await page.mouse.up();s=await run(page,.1);expect(s.state).toBe('locking');expect(s.pieces).not.toContain(4)
})
test('10 rescue in the last second, missed, all five missed',async({page})=>{
 await open(page,'?scene=rescue&manual&seed=7')
 let s=await state(page);await run(page,s.timer-.6);await goTo(page,s.activeRescue);await press(page,'e');s=await press(page,'2')
 expect(s.timer).toBeLessThan(1);s=await run(page,3.2);expect([s.saved,s.timeScore]).toEqual([1,0])
 await run(page,2);s=await miss(page);expect([s.saved,s.index,s.pieces.length]).toEqual([1,2,5])
 await open(page,'?scene=rescue&manual&seed=8');for(let i=0;i<5;i++)s=await miss(page)
 expect([s.state,s.saved,s.score,s.pieces.length]).toEqual(['finale',0,0,6])
})
test('11 losses multiply and the model shows it',async({page})=>{
 await open(page,'?scene=rescue&manual&seed=123')
 for(const id of [2,3,4,5,6])await save(page,id)
 let s=await state(page);expect(s.state).toBe('finale');expect(s.pieces).toEqual([1])
 expect(await page.evaluate(()=>window.attached())).toEqual([1])
 await place(page,250,200,560);s=await hold(page,['w'],3);expect(s.speed).toBeCloseTo(45*.7*.85*.85,1)
 await place(page,250,200,560);s=await hold(page,['w','Shift'],4);expect(s.speed).toBeCloseTo(75*.7*.85*.85,1)
})
for(const saved of [0,5])test(`12 recall with ${6-saved} pieces on`,async({page})=>{
 await open(page,'?scene=recall&manual&seed=5&saved='+saved)
 let s=await state(page);expect([s.state,s.pieces.length]).toEqual(['recall',6-saved])
 s=await run(page,saved?1.7:1);if(saved)expect(s.pieces.length).toBe(2)
 s=await run(page,1);expect([s.state,s.pieces.length,s.boss]).toEqual(['boss',6,true])
 expect(await page.evaluate(()=>window.attached())).toHaveLength(6)
})
test('13 crown won and lost',async({page})=>{
 await open(page,'?scene=crown&manual&seed=5');let s=await inRing(page,25);expect(s.state).toBe('won')
 s=await run(page,4);expect([s.state,s.won]).toEqual(['result',true])
 await expect(page.getByText('The crown holds')).toBeVisible()
 await open(page,'?scene=crown&manual&seed=5');s=await run(page,50.1);expect(s.state).toBe('lost')
 s=await run(page,3);expect([s.state,s.won]).toEqual(['result',false]);await expect(page.getByText('London will rebuild')).toBeVisible()
})
test('14 score, rank, best score, Hard Mode',async({page})=>{
 await open(page,'?manual&seed=123')
 await expect(page.getByRole('button',{name:'Hard Mode'})).toHaveCount(0)
 await press(page,'Enter');let s=await suitUp(page),expected=0
 for(let i=0;i<5;i++){s=await state(page);const id=s.pieces.find(id=>BEST[s.activeRescue].includes(id));expected+=1500+20*Math.floor(s.timer-1/60-1/60);await save(page,id)}
 s=await state(page);expect([s.saved,s.perfect]).toEqual([5,5]);expect(Math.abs(s.score-expected)).toBeLessThanOrEqual(100)
 await goTo(page,7);await press(page,'e');await run(page,2.6);await beatBoss(page);await inRing(page,25);s=await run(page,4)
 expect([s.state,s.rank,s.newBest]).toEqual(['result','Skywren',true]);expect(s.score).toBe(5000+2500+2000+3000+s.kills*100+s.timeScore)
 const best=s.score
 await page.getByRole('button',{name:'Hard Mode'}).click();await run(page,.1);s=await suitUp(page)
 expect(s.hard).toBe(true);expect(s.timer).toBeCloseTo(36,1)
 const timers=[];for(let i=0;i<5;i++){timers.push(Math.ceil((await state(page)).timer));s=await miss(page)}
 expect(timers).toEqual([36,36,36,37,38]);expect(Math.ceil(s.timer)).toBe(45)
 await run(page,48.5);s=await state(page);expect([s.state,s.rank,s.score,s.best]).toEqual(['result','Apprentice',0,best])
 await page.reload();await page.waitForFunction(()=>window.__game?.frames>5);await expect(page.getByRole('button',{name:'Hard Mode'})).toBeVisible()
})
test('15 ten restarts leave nothing behind',async({page})=>{
 await open(page,'?manual&seed=123');await press(page,'Enter');await suitUp(page)
 const cdp=await page.context().newCDPSession(page),rows=[]
 for(let i=0;i<10;i++){
 const s=await state(page);await goTo(page,s.activeRescue);await press(page,'e');await press(page,'2');await run(page,1)
 await press(page,'Escape');const t=Date.now();await press(page,'r');const ms=Date.now()-t
 const n=await state(page);expect([n.state,n.score,n.saved,n.pieces.length,n.speed,n.timer,n.paused]).toEqual(['workshop',0,0,6,0,0,false]);expect(ms).toBeLessThan(2000)
 await suitUp(page);await page.waitForTimeout(150)
 expect(await page.evaluate(()=>window.attached())).toHaveLength(6)
 await cdp.send('HeapProfiler.collectGarbage')
 rows.push({heap:(await cdp.send('Runtime.getHeapUsage')).usedSize/1e6,geometries:n.geometries,programs:n.programs,dom:await page.evaluate(()=>document.querySelectorAll('*').length)})
 }
 const a=rows[1],b=rows[9];console.log(JSON.stringify(rows.map(r=>r.heap)),JSON.stringify([a,b]))
 expect(b.heap-a.heap).toBeLessThan(1);expect([b.geometries,b.programs,b.dom]).toEqual([a.geometries,a.programs,a.dom])
})
test('16 tab hidden and back, resize, zoom',async({page})=>{
 await open(page,'?scene=rescue&seed=123')
 // Headless Chromium never hides a tab, so this sends the same signal the browser sends.
 const hide=on=>page.evaluate(on=>{Object.defineProperty(document,'hidden',{configurable:true,value:on});document.dispatchEvent(new Event('visibilitychange'))},on)
 await page.keyboard.down('w');await page.waitForTimeout(300);await hide(true)
 const a=await state(page);await page.waitForTimeout(1500);await hide(false);await page.waitForTimeout(200)
 const b=await state(page);expect(b.paused).toBe(true);expect(b.timer).toBe(a.timer);await page.keyboard.up('w')
 await page.waitForTimeout(400);await page.keyboard.press('Escape');await page.waitForTimeout(300);expect((await state(page)).timer).toBeLessThan(b.timer)
 const fits=()=>page.evaluate(()=>{const r=document.querySelector('canvas').getBoundingClientRect(),m=window.__marker;return Math.round(r.width)===innerWidth&&Math.round(r.height)===innerHeight&&m.x<=innerWidth&&m.y<=innerHeight&&document.documentElement.scrollWidth<=innerWidth})
 for(const [w,h] of [[1600,900],[700,400],[960,540]]){await page.setViewportSize({width:w,height:h});await page.waitForTimeout(200);expect(await fits()).toBe(true)}
 // Browser zoom is a smaller page with a higher pixel ratio.
 const cdp=await page.context().newCDPSession(page)
 for(const z of [.5,1.5,2]){await cdp.send('Emulation.setDeviceMetricsOverride',{width:Math.round(960/z),height:Math.round(540/z),deviceScaleFactor:z,mobile:false});await page.waitForTimeout(200);expect(await fits()).toBe(true)}
})
