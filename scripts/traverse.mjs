import {launchBrowser,createPlayer,POINTS,BEST} from './player.mjs'
import sharp from 'sharp'
const label=process.argv[2],b=await launchBrowser()
try{
 const {page,k,errors}=await createPlayer(b,'?manual&seed=123',{width:1920,height:1080})
 const shot=async n=>sharp(await page.screenshot()).resize(520).jpeg().toFile('evidence/'+label+n+'.jpg')
 await page.getByRole('button',{name:'Play',exact:true}).click();await page.waitForFunction(()=>!!document.pointerLockElement)
 await page.waitForTimeout(450);await shot('start')
 const log=await page.evaluate(async({POINTS,BEST})=>{
 const g=__game,keys=new Set(),result=[]
 function hold(...a){
 for(const code of keys)if(!a.includes(code)){dispatchEvent(new KeyboardEvent('keyup',{code}));keys.delete(code)}
 for(const code of a)if(!keys.has(code)){dispatchEvent(new KeyboardEvent('keydown',{code}));keys.add(code)}
 }
 const go=(n,...a)=>{hold(...a);advance(n)}
 const mouse=(x,y)=>document.dispatchEvent(new MouseEvent('mousemove',{movementX:Math.round(x),movementY:Math.round(y),bubbles:true}))
 const show=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
 go(120,'KeyW');go(1,'KeyE');go(1);go(1,'KeyE');go(1)
 let Y=0,P=0
 for(let step=0;step<2600;step++){
 if(step%85===0)await show()
 const s=g.state
 if(s==='result')break
 if(s==='wheel'){const id=g.pieces.find(i=>BEST[g.activeRescue].includes(i));result.push([g.activeRescue,id,Math.floor(g.timer)]);go(1,'Digit'+id);continue}
 if(s==='crown'){mouse((g.ring-g.force)/.008,(g.ringY-g.forceY)/.008);go(4,'KeyW');continue}
 if(s!=='rescue'&&s!=='finale'){go(12);continue}
 const [x,h,z]=POINTS[g.activeRescue],dx=x-g.position.x,dz=z-g.position.z,flat=Math.hypot(dx,dz),dy=h+3-g.position.y,d=Math.hypot(flat,dy)
 if(g.distance<=5&&g.speed<11&&d<5.4){go(1,'KeyE');continue}
 const high=Math.max(78,h+12),climb=g.position.y<high-6&&flat>70
 const yaw=Math.atan2(-dx,-dz),delta=Math.atan2(Math.sin(yaw-Y),Math.cos(yaw-Y)),pitch=Math.atan2(flat>70?Math.max(dy,high-g.position.y):dy,Math.max(.5,flat))
 if(flat>2.5){const x=Math.round(-delta/.003),y=Math.round(-(pitch-P)/.003);mouse(x,y);Y-=x*.003;P=Math.max(-1.48,Math.min(1.48,P-y*.003))}
 const stop=g.speed*g.speed/90+g.speed*.14+2,a=[]
 if(flat>2.5&&d>stop)a.push('KeyW')
 if(d>stop+50&&g.energy>5)a.push('ShiftLeft')
 if(climb&&g.position.y<high-15)a.push('Space')
 if(flat<=5&&g.speed<11&&Math.abs(dy)>2)a.push(dy>0?'Space':'KeyC')
 go(5,...a)
 }
 hold();return [result,g.won,g.saved,g.state]
 },{POINTS,BEST})
 console.log(log,errors)
 await page.goto(new URL('/?scene=rescue&seed=123',page.url()).href)
 await page.waitForFunction(()=>window.__game?.frames>6)
 await k.down('Space');await page.waitForTimeout(1200);await k.up('Space')
 await page.mouse.click(900,500);await page.mouse.move(1947,710);await k.down('s')
 const info=await page.evaluate(()=>new Promise(resolve=>{
 const start=performance.now();let n=0,c=0,t=0
 function frame(now){n++;c=Math.max(c,__game.drawCalls);t=Math.max(t,__game.triangles)
 if(now-start>5000)resolve([Math.round(n*1000/(now-start)),c,t,__game.detail]);else requestAnimationFrame(frame)}
 requestAnimationFrame(frame)}))
 console.log('1080p flight',info);await shot('city')
 if(!log[1]||log[2]!==5||errors.length)process.exitCode=1
}finally{await b.close()}