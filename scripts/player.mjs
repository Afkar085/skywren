// A player for tests: plays SKYWREN in real time with real key presses and mouse movement only.
// It reads window.__game to decide what to press, and never writes to it.
import {readFile} from 'node:fs/promises'
import {extname,join} from 'node:path'
import {chromium} from 'playwright'
// SKYWREN_DIST=folder plays a finished build straight from disk, so editing the source cannot disturb a long run.
const dist=process.env.SKYWREN_DIST
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.wasm':'application/wasm'}
export const base=dist?'http://skywren.test':process.env.SKYWREN_URL||'http://127.0.0.1:5173'
export async function launchBrowser(){
 const b=await chromium.launch({channel:'chromium',args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']})
 // Say why a page crashed. "oom" means the computer ran out of memory.
 const cdp=await b.newBrowserCDPSession();await cdp.send('Target.setDiscoverTargets',{discover:true})
 cdp.on('Target.targetCrashed',e=>console.log('PAGE CRASHED',e.status,e.errorCode))
 return b
}
const LOOK=.003,MOUSE=.008,ANCHOR=3,BRAKE=45
export const BEST=[[],[2,3],[2,3],[5,6],[5,6],[4],[1]]
export const POINTS=[[300,40,250],[150,30,300],[590,55,250],[120,60,600],[150,35,110],[690,60,470],[390,30,700],[460,170,80]]
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))

export async function createPlayer(browser,query='',size={width:1280,height:720}){
 const page=await browser.newPage({viewport:size}),k=page.keyboard,down=new Set(),errors=[]
 if(dist)await page.route('http://skywren.test/**',async r=>{
 const path=new URL(r.request().url()).pathname
 const file=join(dist,path==='/'?'index.html':path)
 try{await r.fulfill({body:await readFile(file),contentType:types[extname(file)]||'application/octet-stream'})}catch{await r.fulfill({status:404})}
 })
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 // Record every frame gap together with what the game was doing.
 await page.addInitScript(()=>{
 window.__gaps=[];let last=0
 const f=t=>{if(last&&window.__game?.frames>5&&!document.hidden){const d=t-last;if(d>50)window.__gaps.push([Math.round(d),window.__game.state,Math.round(t)])}last=t;requestAnimationFrame(f)}
 requestAnimationFrame(f)
 })
 await page.goto(base+'/'+query)
 await page.waitForFunction(()=>window.__game?.frames>5,null,{timeout:70000}).catch(e=>{throw Error(errors.join()||e.message)})
 const state=()=>page.evaluate(()=>{const {position:{x,y,z},order,nearest:n,...g}=window.__game;return {...g,x,y,z,nearest:n&&{x:n.x,y:n.y,z:n.z},order:[...order],locked:!!document.pointerLockElement}})
 const keys=async want=>{
 for(const key of [...down])if(!want.includes(key)){down.delete(key);await k.up(key)}
 for(const key of want)if(!down.has(key)){down.add(key);await k.down(key)}
 }
 let mx=size.width/2,my=size.height/2
 // Mouse moves are relative while the pointer is locked. Lift the mouse back to the middle by crossing in small known steps.
 const mouse=async(dx,dy)=>{
 dx=Math.max(-300,Math.min(300,Math.round(dx)));dy=Math.max(-200,Math.min(200,Math.round(dy)))
 if(!dx&&!dy)return
 mx+=dx;my+=dy;await page.mouse.move(mx,my)
 }
 const until=async(test,limit=20000)=>{
 const end=Date.now()+limit
 for(;;){const s=await state();if(test(s))return s;if(Date.now()>end)throw Error('timeout in '+s.state+' '+JSON.stringify(s));await page.waitForTimeout(40)}
 }
 async function suitUp(skip=true){
 await until(s=>s.state==='workshop')
 for(let s=await state();Math.abs(s.z-250)>1.2;s=await state()){await keys([s.z>250?'w':'s']);await page.waitForTimeout(25)}
 await keys([])
 await k.press('e');await until(s=>s.state==='suitup')
 if(skip)await k.press('e')
 // The first round starts with training. Enter skips it.
 const s=await until(s=>s.state==='rescue'||s.state==='train',12000);if(s.state==='rescue')return s
 await k.press('Enter');return until(s=>s.state==='rescue',3000)
 }
 /** Looks at the nearest machine and holds the fire key until `done` says stop. Rolls now and then to dodge. */
 async function fight(done){
 let n=0
 for(;;){
 const s=await state();if(done(s)){await keys([]);return s}
 if(!s.nearest){await keys([]);await page.waitForTimeout(40);continue}
 const dx=s.nearest.x-s.x,dy=s.nearest.y-s.y-1,dz=s.nearest.z-s.z,flat=Math.hypot(dx,dz),d=Math.hypot(flat,dy),yaw=Math.atan2(-dx,-dz),pitch=Math.max(-1.4,Math.min(1.4,Math.atan2(dy,Math.max(.5,flat))))
 await mouse(-wrap(yaw-s.yaw)/LOOK*.6,-(pitch-s.pitch)/LOOK*.6)
 await keys([...(d<125?['g']:[]),...(d>70&&Math.abs(wrap(yaw-s.yaw))<.4?['w']:[])])
 if(++n%70===0)await k.press('q')
 await page.waitForTimeout(25)
 }
 }
 // Fly to the active place. Returns false if the round moved on first.
 async function fly(expect){
 for(;;){
 const s=await state()
 if(s.state!==expect){await keys([]);return false}
 if(s.foes&&s.distance<90&&s.y>POINTS[s.activeRescue][1]-6){await fight(s=>!s.foes||s.state!==expect);continue}
 const [x,h,z]=POINTS[s.activeRescue],dx=x-s.x,dz=z-s.z,flat=Math.hypot(dx,dz),dy=h+ANCHOR-s.y,d=Math.hypot(flat,dy)
 if(s.distance<=5&&s.speed<11&&d<=5.4){await keys([]);return true}
 // Over the roofs first, then straight at the place.
 const high=Math.max(74,h+12),climbing=s.y<high-6&&flat>70
 const aimY=flat>70&&s.y<high+20?Math.max(dy,(high-s.y)):dy
 const yaw=Math.atan2(-dx,-dz),pitch=Math.max(-1.4,Math.min(1.4,Math.atan2(aimY,Math.max(flat,.5))))
 if(flat>2.5)await mouse(-wrap(yaw-s.yaw)/LOOK*.6,-(pitch-s.pitch)/LOOK*.6)
 const facing=Math.abs(wrap(yaw-s.yaw))<.5,stop=s.speed*s.speed/(2*BRAKE)+s.speed*.12+2
 const want=[]
 if(flat>2.5&&facing&&d>stop)want.push('w')
 if(facing&&d>stop+50&&s.energy>5)want.push('Shift')
 if(climbing&&s.y<high-15)want.push('Space')
 if(flat<=5&&s.speed<11&&dy<-2)want.push('c')
 if(flat<=5&&s.speed<11&&dy>2)want.push('Space')
 await keys(want);await page.waitForTimeout(25)
 }
 }
 async function hold(good=true){
 await until(s=>s.state==='crown'||s.state==='lost'||s.state==='result',9000)
 for(;;){
 const s=await state()
 if(s.state!=='crown'){await keys([]);return}
 if(good){await keys(['w']);await mouse((s.ring-s.force)/MOUSE*.8,(s.ringY-s.forceY)/MOUSE*.8)}else await keys([])
 await page.waitForTimeout(25)
 }
 }
 /** plan(i,state) returns 'best', 'wrong' or 'miss' for each rescue. crown: 'win', 'lose' or 'late'. */
 async function round({plan=()=>'best',crown='win',skip=true}={}){
 let s=await suitUp(skip)
 const log=[]
 for(let i=0;i<5;i++){
 s=await until(s=>s.state==='rescue'&&s.index===i,8000)
 const how=plan(i,s),site=s.activeRescue
 if(how==='miss'){await until(s=>s.index===i+1,70000);log.push('missed '+site);continue}
 const there=await fly('rescue')
 if(there){
 await k.press('e');s=await until(s=>s.state!=='rescue',2000)
 if(s.state==='wheel'){
 const good=s.pieces.find(id=>BEST[site].includes(id)),bad=s.pieces.find(id=>!BEST[site].includes(id))
 const id=how==='best'?good??bad:bad??good
 await k.press(String(id));log.push(`${site}:${id} ${s.timer.toFixed(1)}s`)
 }
 }else log.push('late '+site)
 await until(s=>s.index===i+1,12000)
 }
 await until(s=>s.state==='finale',8000)
 if(crown!=='late'&&await fly('finale')){await k.press('e');await until(s=>s.state==='boss',6000);await fight(s=>s.state!=='boss');await hold(crown==='win')}
 s=await until(s=>s.state==='result',70000)
 return {...s,log}
 }
 // Real memory after a forced clean up, so a leak shows as steady growth.
 const cdp=await page.context().newCDPSession(page)
 const memory=async()=>{await cdp.send('HeapProfiler.collectGarbage');const {usedSize}=await cdp.send('Runtime.getHeapUsage');const {nodes}=await cdp.send('Memory.getDOMCounters');const s=await state();return {heapMB:+(usedSize/1e6).toFixed(1),domNodes:nodes,geometries:s.geometries,programs:s.programs}}
 return {page,k,memory,state,keys,mouse,until,suitUp,fly,fight,hold,round,errors,gaps:()=>page.evaluate(()=>window.__gaps.splice(0))}
}
