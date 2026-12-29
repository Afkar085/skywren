import * as T from 'three'
import {loadOnHarness} from './rules'
import {C,F,L,R,D,AUX} from './config'
import {drawFight,fight,left,nearest,startWave,stepFight,stomp,clearFoes,startBoss} from './foes'
import {makeDetail} from './detail'
import {scene,hero,solids,movers,walls,followSun,setShadows,loadSky,loadCity,updateCity,V} from './world'
import {unlock,silence} from './sound'
import {feedback} from './effects'
import {loadSuit,suit} from './suit'
import {trafficOnWater} from './river'
import {streets} from './streets'
import {animateTraffic} from './life'
import './shop'
import {runCabins} from './crossings'
import {move} from './collision'
import {setup,round} from './round'
import {markerState} from './marker'
import {createView} from './view'
import {pad} from './gamepad'
import {isTouch,setupTouch,touch} from './touch'
addEventListener('pointerdown',unlock,{capture:true})
document.addEventListener('visibilitychange',()=>{if(document.hidden)silence()})
let stun=0,shake=0
const renderer=new T.WebGLRenderer({antialias:true,powerPreference:"high-performance"}),camera=new T.PerspectiveCamera(C.fov,1,L.nearClose,L.far)
document.body.append(renderer.domElement)
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.toneMapping=T.AgXToneMapping;renderer.toneMappingExposure=L.exposure
const asked=new URLSearchParams(location.search).get('q') // ?q=0 to 5 starts at that detail step
const detail=makeDetail(asked!==null?+asked:0)
function resize(){const ratio=Math.min(devicePixelRatio,C.sharp)*detail.sharp
 if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio)
 if(renderer.domElement.width!==Math.floor(innerWidth*ratio)||renderer.domElement.height!==Math.floor(innerHeight*ratio))renderer.setSize(innerWidth,innerHeight)
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}
resize();addEventListener('resize',resize)
const workshop=new URLSearchParams(location.search).get('scene')==='workshop'
const p=new V(...C.points[0]),v=new V(),prev=p.clone(),dir=new V(0,0,-1),keys=new Set<string>()
const g={...round,get harness(){return suit.harness()},get burners(){return suit.burning()},position:p,speed:0,energy:C.energy,fps:0,worst:0,drawCalls:0,triangles:0,geometries:0,programs:0,rolls:0,roll:0,mouseFree:false,yaw:0,pitch:0,frames:0,detail:detail.level,empty:false,suited:!workshop,grounded:workshop,walking:workshop,landings:0,heavy:false,zoom:1,get foes(){return left()},get shots(){return fight.hits},get boss(){return fight.bossOn},get hurts(){return fight.hurts},get nearest(){return nearest(p)?.at??null}}
Object.assign(window,{__game:g,__marker:markerState,__view:()=>[...camera.position,...hero.position]})
let jumpPressed=false,spaceTime=0,cut=true
let yaw=0,pitch=0,time=0,rideTime=0,cool=0,thrust=0,bank=0
const stop=()=>{v.setScalar(0);jumpPressed=false;stun=shake=cool=thrust=bank=spaceTime=g.speed=g.roll=0}
const faceNorth=()=>{dir.set(0,0,-1);yaw=pitch=0}
const game=setup(g,camera,{
 stop,faceNorth,
 reset(){stop();faceNorth();keys.clear();g.empty=false;cut=true},
 launch(){g.speed=R.launch;dir.set(0,1,0);v.set(0,g.speed,0)}
})
const view=createView(camera,hero,walls),at=p.clone()
let steering=true,rollSide=1
/** 1 for a held key, 0 to 1 for a gamepad stick. */
const held=(k:string)=>steering?Math.max(+keys.has(k),pad.value(k),touch.value(k)):0
export const canvas=renderer.domElement
const locked=()=>document.pointerLockElement===canvas
const lock=()=>{if(!locked()&&!isTouch)(canvas.requestPointerLock() as Promise<void>|undefined)?.catch(()=>{})}
function act(key:string){
 const before=game.playing()
 game.action(key)
 if(!before&&game.playing())lock()
}
addEventListener('keydown',e=>{
 const onButton=document.activeElement instanceof HTMLButtonElement
 if(!e.repeat&&!(onButton&&(e.code==='Enter'||e.code==='Space')))act(e.code)
 if(!game.playing())return
 if(['Space','ArrowUp','ArrowDown','Tab'].includes(e.code))e.preventDefault()
 keys.add(e.code)
 if(!e.repeat)moveKey(e.code)
})
function moveKey(key:string){
 if(key==='Space')jumpPressed=true
 if(key==='KeyQ'&&!cool&&!g.walking){
 const side=held('KeyD')-held('KeyA');if(side)rollSide=Math.sign(side)
 g.rolls++;g.roll=C.roll;cool=C.cool
 }
}
function padPress(key:string,button:number){
 if(game.playing()){act(key);if(game.playing())moveKey(key);return}
 // In a menu: d-pad moves between the buttons, A presses one.
 const list=[...document.querySelectorAll<HTMLButtonElement>('#menu button')],now=list.indexOf(document.activeElement as HTMLButtonElement)
 if(button===14||button===15)list[(Math.max(0,now)+(button===15?1:list.length-1))%list.length]?.focus()
 else if(button===0)(list[now]??list[0])?.click()
 else if(key==='Escape')act(key)
}
setupTouch(key=>{act(key);if(game.playing())moveKey(key)},(dx,dy)=>{if(game.playing()&&!game.mouse(dx,dy,false))look(dx,dy)})
addEventListener('gamepaddisconnected',()=>game.action('Pause'))
// Zoom with the wheel. Hold V or the right button to look around her without turning her.
let freeYaw=0,freePitch=0
const free=()=>keys.has('KeyV')
addEventListener('wheel',e=>{if(game.playing())g.zoom=T.MathUtils.clamp(g.zoom*Math.exp(e.deltaY*C.zoomStep),C.zoomNear,C.zoomFar)},{passive:true})
addEventListener('contextmenu',e=>{if(game.playing())e.preventDefault()})
addEventListener('mouseup',e=>keys.delete(e.button===2?'KeyV':'KeyG'))
addEventListener('keyup',e=>keys.delete(e.code))
addEventListener('blur',()=>keys.clear())
// Losing the mouse or the tab pauses the round. Only a mouse that was held during play counts as lost: when a menu
// let go of it and the player is already back in the round (a quick Esc then R), take it again instead.
let mouseHeld=false
document.addEventListener('pointerlockchange',()=>{
 if(locked()){mouseHeld=game.playing();return}
 const lost=mouseHeld;mouseHeld=false
 if(game.playing()){if(lost)game.action('Pause');else lock()}
})
document.addEventListener('visibilitychange',()=>{if(document.hidden){keys.clear();game.action('Pause')}})
canvas.addEventListener('mousedown',e=>{if(!game.playing())return;if(!locked()){lock();return}if(e.button===2)keys.add('KeyV');else if(!e.button){keys.add('KeyG');game.action('Confirm')}})
document.querySelector('#ui')!.addEventListener('click',()=>{if(game.playing())lock()})
addEventListener('mousemove',e=>{
 if(!game.playing()||game.mouse(e.movementX,e.movementY,locked()))return
 if(locked()||e.buttons)look(e.movementX,e.movementY)
})
function look(dx:number,dy:number){
 if(free()){freeYaw-=dx*C.look*1.4;freePitch=T.MathUtils.clamp(freePitch-dy*C.look,-1.2,1.2);return}
 yaw-=dx*C.look;pitch=T.MathUtils.clamp(pitch-dy*C.look,-C.pitch,C.pitch)}
// A missing boot makes her lean to that side.
const lean=()=>g.suited&&!g.grounded?C.lean*(+!g.pieces.includes(6)-+!g.pieces.includes(5)):0
const forward=()=>new V(0,0,-1).applyEuler(new T.Euler(pitch,yaw,0,'YXZ'))
function tick(dt:number){
 shake=Math.max(0,shake-dt);time+=dt;prev.copy(p)
 cool=Math.max(0,cool-dt);g.roll=Math.max(0,g.roll-dt)
 steering=true
 const now=game.update(dt,{hold:!!held('KeyW'),x:held('ArrowRight')-held('ArrowLeft'),y:held('ArrowDown')-held('ArrowUp')})
 if(!now.move)return
 dt=now.move;steering=now.input
 combat(dt)
 if(!g.suited&&!g.walking){g.walking=true;g.grounded=false} // she took the suit off in the air
 const loss=game.loss()
 runCabins(rideTime+=dt)
 if(g.walking){
 // Tap Space to jump. In the suit, keep holding it and the jump turns into take off.
 spaceTime=held('Space')?spaceTime+dt:0
 if(jumpPressed&&g.grounded){g.grounded=false;v.y=Math.sqrt(2*C.gravity*C.jump)}
 jumpPressed=false
 if(game.caught(dt)){
 // The suit reached her while she fell: the jets catch her.
 g.walking=false;g.speed=v.length();if(g.speed)dir.copy(v).normalize();thrust=0;shake=.2
 }else if(g.suited&&spaceTime>=C.hold){
 g.grounded=g.walking=false;dir.set(0,1,0);g.speed=Math.max(0,v.y);v.set(0,g.speed,0);spaceTime=0
 }else{
 const run=held('ShiftLeft');turnKeys()
 const walk=new V(across(),0,-along()).clampLength(0,1).applyAxisAngle(new V(0,1,0),yaw)
 if(walk.lengthSq())dir.copy(walk).normalize()
 walk.multiplyScalar(g.suited?(run?C.suitRun:C.suitWalk):(run?C.run:C.walk))
 v.set(walk.x,v.y-C.gravity*dt,walk.z)
 const wasDown=g.grounded,{floor,ride}=move(p,v,dt,g.grounded?C.ledge:0)
 if(wasDown&&v.y<=0&&p.y>floor&&p.y-floor<=C.ledge)p.y=floor // follow ramps and steps down
 if(ride)p.z+=ride.vz
 p.x=T.MathUtils.clamp(p.x,0,C.size);p.z=T.MathUtils.clamp(p.z,0,C.size)
 g.grounded=p.y<=floor&&v.y<=0
 if(g.grounded)v.y=0
 g.speed=v.length()
 return
 }
 }
 turnKeys()
 const f=forward(),right=new V(Math.cos(yaw),0,-Math.sin(yaw))
 const input=f.clone().multiplyScalar(along()).addScaledVector(right,across())
 input.y+=held('Space')-held('KeyC')
 if(held('Space')||held('KeyC')){
 dir.lerp(input.clone().normalize(),1-Math.exp(-C.follow*dt)).normalize()
 if(!along()&&!across())dir.copy(input).normalize()
 }
 if(input.dot(dir)<-.99999&&Math.abs(dir.y)<.99)dir.applyAxisAngle(new V(0,1,0),.001)
 const moving=input.lengthSq()>0
 if(g.energy>=C.energy)g.empty=false
 const boost=moving&&held('ShiftLeft')&&!g.empty
 g.energy=T.MathUtils.clamp(g.energy+dt*(boost?-C.drain:C.fill),0,C.energy)
 if(!g.energy)g.empty=true
 thrust=T.MathUtils.clamp(thrust+(moving?1:-1)*dt/C.lag,0,1)
 const target=moving?(boost?C.boost:C.cruise)*loss.speed*Math.min(1,input.length())*(1+wings()):0
 // The last few metres per second fade out, so she settles into the hover.
 const brake=moving?C.brake:Math.min(C.brake,C.settle+g.speed*C.settleRate)
 const speed=g.speed+T.MathUtils.clamp(target-g.speed,-brake*dt,C.acc*(1-AUX.accLoss*loadOnHarness(g.pieces))*thrust*dt)
 if(!g.speed&&moving)dir.copy(input).normalize()
 const aim=moving?input.normalize():f
 stun=Math.max(0,stun-dt)
 const turn=loss.turn*(stun?.25:1)*T.MathUtils.degToRad(T.MathUtils.lerp(C.turn,C.minTurn,g.speed/C.boost))*dt
 const axis=new V().crossVectors(dir,aim)
 bank=T.MathUtils.damp(bank,axis.y,6,dt)
 if(axis.lengthSq()<1e-9)axis.set(0,1,0)
 dir.applyAxisAngle(axis.normalize(),Math.min(turn,dir.angleTo(aim))).normalize()
 if(dir.dot(v)<0&&Math.abs(dir.y)>.99)v.copy(dir).multiplyScalar(speed)
 if(!moving)v.setLength(speed)
 else v.lerp(dir.clone().multiplyScalar(speed),1-Math.exp(-C.follow*dt)).setLength(speed)
 for(const a of ['x','z'] as const){
 const side=p[a]<C.edge?1:p[a]>C.size-C.edge?-1:0
 if(side&&side*v[a]<0){
 const depth=C.edge-Math.min(p[a],C.size-p[a])
 v[a]=side*Math.max(side*v[a],-C.boost*(1-depth/C.edge)+depth)
 if(side*v[a]>0)dir[a]=side*Math.abs(dir[a])
 }
 }
 const contact=move(p,v,dt)
 if(p.y<=contact.floor&&v.y<0){
 shake=.25;g.heavy=speed>=C.soft;if(g.heavy&&(g.pieces.includes(5)||g.pieces.includes(6)))stomp(p);g.walking=g.grounded=true;g.landings++
 v.setScalar(0);dir.copy(f);thrust=0
 }
 if(contact.impact){stun=C.stun;dir.copy(v).normalize()}
 p.clamp(new V(),new V(C.size,C.ceiling,C.size))
 g.speed=v.length()
}
/** Arrow keys work like WASD. Left and right also turn the view, so the game can be played without a mouse. */
const along=()=>Math.max(held('KeyW'),held('ArrowUp'))-Math.max(held('KeyS'),held('ArrowDown'))
const across=()=>Math.max(held('KeyD'),held('ArrowRight'))-Math.max(held('KeyA'),held('ArrowLeft'))
const turnKeys=()=>{yaw+=(held('ArrowLeft')-held('ArrowRight'))*C.look*10}
/** In a dive the back wings catch the air: faster without boost. */
const wings=()=>g.pieces.includes(4)?C.dive*T.MathUtils.clamp((-dir.y-.25)/.6,0,1):0
let hurtTime=0
function combat(dt:number){
 hurtTime=Math.max(0,hurtTime-dt)
 const hit=stepFight(dt,g,v,camera.position,forward(),!!held('KeyG'),game.fighting())
 g.struck=hurtTime>0
 if(!hit.hurt)return
 hurtTime=F.stagger;g.struck=true;shake=.2;g.energy=Math.max(0,g.energy-F.drain)
 if(!g.walking){v.add(hit.push).clampLength(0,C.boost);g.speed=v.length();stun=Math.max(stun,F.stagger)}
}
const manual=new URLSearchParams(location.search).has('manual')
// ?manual stops the clock for tests: advance(n) runs n steps, place() puts her somewhere at a given speed.
if(manual)Object.assign(window,{
 advance:(n:number)=>{for(let i=0;i<n;i++)tick(C.step);if(n!==1)game.draw()},
 place:(at:{x:number,y:number,z:number,yaw?:number,speed?:number,pitch?:number})=>{
 stop();p.set(at.x,at.y,at.z);yaw=at.yaw??0;pitch=at.pitch??0;g.walking=g.grounded=false
 dir.copy(forward());g.speed=at.speed??0;v.copy(dir).multiplyScalar(g.speed);thrust=1
 },
 movers,clearFoes,startWave,startBoss,fight,solids,suit,scene,renderer,attached:()=>game.attached(),
 // Time for the graphics card to finish one frame of the current view, in ms. The fastest of n, because other programs share the card.
 bench:(n=30)=>{const gl=renderer.getContext(),px=new Uint8Array(4),end=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);let best=1e9;renderer.render(scene,camera);end();for(let i=0;i<n;i++){const t=performance.now();renderer.render(scene,camera);end();best=Math.min(best,performance.now()-t)}return best}
})
// Tests may put the camera at window.__shot, an offset from the middle of her body.
const testEye=window as unknown as {__shot?:number[],__eye?:number[]}
let last=performance.now(),acc=0
// Shaders used to compile inside the first frame and froze the screen for about 240 ms.
// Compile them in the background, then draw every object once, hidden ones too, before play starts.
function warmUp(){
 const changed:[T.Object3D,boolean,boolean][]=[]
 scene.traverse(o=>{changed.push([o,o.visible,o.frustumCulled]);o.visible=true;o.frustumCulled=false})
 renderer.render(scene,camera)
 for(const [o,visible,culled] of changed){o.visible=visible;o.frustumCulled=culled}
}
async function start(){
 document.body.classList.add('warm')
 await loadSky();await Promise.all([loadSuit(),loadCity(renderer)])
 await renderer.compileAsync(scene,camera).catch(()=>{})
 warmUp()
 // Let the graphics card finish these frames before the clock starts.
 for(let i=0;i<3;i++)await new Promise(requestAnimationFrame)
 document.body.classList.remove('warm')
 document.getElementById('loading')?.remove()
 last=performance.now()
 renderer.setAnimationLoop(frame)
}
function frame(now:number){
 const ms=now-last,skip=ms>R.away;last=now
 if(document.hidden)return
 pad.poll(padPress)
 if(pad.connected&&game.playing()){
 const dx=pad.lookX*C.padPixels*Math.min(ms/1000,.1),dy=pad.lookY*C.padPixels*Math.min(ms/1000,.1)
 if((dx||dy)&&!game.mouse(dx,dy,true))look(dx,dy)
 }
 if(!manual)acc+=T.MathUtils.clamp(ms/1000,0,.1)
 while(acc>=C.step){tick(C.step);acc-=C.step}
 const step=T.MathUtils.clamp(ms/1000,0,.1)
 if(cut){cut=false;view.snap()}
 at.lerpVectors(prev,p,manual?1:acc/C.step)
 const quake=g.heavy&&g.grounded&&g.shake?shake*Math.sin(time*60):0
 const pose={at,dir,speed:g.speed,thrust,bank,lean:lean(),roll:manual||!g.roll?g.roll:Math.min(C.roll,g.roll+C.step-acc),rollSide,walking:g.walking,grounded:g.grounded,yaw,pitch,shake:quake,time,zoom:game.playing()?g.zoom:1,freeYaw,freePitch}
 if(!free()){const k=Math.exp(-C.freeBack*step);freeYaw=Math.atan2(Math.sin(freeYaw),Math.cos(freeYaw))*k;freePitch*=k}
 view.update(pose,step)
 camera.userData.sharp=renderer.getPixelRatio();camera.userData.economy=detail.level>=D.economy;renderer.shadowMap.autoUpdate=detail.shadows
 suit.update(pose,game.suitScene(),camera,g.paused?0:g.state==='wheel'?step*R.slow:step)
 const shot=game.shot()
 if(shot)view.show(shot,at)
 feedback(g,at,dir,camera,step)
 if(manual&&testEye.__eye){const [x,y,z,X,Y,Z,f=60]=testEye.__eye;camera.up.set(0,1,0);camera.position.set(x,y,z);camera.lookAt(X,Y,Z);camera.fov=f}
 if(manual&&testEye.__shot){const [x,y,z]=testEye.__shot;camera.up.set(0,1,0);camera.position.set(at.x+x,at.y+1+y,at.z+z);camera.lookAt(at.x,at.y+1,at.z);camera.fov=42}
 // A close near plane is only needed when something is close. Far away it would cost depth and make surfaces flicker.
 camera.near=camera.position.distanceTo(hero.position)<4.4||g.walking||testEye.__eye?L.nearClose:L.near
 followSun(at);drawFight(g.paused?0:step,g.scan,camera.position)
 camera.updateProjectionMatrix()
 if(!game.playing()&&locked()){mouseHeld=false;document.exitPointerLock()}
 g.yaw=yaw;g.pitch=pitch
 // Chrome refuses to take the mouse back for about a second after Esc, so the player may need to click.
 g.mouseFree=game.playing()&&!locked()&&!isTouch&&!pad.connected
 touch.show(game.playing(),g.state==='train')
 animateTraffic(time,camera.position);trafficOnWater(time);updateCity(at,camera);streets(camera,at);game.draw();renderer.render(scene,camera)
 g.frames++;if(ms>0)g.fps=T.MathUtils.lerp(g.fps,1000/ms,.08)
 if(!manual&&!skip&&g.frames>D.settle&&detail.frame(ms)){resize();setShadows(detail.shadows);g.detail=detail.level}
 if(g.frames>20&&!skip)g.worst=Math.max(g.worst,ms)
 g.drawCalls=renderer.info.render.calls;g.triangles=renderer.info.render.triangles;g.geometries=renderer.info.memory.geometries;g.programs=renderer.info.programs?.length??0
}
start().catch(e=>{
 console.error(e)
 document.getElementById('loading')?.remove()
 const section=document.querySelector('#ui section')!
 section.innerHTML='<h1>SKYWREN could not load</h1><p>Check your connection and try again.</p><button class="main">Reload</button>'
 section.querySelector('button')!.onclick=()=>location.reload()
})
