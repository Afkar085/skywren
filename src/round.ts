import * as T from 'three'
import {C,F,R,S,TRAIN} from './config'
import {createHud,labels,names,wheelAngle} from './hud'
import {clearFoes,fight,left,scanFrom,startBoss,startWave,swarm} from './foes'
import {drawMarker,markerState} from './marker'
import {loadOnHarness,best,finaleTime,lockTime,losses,order,pushNeeded,rank,recallProgress,recallTime,rescueTime,secondsScore,type Mode} from './rules'
import {store} from './store'
import {isTouch} from './touch'
import {plateTime,type Plan,type Scene} from './suit'
import {V,mesh} from './world'

// One round: title > workshop > suitup > (train) > (rescue > wheel > locking > gap) x 5 > finale > recall > boss > fallen > crown > won or lost > result
export type State='title'|'workshop'|'suitup'|'rescue'|'wheel'|'locking'|'gap'|'finale'|'recall'|'boss'|'fallen'|'crown'|'won'|'lost'|'result'|'roam'|'flight'|'train'

const params=new URLSearchParams(location.search)
const GREY=0xffffff,GREEN=0x6bc990,ALERT=0xefa02b
import {shop} from './shop'
import {props,signals} from './sites'
const lost=new Set<number>()
/** What the machines are doing at each place. */
const danger=['','Machines are cutting the footbridge cable','Machines are drilling the clock tower','Machines are boring into the big wheel','Machines are eating the legs of the water tank','Machines are sawing at the cable car','Machines have seized the rail signals']
const lessons=isTouch?['Fly with the left stick · Drag on the right to steer','Hold Boost while flying','Tap Roll to dodge shots','Tap Scan to see machines through walls','Aim near a machine and hold Fire']:['Fly: hold W and look where you want to go','Boost: hold Shift while you fly','Roll: press Q. Nothing can hit you while you roll','Scan: press R to see every machine through walls','Fight: aim near a machine, then hold the left mouse button or G']
const platform=mesh(new T.CylinderGeometry(R.platform,R.platform,.24,40).translate(0,-.11,0),R.amber,...C.points[0])
platform.material.emissive.setHex(R.amber);platform.material.emissiveIntensity=R.amberGlow
// The workshop is not a damaged place, so its slab must not cover the suit platform.
props[0].visible=false
const crown=props[R.tower],roof=new V(...C.points[R.tower])
// During RECALL she stands at the edge of the roof, clear of the crown, with London behind her.
const ledge=roof.clone();ledge.z-=R.ledge
const target=new V(),start=new V(),eye=new V(),look=new V()
/** piece number > place it was left at, in the order the pieces were used */
const savedAt=new Map<number,number>()

const ON:Plan={from:'on',to:'on',n:1},RACK:Plan={from:'rack',to:'rack',n:1}

export const round={
 state:'title' as State,mode:'play' as Mode,pieces:R.ids.slice(),activeRescue:0,timer:0,
 score:0,kills:0,parts:[] as number[],struck:false,saved:0,perfect:0,timeScore:0,won:false,rank:'',best:0,newBest:false,
 order:[] as number[],index:0,paused:false,muted:store.get('skyMuted')==='1',shake:store.get('skyStill')!=='1',hard:false,
 scan:0,pick:0,force:0,forceY:0,ring:0,ringY:0,good:false,push:0,needed:0,distance:0
}
export type Player={rolls:number,yaw:number,pitch:number,position:T.Vector3,speed:number,suited:boolean,walking:boolean,grounded:boolean,energy:number,empty:boolean,mouseFree:boolean}
export type Motion={reset:()=>void,stop:()=>void,faceNorth:()=>void,launch:()=>void}
export type Push={hold:boolean,x:number,y:number}

export function setup(g:Player & typeof round,camera:T.PerspectiveCamera,motion:Motion){
 let wait=0,bonus=0,piece=0,total=1,elapsed=0,clock=0,toast='',pausedAt=-1e9,swapAt=-1e9,swing=0,pushing=false,training=false,lesson=0,rolled=0,seenKills=0,waveNo=0,rest=0,airSwap=false,ran=0
 // Free Roam: which parts are on (0 is the chest harness), when each one last moved, and whether the whole suit moved at once.
 const partOn=Array(7).fill(true) as boolean[],partAt=Array(7).fill(-1e9) as number[],partAll=Array(7).fill(true) as boolean[]
 // Seconds the last call from the terrace takes, and how far she was when each part moved.
 let callTime:number=S.returnTime
 const partFar=Array(7).fill(0) as number[],terrace=new V(...C.points[0]),callFor=(d:number)=>S.returnTime+Math.min(S.call.most,d*S.call.perMetre)
 const wear=(want:boolean[],all=false)=>{
 want.forEach((on,i)=>{if(partOn[i]!==on){partOn[i]=on;partAt[i]=clock;partAll[i]=all;partFar[i]=pos.distanceTo(terrace)}})
 swapAt=clock;callTime=callFor(pos.distanceTo(terrace));g.suited=partOn[0];g.pieces=R.ids.filter(i=>partOn[i])
 }
 const aim=new T.Vector2(),pos=g.position
 const set=(state:State)=>{g.state=state;elapsed=0}
 const place=(i:number)=>{g.activeRescue=i;target.fromArray(C.points[i]);target.y+=R.anchor;g.distance=target.distanceTo(pos)}
 const playing=()=>!g.paused&&g.state!=='title'&&g.state!=='result'
 const belowTerrace=()=>g.state==='workshop'&&g.grounded&&pos.y<terrace.y
 function startOnTerrace(suited:boolean){
 motion.reset()
 pos.copy(terrace)
 if(!suited)pos.z+=R.start
 g.walking=g.grounded=true;g.suited=suited
 ran=0
 }

 function reset(mode:Mode){
 startOnTerrace(mode==='roam');savedAt.clear();lost.clear();bonus=piece=wait=swing=lesson=waveNo=0;toast='';swapAt=-1e9;airSwap=false
 clearFoes();fight.grinder=false;seenKills=fight.kills;partOn.fill(true);partAt.fill(-1e9);rest=0
 training=mode==='train'||mode==='play'&&!store.get('skyTaught')&&!['seed','manual','scene'].some(k=>params.has(k))
 Object.assign(g,{mode,pieces:R.ids.slice(),activeRescue:0,timer:0,score:0,kills:0,struck:false,saved:0,perfect:0,timeScore:0,won:false,rank:'',newBest:false,
 index:0,paused:false,hard:mode==='hard',scan:0,pick:0,force:0,forceY:0,ring:0,ringY:0,good:false,push:0,needed:0,distance:0,energy:C.energy})
 const fixed=params.get('seed')
 if(mode!=='roam'){
 g.order=order(fixed===null?Math.random()*2**32:+fixed,fixed===null?store.get('skyOrder'):'')
 store.set('skyOrder',g.order.join())
 }
 props.forEach((m,i)=>{m.position.fromArray(C.points[i]);m.position.y+=.5;m.rotation.set(0,0,0);m.material.color.setHex(GREY)})
 crown.position.y=roof.y+R.crownHigh
 if(mode==='roam')nest()
 set(mode==='roam'?'roam':'workshop')
 }
 function next(){
 if(g.index===R.count){place(R.tower);g.timer=finaleTime(g.hard,bonus);swarm(true);set('finale');toast='The swarm is over the tower'}
 else{
 const site=g.order[g.index];place(site);g.timer=rescueTime(g.index,g.hard,bonus);set('rescue');toast=danger[site]
 startWave(C.points[site],F.waves[g.index]+(g.hard?F.hardExtra:0),F.bigs[g.index]+(g.hard?1:0))
 }
 bonus=0
 }
 /** Free Roam: machines keep coming to one place, a few more every time. */
 function nest(){waveNo++;startWave(F.nest,Math.min(F.most-2,F.first+F.more*(waveNo-1)),Math.floor(waveNo/2));target.fromArray(F.nest);rest=0}
 function teach(){
 const done=[g.speed>TRAIN.speed,g.speed>TRAIN.boost,g.rolls>rolled,g.scan>0,lesson===4&&elapsed>.5&&!left()][lesson]
 if(!done)return
 lesson++;rolled=g.rolls;elapsed=0
 if(lesson===4){startWave(TRAIN.at,F.practice);target.fromArray(TRAIN.at)}
 if(lesson>4)taught()
 }
 function taught(){store.set('skyTaught','1');training=false;clearFoes();next()}
 function fighting(){return !g.paused&&g.suited&&['rescue','locking','gap','finale','boss','roam','train','flight'].includes(g.state)}

 function addTime(){const points=secondsScore(g.timer);g.timeScore+=points;g.score+=points}
 function openWheel(){aim.set(0,0);g.pick=0;set('wheel')}
 function choose(id:number){
 if(!g.pieces.includes(id))return
 // The timer stops here, so a piece chosen in the last second still saves the place.
 piece=id;wait=total=lockTime(g.activeRescue,id)
 start.copy(pos);g.pieces=g.pieces.filter(i=>i!==id);set('locking')
 }
 function saved(){
 const site=g.activeRescue,good=best(site,piece)
 savedAt.set(piece,site);g.saved++;g.score+=R.save;addTime()
 toast=labels[piece]+' stays and holds the '+names[site].toLowerCase()+' · '+g.saved+' of '+R.count+' saved'
 if(good){g.perfect++;g.score+=R.bonus;bonus=R.extra;toast+=' · Best piece, +'+R.extra+' s'}
 if(piece>=4&&loadOnHarness(g.pieces)===1)toast+=' · Waist jets engaged'
 props[site].rotation.z=0;piece=0;after()
 }
 function missed(){
 clearFoes();lost.add(g.activeRescue)
 props[g.activeRescue].position.y=.5;props[g.activeRescue].rotation.z=0
 toast=names[g.activeRescue]+' lost · Everyone got out';after()
 }
 function after(){props[g.activeRescue].material.color.setHex(GREY);g.index++;wait=R.gap;set('gap')}
 function recall(){
 for(const site of savedAt.values())props[site].material.color.setHex(GREEN)
 clearFoes();swarm(true)
 motion.stop();motion.faceNorth();g.walking=g.grounded=true;start.copy(pos);toast='RECALL';crown.material.color.setHex(GREY);set('recall')
 }
 function finish(win:boolean){
 clearFoes();g.won=win;toast=win?'Crown locked':'London will rebuild'
 if(win){g.score+=R.crown;addTime();store.set('skyHard','1');crown.material.color.setHex(GREEN);crown.rotation.z=0}
 g.rank=rank(g.saved,g.perfect,win)
 const old=Number(store.get('skyBest')||0)
 g.newBest=g.score>old;g.best=Math.max(g.score,old);store.set('skyBest',String(g.best))
 set(win?'won':'lost')
 }
 function launch(skipped=true){swing=skipped?0:S.total-S.cuts[3]+S.blend;store.set('skyIntro','1');g.suited=true;g.walking=g.grounded=false;motion.launch();if(training){lesson=0;rolled=g.rolls;set('train')}else next()}

 function action(k:string){
 const s=g.state
 if(k==='KeyM'){g.muted=!g.muted;store.set('skyMuted',g.muted?'1':'');return}
 if(k==='shake'){g.shake=!g.shake;store.set('skyStill',g.shake?'':'1');return}
 if(k==='Pause'){if(playing()){g.paused=true;pausedAt=performance.now()};return}
 if(k==='Escape'){
 // The browser uses Esc to free the mouse, which already paused the game.
 if(s!=='title'&&s!=='result'&&performance.now()-pausedAt>R.pauseGuard)g.paused=!g.paused
 return
 }
 if(k==='title'){reset('play');set('title');return}
 if(k==='play'||k==='hard'||k==='roam'||k==='train'){reset(k);return}
 if(k==='restart'||g.paused&&k==='KeyR'||s==='result'&&k==='Enter'){reset(g.mode);return}
 if(s==='title'&&k==='Enter'){reset('play');return}
 if(g.paused)return
 if(s==='roam'){
 // F: the whole suit. 1 to 6: one part. B: only the chest, back and boots.
 const part=/^(Digit|Numpad)([1-6])$/.exec(k)
 if(k==='KeyF'||part||k==='KeyB'){
 const had=g.suited
 if(k==='KeyF'){const all=partOn.every(Boolean);wear(partOn.map(()=>!all),true)}
 else if(k==='KeyB')wear([true,false,false,false,true,true,true],!had)
 else{const want=partOn.slice();want[+part![2]]=!want[+part![2]];want[0]=true;wear(want)}
 if(!had&&g.suited&&!g.grounded)airSwap=true
 return
 }}
 if(k==='KeyR'&&g.suited&&g.pieces.includes(1)&&['rescue','finale','boss','roam','train','gap'].includes(s)){g.scan=R.scan;scanFrom(pos);return}
 if(k==='Enter'&&s==='train'){taught();return}
 if(s==='wheel'){
 if(/^(Digit|Numpad)[1-6]$/.test(k))choose(Number(k.slice(-1)))
 else if(k==='KeyE'||k==='Confirm'){if(g.pick)choose(g.pick);else if(k==='KeyE')set('rescue')}
 return
 }
 if(s==='suitup'&&(k==='KeyE'||k==='Space')){launch();return}
 if(s==='won'&&(k==='KeyE'||k==='Enter')||s==='lost'&&(k==='KeyE'||k==='Enter')){toast='';set('result');return}
 if(k!=='KeyE')return
 if(belowTerrace()){startOnTerrace(false);return}
 if(s==='workshop'&&onPlatform()){wait=total=store.get('skyIntro')?R.quick:R.intro;motion.stop();motion.faceNorth();start.copy(pos);set('suitup')}
 if(inReach()){if(s==='rescue'){if(!left())openWheel()}else if(s==='finale')recall()}
 }
 const onPlatform=()=>pos.distanceTo(platform.position)<=R.platform
 const inReach=()=>target.distanceTo(pos)<=R.range&&g.speed<C.soft

 /** Mouse movement. Returns false when it should turn the camera instead. */
 function mouse(dx:number,dy:number,locked:boolean){
 if(g.state==='crown'){pushForce(dx*R.mouse,dy*R.mouse);return true}
 if(g.state==='wheel'){
 if(locked){aim.x+=dx*R.wheelMouse;aim.y+=dy*R.wheelMouse;aim.clampLength(0,1);aimWheel(aim.x,aim.y)}
 return true
 }
 return ['won','lost','recall','suitup'].includes(g.state)
 }
 function aimWheel(x:number,y:number){
 if(Math.hypot(x,y)<R.wheelPick)return
 const a=Math.atan2(y,x),away=(id:number)=>Math.abs(Math.atan2(Math.sin(a-wheelAngle[id]),Math.cos(a-wheelAngle[id])))
 const id=R.ids.reduce((p,q)=>away(q)<away(p)?q:p)
 g.pick=g.pieces.includes(id)?id:0
 }
 function pushForce(dx:number,dy:number){
 const x=g.force+dx,y=g.forceY+dy,length=Math.max(1,Math.hypot(x,y))
 g.force=x/length;g.forceY=y/length
 }

 /** Advances the round. `move` is how much time the player moves for, `input` says if the keys steer her. */
 function update(dt:number,push:Push):{move:number,input:boolean}{
 if(g.paused||g.state==='title'||g.state==='result')return {move:0,input:false}
 const s=g.state,slow=s==='wheel'?R.slow:1
 dt*=slow
 clock+=dt;elapsed+=dt;pushing=push.hold;if(s!=='suitup')swing=Math.max(0,swing-dt);g.scan=Math.max(0,g.scan-dt);g.distance=target.distanceTo(pos)
 const still={move:0,input:false},free={move:dt,input:true}
 if(fight.kills!==seenKills){const n=fight.kills-seenKills;seenKills=fight.kills;if(s!=='roam'&&s!=='train'){g.kills+=n;g.score+=n*F.score}}
 if((s==='rescue'||s==='finale'||s==='boss')&&elapsed>4.5)toast=''
 if(s==='workshop'&&!g.suited&&g.speed>C.walk)ran+=dt
 if(s==='train'){teach();return free}
 if(s==='roam'){
 if(!left()){if(!rest){rest=F.rest;toast='Nest cleared · Next wave soon'}else if((rest-=dt)<=0){nest();toast=''}}
 if(g.grounded)airSwap=false
 return free
 }
 if(s==='fallen'){
 if(elapsed>=F.fall){clearFoes();motion.stop();motion.faceNorth();g.walking=g.grounded=true;g.needed=pushNeeded(g.saved);pos.copy(roof);toast='';set('crown')}
 return free
 }
 if(s==='suitup'){
 wait-=dt;const n=Math.min(1,elapsed/R.settle);pos.lerpVectors(start,platform.position,n*n*(3-2*n))
 if(wait<=0)launch(false)
 return still
 }
 if(s==='gap'){wait-=dt;if(wait<=0)next();return free}
 if(s==='locking'){
 wait-=dt;props[g.activeRescue].rotation.z=R.tilt*Math.max(0,wait/total)
 if(wait<=0)saved()
 return free
 }
 if(s==='won'){if(elapsed>=R.lockShot+g.saved*R.placeShot){toast='';set('result')};return still}
 if(s==='lost'){
 crown.position.set(roof.x,Math.max(.5,roof.y+R.crownLow-.5*R.fallGravity*elapsed**2),roof.z-R.fallOut*Math.min(1,elapsed*2/R.fall))
 crown.rotation.x=-elapsed
 if(elapsed>=R.fall){toast='';set('result')}
 return still
 }
 if(!['rescue','wheel','finale','recall','boss','crown'].includes(s))return free
 g.timer=Math.max(0,g.timer-dt)
 if(s==='boss'&&fight.bossDown){g.score+=F.bossScore;toast='The Grinder is finished';set('fallen');return free}
 if(!g.timer){if(g.index===R.count)finish(false);else missed();return still}
 const wobble=R.tilt+R.shake*Math.sin(clock*R.shakeSpeed)
 if(s==='recall'){
 const n=Math.min(1,elapsed/R.lockShot)
 pos.lerpVectors(start,ledge,n*n*(3-2*n))
 crown.position.y=roof.y+T.MathUtils.lerp(R.crownHigh,R.crownLow,n);crown.rotation.z=wobble
 g.pieces=R.ids.filter(id=>!savedAt.has(id)||recallProgress(elapsed,slot(id))>=1)
 if(elapsed>=Math.max(R.lockShot,recallTime(savedAt.size))){g.pieces=R.ids.slice();g.timer+=F.bossTime;startBoss(C.points[R.tower]);place(R.tower);g.walking=g.grounded=false;motion.launch();toast='The Grinder is here · Shoot its glowing rings';set('boss')}
 return still
 }
 if(s==='crown'){
 pushForce(push.x*R.forceKeys*dt,push.y*R.forceKeys*dt)
 g.ring=Math.sin(elapsed*R.frequency)*R.amplitude;g.ringY=Math.sin(elapsed*R.frequencyY)*R.amplitudeY
 g.good=push.hold&&Math.hypot(g.force-g.ring,g.forceY-g.ringY)<=R.tolerance
 if(g.good)g.push=Math.min(g.needed,g.push+dt)
 const done=g.push/g.needed
 crown.position.y=roof.y+T.MathUtils.lerp(R.crownLow,R.crownHigh,done);crown.rotation.z=wobble*(1-done)
 if(g.push>=g.needed)finish(true)
 return still
 }
 ;(s==='boss'?crown:props[g.activeRescue]).rotation.z=wobble
 return {move:dt,input:s!=='wheel'}
 }
 const slot=(id:number)=>[...savedAt.keys()].indexOf(id)

 /** Camera on a circle around her. 0 degrees is in front of her, 180 behind. */
 function around(angle:number,away:number,height:number,at:number){
 const a=T.MathUtils.degToRad(angle)
 eye.set(pos.x+Math.sin(a)*away,pos.y+height,pos.z-Math.cos(a)*away);look.set(pos.x,pos.y+at,pos.z)
 }
 /** Suit up: four shots, or one in the short version. Then the camera swings behind her while control returns. */
 function suitShot(s:State){
 const T0=s==='suitup'?(1-wait/total)*S.total:S.total,turn=S.total-S.cuts[3]+S.blend,shots=total===R.intro?S.shots:S.quickShots
 let from=0,i=0
 while(i<shots.length-1&&T0>=S.cuts[i]){from=S.cuts[i];i++}
 const [a,b]=shots[i],end=i===shots.length-1?S.cuts[3]:S.cuts[i],n=Math.min(1,(T0-from)/(end-from)),mix=(k:number)=>T.MathUtils.lerp(a[k],b[k],n*n*(3-2*n))
 around(mix(0),mix(1),mix(2),mix(3))
 const back=s==='suitup'?Math.max(0,T0-S.cuts[3])/turn:1-swing/turn
 return {eye,look,back:back*back*(3-2*back)}
 }
 /** Scripted camera. Null means the normal follow camera. `back` blends from the shot (0) to the follow camera (1). */
 function shot(){
 const s=g.state
 if(s==='title'){
 around(S.title.angle+S.title.drift*Math.sin(clock*S.title.rate),S.title.away,S.title.height,S.title.look)
 const side=Math.min(S.title.side,camera.aspect*.78)/Math.hypot(eye.x-look.x,eye.z-look.z);[eye.x,look.x,eye.z,look.z]=[eye.x,look.x+(look.z-eye.z)*side,eye.z,look.z-(look.x-eye.x)*side]
 return {eye,look,back:0}
 }
 if(s==='suitup'||swing>0)return suitShot(s)
 if(s==='recall'){eye.set(ledge.x+3.2,pos.y+1.16,ledge.z-1.68);look.set(ledge.x,pos.y+1.16,ledge.z)}
 else if(s==='crown'){eye.set(roof.x+3,roof.y+1.2,roof.z+5.8);look.set(roof.x,roof.y+2.4,roof.z)}
 else if(s==='lost'){eye.set(roof.x+50,roof.y-40,roof.z-80);look.copy(crown.position)}
 else if(s==='won'){
 const i=Math.floor((elapsed-R.lockShot)/R.placeShot),site=[...savedAt.values()][i]
 if(elapsed<R.lockShot||!site){eye.set(roof.x+9,roof.y+5,roof.z+12);look.set(roof.x,roof.y+3,roof.z)}
 else{const [x,y,z]=C.points[site];eye.set(x+16,y+9,z+18);look.set(x,y,z)}
 }else return null
 return {eye,look,back:0}
 }

 /** Where every plate of a piece belongs right now. Suit up, leaving a piece, RECALL and the F key all go through here. */
 function plan(id:number,plate:{group:number,index:number,order:number}):Plan{
 const s=g.state,site=savedAt.get(id),late=(n:number)=>n*(1+3*S.leaveStagger)-plate.order*S.leaveStagger
 if(s==='title')return ON
 if(s==='workshop')return RACK
 if(s==='roam'){
 const on=partOn[id],time=clock-partAt[id],{start,flight}=plateTime(plate.group,plate.index)
 if(on||!partAll[id])return {from:on?'away':'on',to:on?'on':'away',n:(time/(on?callFor(partFar[id]):S.returnTime+partFar[id]*S.call.home)-S.volley*(plate.group+plate.index*.12)/5.3)/(1-S.volley)}
 return {from:'on',to:'away',n:(time/S.swap*S.total-start)/(flight+partFar[id]*S.call.home*S.total/S.swap)}
 }
 if(s==='suitup'){
 const {start,flight}=plateTime(plate.group,plate.index),t=(1-wait/total)*S.total
 return {from:'rack',to:'on',n:(t-start)/flight}
 }
 if(!id)return ON
 if(s==='locking'&&piece===id)return {from:'on',to:'site',n:late(1-wait/total),site:C.points[g.activeRescue]}
 if(!site||['boss','fallen','crown','won','lost','result'].includes(s))return ON
 return {from:'site',to:s==='recall'?'on':'site',n:s==='recall'?late(recallProgress(elapsed,slot(id))):1,site:C.points[site]}
 }
 const suitScene=():Scene=>{
 const s=g.state
 return {plan,aim:fight.aimed>.01?{at:fight.goal,amount:fight.aimed,left:g.pieces.includes(2),right:g.pieces.includes(3)}:null,stand:s==='suitup'||s==='recall',lift:s==='crown',racks:s!=='title',suited:g.suited||s==='title'||s==='suitup',hold:pushing,
 flare:s==='suitup'?T.MathUtils.smoothstep((1-wait/total)*S.total,S.flare[0],S.flare[1])*(1-T.MathUtils.smoothstep((1-wait/total)*S.total,S.flare[2],S.flare[3])):s==='recall'?.6:0}
 }

 const button=(key:string,title:string,main=false)=>`<button data-key="${key}"${main?' class="main"':''}>${title}</button>`
 const row=(name:string,value:string|number)=>`<tr><td>${name}</td><td>${value}</td></tr>`
 const hardButton=()=>store.get('skyHard')?button('hard','Hard Mode'):''
 const keyList=()=>`<div class="menu keys"><kbd>WASD</kbd>Move, or arrow keys<kbd>Mouse</kbd>Look and steer
 <kbd>Shift</kbd>Run or boost<kbd>Space</kbd>Jump. Hold to take off<kbd>Left click</kbd>Fire, or G<kbd>C</kbd>Down<kbd>Q</kbd>Roll, dodges shots<kbd>E</kbd>Use, save a place
 <kbd>R</kbd>Scan for machines<kbd>Wheel</kbd>Zoom in or out<kbd>Hold V</kbd>Look around Zara<kbd>M</kbd>Mute sound<kbd>F</kbd>Whole suit, Free Roam<kbd>1–6, B</kbd>Single parts, Free Roam</div>`
 function menu(){
 if(g.paused)return `<section><h2>Paused</h2>${button('Escape','Resume',true)}${button('restart','Restart (R)')}${button('title','Title')}${button('shake','Camera shake: '+(g.shake?'on':'off'))}${keyList()}<p>Esc resume · M mute</p></section>`
 if(g.state==='title')return `<section><h1>SKYWREN</h1><p>A digging machine under London has gone wild. It builds more of itself, and they are tearing the city apart.</p><p>Save five places. Each one costs a piece of your suit.</p><p>Then call every piece home, destroy the Grinder and hold up the tower.</p>${isTouch?'<p><b class="rank">Best played on a computer</b></p>':''}
 ${button('play','Play',true)}${button('roam','Free Roam')}${button('train','Training')}${hardButton()}
 ${keyList()}</section>`
 if(g.state!=='result')return ''
 const places=[...savedAt.values()].map(i=>names[i]).join(' · ')||'No places this time. Everyone got out.'
 return `<section><h2>${g.won?'The crown holds':'London will rebuild'}</h2><p>${places}</p>
 <p>For Skywren, save all five with their best pieces and hold the crown.</p><table>${row(`Places saved, ${g.saved} of ${R.count}`,g.saved*R.save)}${row(`Best piece, ${g.perfect}`,g.perfect*R.bonus)}${row(`Machines destroyed, ${g.kills}`,g.kills*F.score)}${row('Grinder destroyed',fight.grinder?F.bossScore:0)}${row('Time left',g.timeScore)}${row('Crown held',g.won?R.crown:0)}${row('Score',g.score)}</table>
 <p><b class="rank">${g.rank}</b>${g.hard?' · Hard Mode':''} · ${g.newBest?'New best score':'Best '+g.best}</p>
 ${button('restart','Play Again (Enter)',true)}${g.hard?button('play','Normal'):hardButton()}${button('roam','Free Roam')}${button('title','Title')}</section>`
 }
 function promptText(){
 const s=g.state
 if(g.paused)return ''
 if(belowTerrace())return isTouch?'Tap Use to return to the terrace':'E · Return to the terrace'
 if(!g.grounded&&['rescue','finale','boss','roam','train'].includes(s)&&Math.min(pos.x,pos.z,C.size-pos.x,C.size-pos.z)<C.edge+4)return 'Edge of the safe zone · Streets beyond are empty · Turn back'
 if(isTouch&&s==='workshop')return onPlatform()?'Tap Use to suit up':'Push the stick up to reach the amber circle'
 if(isTouch&&s==='suitup')return 'Tap Use to skip'
 if(isTouch&&s==='train')return lesson===4?left()+' left':''
 if(s==='workshop')return onPlatform()?'E · Suit up':g.speed?ran<.4?'Hold Shift + W · Run':'Stop on the amber circle, then press E':'W or arrow up · Walk to the amber circle'
 if(s==='suitup')return 'E · Skip'
 if(s==='train')return (lesson===4?left()+' left · ':'')+'Enter · Skip training'
 if(s==='roam'){
 if(isTouch&&g.suited)return g.grounded?'Hold Up to take off':''
 if(!g.grounded)return g.suited?'':clock-swapAt>.8?'F · Call your suit from the terrace!':''
 return !g.suited?'F · Call the suit from your terrace · B · Only jets and wings · Shift + W · Run':'Hold Space to take off · F suit off · 1–6 one part'
 }
 if(s==='rescue'||s==='finale'){
 const d=target.distanceTo(pos),brake=isTouch?'Release the stick to brake':'Release movement keys to brake'
 if(d<=R.range&&(s==='finale'||!left())){
 if(g.speed>=C.soft)return brake
 if(isTouch)return s==='finale'?'Tap Use to recall your suit':'Tap Use to save'
 return s==='finale'?'E · RECALL':'E · Save'
 }
 if(!g.pieces.includes(1))return 'Helmet gone · Follow the orange smoke'
 if(g.speed>=C.soft&&d<R.range+g.speed*g.speed/(2*C.brake)+g.speed*C.lag)return brake
 if(s==='finale')return isTouch?'Fly to the tower · Tap Use to recall':'Fly to the tower · E to recall your suit'
 if(g.index===0&&elapsed<R.low)return isTouch?'Fly to the marker · Hold Fire':'Fly to the marker · Left click to fire'
 return ''
 }
 if(s==='crown')return isTouch?'Stick up · Drag the dot into the ring':'Hold W · Move the mouse to keep the dot inside the ring'
 return ''
 }
 function goal(){
 const s=g.state,n=left(),many=n===1?'1 machine':n+' machines'
 if(g.paused||s==='flight')return ''
 if(s==='workshop')return 'Get to your suit'
 if(s==='train'){
 if(g.grounded)return isTouch?'Hold Up to take off':'Hold Space to take off'
 if(lesson===4&&!fight.locked&&g.distance>F.ring){
 if(!markerState.onScreen)return 'Fight · Turn toward the orange arrow'
 if(g.distance>F.range)return 'Fight · Fly closer to the practice machines'
 }
 return lessons[lesson]??''
 }
 if(s==='rescue'||s==='wheel')return `Rescue ${g.index+1} of ${R.count} · ${names[g.activeRescue]} · ${n?'Destroy '+many:s==='wheel'?'Choose a piece to leave here':isTouch?'Fly close and tap Use':'Fly close and press E'}`
 if(s==='locking')return `${labels[piece]} is locking on`
 if(s==='finale')return 'Final battle · Fly to the tower and call your suit home'
 if(s==='boss')return fight.bossHp>F.core?'Destroy the four glowing rings':'Its core is open · Shoot the head'
 if(s==='fallen')return 'The machines are falling'
 if(s==='crown')return 'Hold up the crown until the crews lock it'
 if(s==='roam')return n?`Free Roam · ${many} at the nest, wave ${waveNo}`:`Free Roam · Next wave in ${Math.ceil(rest)}`
 return ''
 }
 const onScreen=new V()
 function aimView(){
 if(!fighting()||g.state==='gap'&&!left())return null
 const t=fight.locked;if(!t)return {lock:null}
 onScreen.copy(t.at);const d=onScreen.distanceTo(camera.position);onScreen.project(camera)
 if(onScreen.z>1)return {lock:null}
 return {lock:{x:(onScreen.x+1)*innerWidth/2,y:(1-onScreen.y)*innerHeight/2,size:Math.min(130,Math.max(15,t.r*1.15/d*innerHeight/2*camera.projectionMatrix.elements[5]))}}
 }
 function draw(){
 const s=g.state,helmet=g.pieces.includes(1),active=['rescue','wheel','finale'].includes(s)
 // The open wheel covers the place, so the label would only hide the wheel's text.
 const roaming=s==='roam'&&left()>0&&g.suited&&g.distance>40,drill=s==='train'&&lesson===4
 drawMarker(camera,target,roaming?'Machine nest':drill?'Practice machines':s==='boss'?'The Grinder':names[g.activeRescue],g.distance,(active||roaming||drill||s==='boss'&&g.distance>70)&&!g.paused&&(s!=='wheel'||!helmet),helmet||roaming,clock)
 signals(active||s==='locking'?g.activeRescue:0,savedAt.values(),lost,clock)
 if(active)props[g.activeRescue].material.color.setHex(g.scan&&Math.sin(clock*R.scanBlink)>0?ALERT:GREY)
 shop(s==='suitup'?T.MathUtils.smoothstep(1-wait/total,S.open,1):s==='title'||s==='workshop'?0:1)
 platform.visible=['workshop','suitup','title'].includes(s)||swing>0
 const flying=!['title','workshop','suitup','result','won','lost'].includes(s)
 hud.draw({
 goal:goal(),hurt:g.struck&&!g.paused,boss:s==='boss'&&!g.paused?fight.bossHp/fight.bossMax:null,aim:aimView(),
 timer:['rescue','wheel','locking','finale','recall','boss','crown'].includes(s)?g.timer:null,
 pieces:flying&&g.suited?g.pieces:null,energy:g.energy,empty:g.empty,
 prompt:promptText()||(g.mouseFree&&g.state!=='wheel'?'Click to steer with the mouse':''),toast:g.paused?'':toast,
 menuKey:g.paused?'paused'+g.shake:s==='title'||s==='result'?s+g.score+g.mode:'',menu,
 wheel:s==='wheel'&&!g.paused?{site:g.activeRescue,pick:g.pick}:null,
 crown:s==='crown'&&!g.paused?{x:g.force,y:g.forceY,ringX:g.ring,ringY:g.ringY,good:g.good,progress:g.push/g.needed}:null
 })
 }

 // ?scene= jumps to a moment for testing. &saved=N sets how many places were saved before the finale.
 const hud=createHud(document.querySelector<HTMLElement>('#ui')!,k=>action(k))
 const sceneName=params.get('scene')
 reset(sceneName==='roam'?'roam':'play')
 if(!sceneName)set('title')
 if(sceneName==='flight'){pos.fromArray(C.points[0]);g.suited=true;g.walking=g.grounded=false;set('flight')}
 if(sceneName==='suitup'){pos.copy(platform.position);action('KeyE')}
 if(sceneName==='rescue')launch()
 if(['recall','boss','crown','result'].includes(sceneName||'')){
 launch()
 for(const site of g.order.slice(0,Number(params.get('saved')??R.count))){
 piece=g.pieces.find(id=>best(site,id))??g.pieces[0]
 g.pieces=g.pieces.filter(i=>i!==piece);savedAt.set(piece,site);g.saved++;g.score+=R.save
 }
 piece=0;g.index=R.count;next();pos.copy(target);recall()
 if(sceneName==='boss'){pos.copy(roof);g.pieces=R.ids.slice();g.timer+=F.bossTime;startBoss(C.points[R.tower]);g.walking=g.grounded=false;motion.launch();set('boss')}
 if(sceneName==='crown'){pos.copy(roof);g.pieces=R.ids.slice();g.needed=pushNeeded(g.saved);toast='';set('crown')}
 if(sceneName==='result'){g.rank=rank(g.saved,g.perfect,false);toast='';set('result')}
 }
 /** Pieces that are on her body right now, for tests. */
 if(params.has("manual"))Object.assign(window,{reviewSite:(i:number)=>{reset("play");g.order=[i,...R.ids.filter(id=>id!==i)];if(i===R.tower)g.index=R.count;launch();clearFoes();pos.copy(target);motion.stop()}})
 const attached=()=>R.ids.filter(id=>[0,1,2,3].every(order=>{const p=plan(id,{group:0,index:0,order});return p.to==='on'&&p.n>=1}))
 return {action,suitScene,update,draw,mouse,shot,playing,attached,fighting,loss:()=>losses(g.pieces),
 /** True once, when the suit called in the air has reached her. */
 caught(_dt:number){if(!airSwap||g.grounded||clock-swapAt<callTime)return false;airSwap=false;return true}}
}
