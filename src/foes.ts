import * as T from 'three'
import {Assembly} from './assembly'
import {C,F,R} from './config'
import {puffs} from './effects'
import {scene} from './world'
import {boom,hurt,pulse,ping} from './sound'
import {suit} from './suit'

// The machines: small Moles that fly and drill, big Borers, and the Grinder, the tunnel machine that builds them.
type V3=T.Vector3
const v3=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),{clamp,damp}=T.MathUtils
export type Target={at:V3,r:number,hp:number}
type Foe=Target&{v:V3,face:T.Quaternion,big:boolean,phase:number,wait:number,born:number,shoot:number,drill:number,flash:number,spin:number}
type Bolt={at:V3,v:V3,life:number,aim:Target|null,mine:boolean,power:number}
const steel=0x343d44,dark=0x292d33,yellow=0xef9c33,worn=0x81898a

// ---- shapes. The nose points to -z.
const HOT=new T.MeshBasicMaterial({color:0xff5a12,toneMapped:false,fog:false})
function drillShape(r:number,long:number,turns:number){
 const a=new Assembly()
 a.add(new T.ConeGeometry(r*.86,long,18).rotateX(-Math.PI/2),worn,0,0,-long/2)
 // Cutting ridges wind around the cone.
 for(const start of [0,Math.PI]){
  const n=turns*12
  const at=(i:number)=>{const k=i/n,q=start+k*turns*Math.PI*2,R=r*(1-k)*.97+.02;return [Math.cos(q)*R,Math.sin(q)*R,-k*long]}
  for(let i=0;i<n;i++)a.rod(at(i),at(i+1),r*.1*(1-i/n*.6),steel)
 }
 return a.build()
}
function moleShape(){
 const a=new Assembly(),ring=(r:number,t:number,z:number,c:number)=>a.add(new T.TorusGeometry(r,t,8,22),c,0,0,z)
 a.add(new T.CylinderGeometry(.62,.8,.34,20).rotateX(-Math.PI/2),dark,0,0,-.55);ring(.78,.09,-.42,yellow)
 // Three overlapping armour bands, smaller to the back.
 for(const [z,r,l] of [[-.12,.84,.5],[.42,.74,.5],[.92,.58,.46]]){a.add(new T.CylinderGeometry(r*.86,r,l,10).rotateX(Math.PI/2),steel,0,0,z);ring(r*.98,.05,z-l*.42,worn);for(let k=0;k<5;k++){const q=k*Math.PI*2/5;a.box(Math.cos(q)*r*.9,Math.sin(q)*r*.9,z,.16,.16,l*.8,k%2?dark:yellow,q)}}
 a.add(new T.CylinderGeometry(.24,.44,.4,12).rotateX(Math.PI/2),dark,0,0,1.3)
 // Four swept digging arms with a jet at each elbow.
 for(let k=0;k<4;k++){
  const q=Math.PI/4+k*Math.PI/2,x=Math.cos(q),y=Math.sin(q)
  a.rod([x*.6,y*.6,.3],[x*1.45,y*1.45,.75],.13,steel);a.rod([x*1.45,y*1.45,.75],[x*1.25,y*1.25,-.75],.1,dark);a.add(new T.CylinderGeometry(.15,.15,.16,10).rotateX(Math.PI/2),yellow,x*1.31,y*1.31,-.3)
  a.add(new T.ConeGeometry(.11,.55,7).rotateX(-Math.PI/2),worn,x*1.25,y*1.25,-1)
  a.add(new T.CylinderGeometry(.2,.15,.44,12).rotateX(Math.PI/2),dark,x*1.45,y*1.45,.92);a.add(new T.SphereGeometry(.17,10,8),steel,x*1.45,y*1.45,.72)
 }
 return a.build()
}
function glowShape(){
 const a=new Assembly()
 for(const s of [-1,1])a.add(new T.BoxGeometry(.34,.1,.1).rotateZ(s*-.45),yellow,s*.36,.62,-.52)
 a.add(new T.TorusGeometry(.6,.035,6,22),yellow,0,0,-.73);a.add(new T.TorusGeometry(.62,.03,6,22),yellow,0,0,.68)
 for(let k=0;k<4;k++){const q=Math.PI/4+k*Math.PI/2;a.add(new T.ConeGeometry(.15,.7,10).rotateX(Math.PI/2),yellow,Math.cos(q)*1.45,Math.sin(q)*1.45,1.42)}
 return a.build()
}
const inst=(m:T.Mesh,n:number,mat?:T.Material)=>{const o=new T.InstancedMesh(m.geometry,mat??m.material as T.Material,n);o.frustumCulled=false;o.castShadow=!mat;o.count=0;scene.add(o);return o}
/** The same machine with few faces, for far away. */
const farShape=(()=>{
 const a=new Assembly()
 a.add(new T.ConeGeometry(.66,1.7,7,1,true).rotateX(-Math.PI/2),worn,0,0,-1.57);a.add(new T.CylinderGeometry(.5,.84,1.9,7,1).rotateX(Math.PI/2),steel,0,0,.35);a.add(new T.CylinderGeometry(.88,.88,.16,7,1).rotateX(Math.PI/2),yellow,0,0,-.42)
 for(let k=0;k<4;k++){const q=Math.PI/4+k*Math.PI/2,x=Math.cos(q),y=Math.sin(q);a.box(x*1.02,y*1.02,.5,.9,.24,.24,steel,q);a.box(x*1.38,y*1.38,.1,.24,.24,1.9,dark,q)}
 return a.build()
})()
const farGlow=(()=>{const a=new Assembly();for(let k=0;k<4;k++){const q=Math.PI/4+k*Math.PI/2;a.add(new T.ConeGeometry(.17,.75,4,1,true).rotateX(Math.PI/2),yellow,Math.cos(q)*1.42,Math.sin(q)*1.42,1.42)}a.box(0,.62,-.5,.8,.1,.1,yellow);return a.build()})()
const N=F.most+F.swarm
const farBodies=inst(farShape,N),farGlows=inst(farGlow,N,HOT)
farBodies.instanceColor=new T.InstancedBufferAttribute(new Float32Array(N*3).fill(1),3)
const bodies=inst(moleShape(),N),drills=inst(drillShape(.74,1.7,3),N),glows=inst(glowShape(),N,HOT)
bodies.instanceColor=new T.InstancedBufferAttribute(new Float32Array(N*3).fill(1),3)

// The Grinder: a cutter head on a long body of armoured rings.
const headShape=(()=>{
 const a=new Assembly(),r=5
 a.add(new T.CylinderGeometry(r,r*1.04,1.1,40).rotateX(-Math.PI/2),dark,0,0,.4);a.add(new T.TorusGeometry(r,.42,10,48),yellow,0,0,0)
 a.add(new T.ConeGeometry(1.7,2.6,20).rotateX(-Math.PI/2),worn,0,0,-1.5)
 for(let k=0;k<6;k++){
  const q=k*Math.PI/3,c=Math.cos(q),s=Math.sin(q)
  a.rod([c*.9,s*.9,-.9],[c*4.8,s*4.8,-.35],.42,steel)
  for(let j=0;j<4;j++){const d=1.9+j*.86;a.add(new T.TorusGeometry(.36,.13,6,14).rotateY(Math.PI/2).rotateZ(q),worn,c*d,s*d,-.95+j*.12)}
  const p=q+Math.PI/6;for(let j=0;j<3;j++)a.add(new T.ConeGeometry(.2,.75,6).rotateX(-Math.PI/2),yellow,Math.cos(p)*(2+j*1.1),Math.sin(p)*(2+j*1.1),-.5)
 }
 return a.build()
})()
const headGlow=(()=>{const a=new Assembly();for(let k=0;k<6;k++){const q=k*Math.PI/3+Math.PI/6;a.add(new T.BoxGeometry(2.6,.34,.12).rotateZ(q),yellow,Math.cos(q)*2.9,Math.sin(q)*2.9,-.2)};a.add(new T.TorusGeometry(1.7,.14,8,26),yellow,0,0,-.5);return a.build()})()
const ringShape=(()=>{
 const a=new Assembly()
 a.add(new T.CylinderGeometry(3.7,4.1,4.6,16).rotateX(Math.PI/2),steel,0,0,0);a.add(new T.CylinderGeometry(3.2,3.2,6.2,14).rotateX(Math.PI/2),dark,0,0,0)
 for(const z of [-2.2,2.1])a.add(new T.TorusGeometry(z<0?4.1:3.75,.24,8,32),z<0?yellow:worn,0,0,z)
 for(let k=0;k<8;k++){const q=k*Math.PI/4;a.box(Math.cos(q)*4,Math.sin(q)*4,0,.5,1.5,3.6,k%2?dark:worn,q);if(k%2)a.add(new T.ConeGeometry(.45,1.5,6).rotateZ(q-Math.PI/2),yellow,Math.cos(q)*4.8,Math.sin(q)*4.8,.6)}
 return a.build()
})()
const ventShape=(()=>{const a=new Assembly();a.add(new T.TorusGeometry(3.95,.5,8,34),yellow,0,0,0);for(let k=0;k<8;k++){const q=k*Math.PI/4+.4;a.add(new T.SphereGeometry(.75,10,8),yellow,Math.cos(q)*3.95,Math.sin(q)*3.95,0)}return a.build()})()
const boss={on:false,t:0,heads:inst(headShape,1),glow:inst(headGlow,1,HOT),rings:inst(ringShape,F.rings),vents:inst(ventShape,F.rings,HOT),parts:[] as (Target&{seg:number,flash:number})[],shoot:0,brood:0,fall:0}

// ---- shots, flashes and wrecks
const bolts:Bolt[]=[]
const boltLines=(()=>{const pos=new T.BufferAttribute(new Float32Array(F.bolts*6),3),col=new T.BufferAttribute(new Float32Array(F.bolts*6),3),o=new T.LineSegments(new T.BufferGeometry().setAttribute('position',pos).setAttribute('color',col),new T.LineBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));o.frustumCulled=false;scene.add(o);return {pos,col,o}})()
const boltGlow=puffs(F.bolts,0xbff6ff,true),slag=puffs(F.bolts,0xff7a26,true),fire=puffs(90,0xffa040,true),soot=puffs(70,0x3b342f),seen=puffs(F.most+8,0xffb040,true)
seen.o.material.depthTest=false
type Bit={at:V3,v:V3,age:number,life:number,size:number,spin:number}
const fires:Bit[]=[],soots:Bit[]=[],shards:Bit[]=[]
const shardMesh=inst((()=>{const a=new Assembly();a.box(0,0,0,.5,.16,.34,steel,.3);a.box(.1,.1,.05,.2,.1,.4,yellow);return a.build()})(),70)
const wave=new T.Mesh(new T.SphereGeometry(1,40,24),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{a:{value:0}},
 vertexShader:'varying vec3 n,e;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);e=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
 fragmentShader:'uniform float a;varying vec3 n,e;void main(){float r=pow(1.-abs(dot(normalize(n),normalize(e))),3.);gl_FragColor=vec4(vec3(1.,.72,.3)*r*a,1.);}'}))
wave.visible=false;wave.frustumCulled=false;scene.add(wave)
const rnd=(a:number,b:number)=>a+Math.random()*(b-a)
function blast(at:V3,size:number){
 for(let i=0;i<5+size*3;i++)fires.push({at:at.clone(),v:v3(rnd(-1,1),rnd(-1,1),rnd(-1,1)).multiplyScalar(size*5),age:-i*.012,life:rnd(.3,.62),size:size*rnd(1.6,3),spin:rnd(0,6)})
 for(let i=0;i<3+size*2;i++)soots.push({at:at.clone(),v:v3(rnd(-1,1),rnd(.2,1.6),rnd(-1,1)).multiplyScalar(size*2),age:-.08,life:rnd(.9,1.7),size:size*rnd(1.8,3),spin:rnd(0,6)})
 for(let i=0;i<5+size*3;i++)shards.push({at:at.clone(),v:v3(rnd(-1,1),rnd(-.3,1.3),rnd(-1,1)).multiplyScalar(9+size*4),age:0,life:rnd(.9,1.6),size:rnd(.5,1.2)*Math.sqrt(size),spin:rnd(0,6)})
 fires.splice(0,fires.length-90);soots.splice(0,soots.length-70);shards.splice(0,shards.length-70)
}
function spark(at:V3){for(let i=0;i<3;i++)fires.push({at:at.clone(),v:v3(rnd(-1,1),rnd(-1,1),rnd(-1,1)).multiplyScalar(5),age:0,life:.2,size:rnd(.5,1.1),spin:i});fires.splice(0,fires.length-90)}

// ---- the fight
export type Fighter={position:V3,speed:number,roll:number,suited:boolean,walking:boolean,pieces:number[],shake:boolean}
const foes:Foe[]=[],centre=v3(),face=new T.Matrix4(),A=v3(),B=v3(),UP=v3(0,1,0),q0=new T.Quaternion()
let queue=0,bigQueue=0,late=0,time=0,reload=0,side=0,flying=0,swarmFall=-1,scanAt=v3(),scanAge=9,home=v3()
export const fight={kills:0,hits:0,hurts:0,locked:null as Target|null,aimed:0,arm:0,shotAge:9,bossHp:0,bossMax:0,bossOn:false,bossDown:false,grinder:false,goal:v3()}
/** Machines that must still be destroyed here. */
export const left=()=>foes.length+queue+late
export const nearest=(p:V3)=>targets().reduce<Target|null>((b,t)=>!b||t.at.distanceToSquared(p)<b.at.distanceToSquared(p)?t:b,null)
const targets=():Target[]=>[...foes,...boss.parts]
export function clearFoes(){foes.length=0;queue=late=bigQueue=0;bolts.length=0;boss.on=fight.bossOn=fight.bossDown=false;boss.parts.length=0;swarmFall=-1;flying=0;fight.locked=null}
/** `n` machines break out of the ground at a place. Half wait until she is near. */
export function startWave(at:number[],n:number,big=0){clearFoes();centre.fromArray(at);centre.y+=R.anchor;home.copy(centre);queue=Math.ceil(n/2);late=n-queue;bigQueue=big}
export function swarm(on:boolean){flying=on?F.swarm:0;swarmFall=-1}
function spawn(from?:V3){
 const a=foes.length*2.4+time,big=bigQueue>0&&(foes.length%3===2||queue+late<=bigQueue);if(big)bigQueue--
 const at=from?.clone()??v3(centre.x+Math.cos(a)*F.pit,-2,centre.z+Math.sin(a)*F.pit)
 foes.push({at,v:v3(0,from?6:F.rise,0),r:big?3.1:2,hp:big?F.bigHp:1,face:new T.Quaternion(),big,phase:a,wait:0,born:0,shoot:rnd(1.5,F.reload),drill:rnd(3,9),flash:0,spin:0})
 if(!from){for(let i=0;i<4;i++)soots.push({at:at.clone().setY(.5),v:v3(rnd(-3,3),rnd(2,6),rnd(-3,3)),age:0,life:1.3,size:rnd(3,5),spin:i});boom(at,home,.35)}
}
export function startBoss(at:number[]){
 clearFoes();centre.fromArray(at);home.copy(centre);boss.on=fight.bossOn=true;fight.grinder=false;boss.t=boss.fall=0;boss.shoot=3;boss.brood=4;flying=F.swarm
 boss.parts=[1,3,5,7].map(seg=>({at:v3(0,-50,0),r:4.6,hp:F.vent,seg,flash:0}));fight.bossMax=fight.bossHp=4*F.vent+F.core
}
/** Where a point of the Grinder's body is: it climbs out of the ground and circles the tower. */
function path(d:number,out:V3){
 // Measured along the body, so the rings always stay the same distance apart.
 const up=centre.y+18,s=(boss.t<F.climb?boss.t/F.climb*up:up+(boss.t-F.climb)*F.crawl)-d-up,a=(s<0?s*.5:s)/F.loop
 return out.set(centre.x+Math.cos(a)*F.loop,(s<0?centre.y+4+s*.87:centre.y+4+11*Math.sin(a*.7))-boss.fall*boss.fall*26,centre.z+Math.sin(a)*F.loop)
}
const hit=(t:Target,power:number)=>{
 t.hp-=power;fight.hits++
 const f=t as Foe;f.flash=.12
 if(t.hp>0){spark(t.at);ping();return}
 const i=foes.indexOf(f)
 if(i>=0){foes.splice(i,1);fight.kills++;blast(t.at,f.big?2.4:1.2);boom(t.at,home,f.big?1:.6)}
 else{
  const j=boss.parts.findIndex(p=>p===t);if(j<0)return
  const core=boss.parts[j].seg===0;boss.parts.splice(j,1);blast(t.at,4);boom(t.at,home,1.5)
  // With all four heat rings gone the core behind the cutter lies open.
  if(!boss.parts.length&&!core)boss.parts.push({at:v3(),r:5.4,hp:F.core,seg:0,flash:0})
  if(core){fight.kills++;fight.bossDown=fight.grinder=true;swarmFall=0;for(const m of foes){blast(m.at,1.2)};fight.kills+=foes.length;foes.length=0;queue=late=0}
 }
 if(fight.locked===t)fight.locked=null
}
/** A heavy landing with a boot on, or a boosted kick, throws machines apart. */
export function stomp(at:V3){let n=0;for(const f of foes.slice())if(f.at.distanceTo(at)<F.stomp){hit(f,3);n++}blast(at.clone().setY(at.y+.3),n?1.6:.7);return n}
export function scanFrom(at:V3){scanAt.copy(at);scanAge=0}

/** One step of the fight. Returns what happened to her. */
export function stepFight(dt:number,g:Fighter,v:V3,eye:V3,look:V3,firing:boolean,active:boolean){
 time+=dt;reload-=dt;fight.shotAge+=dt
 const p=A.copy(g.position);p.y+=1;const out={hurt:0,push:v3()}
 const near=Math.hypot(p.x-centre.x,p.z-centre.z)
 if(queue>0&&(time*F.pace%1)<F.pace*dt&&foes.length<F.most){queue--;spawn()}
 if(late>0&&near<F.wake&&!queue){queue=late;late=0}
 // Lock on to the machine closest to the middle of the view. The helmet makes this easy.
 const cone=g.pieces.includes(1)?F.cone:F.coneBare;let best:Target|null=null,score=1e9
 if(g.suited&&active)for(const t of targets()){
  const to=B.copy(t.at).sub(eye),d=to.length(),angle=to.divideScalar(d).angleTo(look);if(d>F.range||angle>cone+t.r/d)continue
  const s=angle*60+d*.12-(t===fight.locked?2:0);if(s<score){score=s;best=t}
 }
 fight.locked=best;fight.goal.copy(best?best.at:B.copy(look).multiplyScalar(60).add(eye))
 const arms=[2,3].filter(i=>g.pieces.includes(i))
 fight.aimed=damp(fight.aimed,firing&&active&&g.suited&&arms.length?1:0,14,dt)
 if(firing&&active&&g.suited&&reload<=0){
  // Two arms take turns. One arm is half as fast. Without arms only the chest lamp is left.
  reload=arms.length===2?F.gap:arms.length?F.gapOne:F.gapChest
  fight.arm=arms.length?arms[side++%arms.length]:0;fight.shotAge=0
  const from=muzzle(fight.arm,p),goal=best?best.at.clone():eye.clone().addScaledVector(look,F.range)
  bolts.push({at:from,v:goal.sub(from).normalize().multiplyScalar(F.boltSpeed),life:F.range/F.boltSpeed*1.3,aim:best,mine:true,power:arms.length?1:F.chest})
  fires.push({at:from.clone(),v:v.clone(),age:0,life:.07,size:.8,spin:time*9});pulse(arms.length)
 }
 // Machines
 for(const f of foes){
  f.born+=dt;f.flash=Math.max(0,f.flash-dt);f.spin+=dt*(f.drill<0?34:13)
  const a=f.phase+time*(f.big?.32:.55)*(f.phase%2>1?1:-1),r=F.ring+5*Math.sin(f.phase*3)+(f.big?4:0)
  const goal=v3(home.x+Math.cos(a)*r,home.y+3+7*Math.sin(f.phase*5+time*.7),home.z+Math.sin(a)*r)
  const gap=f.at.distanceTo(p);let watch=false
  f.drill-=dt
  if(f.drill<0&&f.born>4&&!f.big&&!boss.on){goal.copy(home).add(v3(Math.cos(f.phase)*3.4,Math.sin(f.phase*7)*1.4,Math.sin(f.phase)*3.4));if(f.at.distanceTo(goal)<2&&Math.random()<dt*22)spark(f.at.clone().lerp(home,.5));if(f.drill<-3.4)f.drill=rnd(4,10)}
  else if(gap<F.sight){watch=true;goal.lerp(p,f.big?.12:.3)}
  const pull=goal.sub(f.at);f.v.addScaledVector(pull,dt*2.6).multiplyScalar(Math.exp(-1.9*dt));f.v.x+=Math.sin(time*3+f.phase*9)*dt*7;f.v.y+=Math.cos(time*2.6+f.phase*4)*dt*7
  for(const o of foes)if(o!==f){const d=o.at.distanceTo(f.at);if(d<4.4&&d>.01)f.v.addScaledVector(v3().subVectors(f.at,o.at),dt*6/d)}
  if(f.v.length()>F.speed)f.v.setLength(F.speed)
  f.at.addScaledVector(f.v,dt)
  const to=watch?p:f.drill<0?home:v3().addVectors(f.at,f.v)
  if(to.distanceToSquared(f.at)>.01)f.face.slerp(q0.setFromRotationMatrix(face.lookAt(f.at,to,UP)),1-Math.exp(-6*dt))
  f.shoot-=dt
  if(f.shoot<0&&watch&&active&&f.born>2){f.shoot=rnd(.7,1.25)*F.reload*(f.big?.7:1);shootAt(f.at,p,v,f.big?2:1)}
  // A boosted kick: with a boot on she smashes straight through.
  if(gap<f.r+1.1&&active&&!g.walking){if(g.speed>F.kick&&(g.pieces.includes(5)||g.pieces.includes(6))){f.hp=0;hit(f,1)}else if(g.roll<=0&&f.wait<time){f.wait=time+1.2;out.hurt+=1;out.push.copy(p).sub(f.at).setLength(F.shove)}}
 }
 if(boss.on)stepBoss(dt,p,v,g,active,out)
 // Shots
 for(let i=bolts.length-1;i>=0;i--){
  const b=bolts[i];b.life-=dt
  if(b.aim&&b.aim.hp>0)b.v.lerp(v3().subVectors(b.aim.at,b.at).setLength(F.boltSpeed),1-Math.exp(-14*dt))
  const step=b.v.length()*dt,way=v3().copy(b.v).normalize();let done=b.life<0||b.at.y<0
  if(b.mine){for(const t of targets()){const to=v3().subVectors(t.at,b.at),along=clamp(to.dot(way),0,step);if(to.addScaledVector(way,-along).length()<t.r+.4){hit(t,b.power);done=true;break}}}
  else{const to=v3().subVectors(p,b.at),along=clamp(to.dot(way),0,step);if(active&&to.addScaledVector(way,-along).length()<F.reach){done=true;if(g.roll<=0){out.hurt+=1;out.push.copy(way).multiplyScalar(F.shove)}spark(b.at)}}
  if(done)bolts.splice(i,1);else b.at.addScaledVector(b.v,dt)
 }
 if(swarmFall>=0){swarmFall+=dt;if(Math.random()<dt*16)blast(v3(centre.x+rnd(-40,40),centre.y+rnd(-20,50),centre.z+rnd(-40,40)),rnd(1,2.4))}
 if(out.hurt){fight.hurts++;hurt()}
 return out
}
function shootAt(from:V3,p:V3,v:V3,n:number){
 if(bolts.length>F.bolts-6)return
 for(let i=0;i<n;i++){const lead=from.distanceTo(p)/F.slag*F.lead,to=p.clone().addScaledVector(v,lead).add(v3(rnd(-1,1),rnd(-1,1),rnd(-1,1)).multiplyScalar(i*2));bolts.push({at:from.clone(),v:to.sub(from).setLength(F.slag),life:4,aim:null,mine:false,power:1})}
 fires.push({at:from.clone(),v:v3(),age:0,life:.16,size:1.6,spin:time*7});ping(true)
}
function stepBoss(dt:number,p:V3,v:V3,g:Fighter,active:boolean,out:{hurt:number,push:V3}){
 boss.t+=dt*(fight.bossDown?.35:1);if(fight.bossDown)boss.fall+=dt
 if(boss.t<F.climb&&Math.random()<dt*14){path(0,B);soots.push({at:v3(B.x,Math.max(1,B.y-6),B.z),v:v3(rnd(-5,5),rnd(1,6),rnd(-5,5)),age:0,life:1.7,size:rnd(4,8),spin:time});soots.splice(0,soots.length-70)}
 for(const q of boss.parts){path(q.seg*F.spacing,q.at);q.flash=Math.max(0,q.flash-dt)}
 fight.bossHp=boss.parts.reduce((n,q)=>n+Math.max(0,q.hp),0)+(boss.parts.some(q=>q.seg)?F.core:0)
 if(fight.bossDown){if(Math.random()<dt*18){path(rnd(0,F.rings)*F.spacing,B);blast(B.clone(),rnd(1.5,3.4));boom(B,home,.8)}return}
 const head=path(0,v3());boss.shoot-=dt;boss.brood-=dt
 if(boss.shoot<0&&boss.t>F.climb*.7&&active){boss.shoot=F.volley;shootAt(head,p,v,5)}
 if(boss.brood<0&&foes.length<F.brood){boss.brood=2.2;spawn(path(4*F.spacing,v3()))}
 for(let k=0;k<F.rings;k++){path(k*F.spacing,B);if(B.distanceTo(p)<5.4&&active){out.hurt=g.roll>0?0:Math.max(out.hurt,time>flash?1:0);flash=time+1;out.push.copy(p).sub(B).setLength(F.shove*1.6);break}}
}
let flash=0
const muzzle=(arm:number,p:V3)=>{const b=suit.bones.get(arm===2?'hand_l':arm===3?'hand_r':'spine_03');return b?v3().setFromMatrixPosition(b.matrixWorld):p.clone()}

const M=new T.Matrix4(),S1=v3(),Q=new T.Quaternion(),turn=new T.Quaternion(),Z=v3(0,0,1)
export function drawFight(dt:number,scan:number,eye:V3){
 let n=0,far=0
 const put=(at:V3,q:T.Quaternion,s:number,spin:number,hot:number)=>{
  if(at.distanceTo(eye)>F.far*s){farBodies.setMatrixAt(far,M.compose(at,q,S1.setScalar(s)));farGlows.setMatrixAt(far,M);farBodies.instanceColor!.setXYZ(far++,1+hot*6,1+hot*5,1+hot*4);return}
  bodies.setMatrixAt(n,M.compose(at,q,S1.setScalar(s)));glows.setMatrixAt(n,M)
  bodies.instanceColor!.setXYZ(n,1+hot*6,1+hot*5,1+hot*4)
  S1.set(0,0,-.72*s).applyQuaternion(q).add(at);turn.setFromAxisAngle(Z,spin);drills.setMatrixAt(n,M.compose(S1,Q.copy(q).multiply(turn),tintScale.setScalar(s)));n++
 }
 for(const f of foes)put(f.at,f.face,f.big?F.bigSize:F.size,f.spin,f.flash>0?1:0)
 // The swarm: scores of machines wheel over the tower until the Grinder falls.
 const shown=swarmFall>4?0:flying
 for(let i=0;i<shown;i++){
  const a=time*(.24+.05*Math.sin(i*3.1))+i*2.399,r=30+26*((i*.618)%1)+5*Math.sin(time*.8+i),y=R.anchor+C.points[7][1]+26+i%9*4.2+5*Math.sin(time*.9+i*1.7),fall=swarmFall<0?0:Math.max(0,swarmFall-(i%13)*.09)
  B.set(C.points[7][0]+Math.cos(a)*r,Math.max(1,y-fall*fall*22),C.points[7][2]+Math.sin(a)*r);Q.setFromEuler(EU.set(Math.sin(i+time)*.3+fall*1.6*(i%2?1:-1),-a+(fall?i+fall*5:0),.35));put(B,Q.clone(),F.size*.8,time*12+i,0)
 }
 for(const o of [bodies,drills,glows]){o.count=n;o.visible=n>0;o.instanceMatrix.needsUpdate=true};bodies.instanceColor!.needsUpdate=true
 for(const o of [farBodies,farGlows]){o.count=far;o.visible=far>0;o.instanceMatrix.needsUpdate=true};farBodies.instanceColor!.needsUpdate=true
 // The Grinder
 const show=boss.on&&boss.fall<4;for(const o of [boss.heads,boss.glow,boss.rings,boss.vents])o.count=0
 if(show){
  for(let k=0;k<=F.rings;k++){
   path(k*F.spacing,A);path(k*F.spacing-1,B);Q.setFromRotationMatrix(face.lookAt(B,A,UP)) // the cutters face the way it crawls
   if(!k){turn.setFromAxisAngle(Z,boss.t*2.6);const open=boss.parts.some(q=>q.seg===0),s=open?1+.05*Math.sin(time*18):1;boss.heads.setMatrixAt(0,M.compose(A,Q.multiply(turn),S1.setScalar(1)));boss.glow.setMatrixAt(0,M.compose(A,Q,S1.set(s,s,open?6:1)));boss.heads.count=boss.glow.count=1;continue}
   const s=1-k/F.rings*.45;turn.setFromAxisAngle(Z,k*.4+boss.t*.12);boss.rings.setMatrixAt(k-1,M.compose(A,Q.multiply(turn),S1.setScalar(s)));boss.rings.count=k
   const vent=boss.parts.find(q=>q.seg===k);if(vent)boss.vents.setMatrixAt(boss.vents.count++,M.compose(A,Q,S1.setScalar(s*(1.12+.05*Math.sin(time*9+k)+(vent.flash>0?.25:0)))))
  }
 }
 for(const o of [boss.heads,boss.glow,boss.rings,boss.vents]){o.visible=o.count>0;o.instanceMatrix.needsUpdate=true}
 // Shots
 let mine=0,hot=0,k=0
 for(const b of bolts){
  if(b.mine){boltGlow.put(mine++,b.at.x,b.at.y,b.at.z,.7,b.life*30,1);B.copy(b.v).multiplyScalar(-.022).add(b.at);boltLines.pos.setXYZ(k,b.at.x,b.at.y,b.at.z);boltLines.col.setXYZ(k++,.8,1.4,1.5);boltLines.pos.setXYZ(k,B.x,B.y,B.z);boltLines.col.setXYZ(k++,0,.1,.2)}
  else{slag.put(hot++,b.at.x,b.at.y,b.at.z,1.7,b.life*9,1);B.copy(b.v).multiplyScalar(-.07).add(b.at);boltLines.pos.setXYZ(k,b.at.x,b.at.y,b.at.z);boltLines.col.setXYZ(k++,1.6,.6,.1);boltLines.pos.setXYZ(k,B.x,B.y,B.z);boltLines.col.setXYZ(k++,.2,0,0)}
 }
 boltGlow.done(mine);slag.done(hot);boltLines.o.visible=k>0;boltLines.o.geometry.setDrawRange(0,k);boltLines.pos.needsUpdate=boltLines.col.needsUpdate=true
 const run=(list:Bit[],drag:number,fall:number)=>{for(let i=list.length-1;i>=0;i--){const b=list[i];b.age+=dt;if(b.age<0)continue;if(b.age>b.life){list.splice(i,1);continue}b.v.multiplyScalar(Math.exp(-drag*dt));b.v.y-=fall*dt;b.at.addScaledVector(b.v,dt)}}
 run(fires,4,0);run(soots,2,-1.5);run(shards,.4,20)
 let i=0;for(const b of fires)if(b.age>=0){const n=b.age/b.life;fire.put(i++,b.at.x,b.at.y,b.at.z,b.size*(.5+n),b.spin,(1-n)**1.3*1.5)}fire.done(i)
 i=0;for(const b of soots)if(b.age>=0){const n=b.age/b.life;soot.put(i++,b.at.x,b.at.y,b.at.z,b.size*(.5+1.3*n),b.spin+n,.5*(1-n)*Math.min(1,n*8))}soot.done(i)
 i=0;for(const b of shards){turn.setFromEuler(EU.set(b.spin+b.age*9,b.spin*2+b.age*7,0));shardMesh.setMatrixAt(i++,M.compose(b.at,turn,S1.setScalar(b.size*Math.min(1,(b.life-b.age)*4))))}
 shardMesh.count=i;shardMesh.visible=i>0;shardMesh.instanceMatrix.needsUpdate=true
 // R: a wave runs out from her and every machine shows through walls.
 scanAge+=dt;const w=scanAge/F.scanTime;wave.visible=w<1;if(w<1){wave.position.copy(scanAt);wave.scale.setScalar(4+F.scanReach*w);wave.material.uniforms.a.value=(1-w)*.9}
 i=0;if(scan>0)for(const t of targets())if(i<F.most+8)seen.put(i++,t.at.x,t.at.y,t.at.z,t.r*2.6*(1+.2*Math.sin(time*12)),0,Math.min(1,scan)*.9);seen.done(i)
}
const EU=new T.Euler(0,0,0,'YXZ'),tintScale=v3()
