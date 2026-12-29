import * as T from 'three'
import {C,FX,H} from './config'
import {scene} from './world'
import {suit} from './suit'
import {alarm,listen,clack} from './sound'
import {treeWind} from './streets'


/** Soft round puffs, lit by the evening sun from one side. Each has its own place, size, spin and strength. */
const puffPicture=(()=>{
 const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d')!
 for(let i=0;i<46;i++){
  const a=i*2.4,r=36*Math.sqrt(i/46),x=64+r*Math.cos(a),y=64+r*Math.sin(a),s=13+11*Math.abs(Math.sin(i*5.3))
  const f=g.createRadialGradient(x,y,0,x,y,s);f.addColorStop(0,'rgba(255,255,255,.26)');f.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=f;g.fillRect(0,0,128,128)
 }
 return new T.CanvasTexture(c)
})()
export function puffs(n:number,color:number,glow=false){
 const at=new T.BufferAttribute(new Float32Array(n*3),3),how=new T.BufferAttribute(new Float32Array(n*3),3),g=new T.BufferGeometry().setAttribute('position',at).setAttribute('how',how)
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:glow?T.AdditiveBlending:T.NormalBlending,uniforms:{map:{value:puffPicture},color:{value:new T.Color(color)},high:puffHigh},
  vertexShader:'uniform float high;attribute vec3 how;varying vec3 vHow;void main(){vHow=how;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;vec4 near=projectionMatrix*vec4(p.xy,min(-.1,p.z+how.x*.6),1.);gl_Position.z=near.z/near.w*gl_Position.w;gl_PointSize=min(420.,how.x*high*projectionMatrix[1][1]*.5/max(.1,-p.z));vHow.z*=smoothstep(.4,2.2,-p.z);}',
  fragmentShader:'uniform sampler2D map;uniform vec3 color;varying vec3 vHow;void main(){vec2 p=gl_PointCoord-.5;float s=sin(vHow.y),c=cos(vHow.y);vec2 q=mat2(c,-s,s,c)*p+.5;float a=texture2D(map,q).a*vHow.z*smoothstep(.5,.36,length(p));if(a<.004)discard;'+(glow?'gl_FragColor=vec4(color*a,1.);':'float l=.72+.5*texture2D(map,q+vec2(.07,-.05)).a-.7*p.y;gl_FragColor=vec4(color*l,a);')+'\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'})
 const o=new T.Points(g,m);o.frustumCulled=false;o.visible=false;scene.add(o)
 return {o,put(i:number,x:number,y:number,z:number,size:number,spin:number,alpha:number){at.setXYZ(i,x,y,z);how.setXYZ(i,size,spin,alpha)},done(count:number){o.visible=count>0;g.setDrawRange(0,count);at.needsUpdate=how.needsUpdate=true}}
}
const puffHigh={value:1080}
const launch=new T.Vector3(),dust=puffs(FX.dustPuffs,0xcdb08e),grit=puffs(30,0xb3a08c),trail=puffs(FX.trail,0xe9dccb),smoke=puffs(H.smokePuffs,H.smokeColor),shine=puffs(24,0xffb347,true)
const chips=new T.InstancedMesh(new T.DodecahedronGeometry(.16,0),new T.MeshLambertMaterial({color:0x8d7f70}),26);chips.frustumCulled=false;scene.add(chips)
const chip=new T.Matrix4(),chipTurn=new T.Quaternion(),chipSize=new T.Vector3(),chipAt=new T.Vector3()
/** Marks a damaged place for a player who has given the helmet away. */
export function rescueSmoke(target:T.Vector3,visible:boolean,time:number){
 for(let i=0;visible&&i<H.smokePuffs;i++){
  const rise=(time*H.smokeSpeed/H.smokeHeight+i/H.smokePuffs)%1
  smoke.put(i,target.x+Math.sin(i*2.4+time*.5)*rise*H.smokeDrift,target.y+rise*H.smokeHeight,target.z+Math.cos(i*1.7+time*.4)*rise*H.smokeDrift,2*(H.smokeStart+rise*(H.smokeEnd-H.smokeStart)),i+time*.25,(1-rise)**.7*Math.min(1,rise*14))
 }
 smoke.done(visible?H.smokePuffs:0)
}
const puffTrail:{at:T.Vector3,age:number,spin:number}[]=[];let nextPuff=0
function streaks(n:number,color:number){
 const pos=new T.BufferAttribute(new Float32Array(n*6),3)
 const lines=new T.LineSegments(new T.BufferGeometry().setAttribute('position',pos),new T.LineBasicMaterial({color,transparent:true,depthWrite:false,opacity:.4}))
 return {pos,lines}
}
const wind=streaks(40,0xfff8de),jets=streaks(10,0x94eee4),birds=streaks(24,0x282222),recall=streaks(24,0xffd690)
for(const o of [wind.lines,jets.lines,birds.lines,recall.lines]){o.frustumCulled=false;scene.add(o)}
let saved=0,air=false,time=0,age=99,shock=99,burst=99,beat=0,oldState='',lastHeavy=false
const point=new T.Vector3(),prev=new Map<string,T.Vector3>(),flock=new T.Vector3()
type Pilot=Parameters<typeof listen>[0]&{saved:number,grounded:boolean,walking:boolean,paused:boolean,speed:number,state:string}&{heavy:boolean,shake:boolean,activeRescue:number}
export function feedback(g:Pilot,p:T.Vector3,dir:T.Vector3,camera:T.PerspectiveCamera,dt:number){
 if(g.paused){listen(g,0);return}
 time+=dt;age+=dt;shock+=dt;burst+=dt;beat+=dt
 const flight=!g.walking,speed=T.MathUtils.smoothstep(g.speed,C.walk,C.boost)
 const active=['rescue','finale','boss','crown'].includes(g.state)
 if((flight&&!air)||(g.heavy&&!lastHeavy&&g.grounded)){launch.copy(p);age=0}
 if(active&&beat>FX.interval){
 alarm();beat=0;flock.copy(p).addScaledVector(dir,18);flock.y=Math.max(flock.y,12)

 }
 const quake=active?Math.max(0,1-beat/FX.tremor):0
 if(g.state==='recall'&&oldState!=='recall')burst=0
 if(g.saved>saved)clack(3,true)
 if(g.saved>saved||suit.hit()||g.state==='boss'&&oldState==='recall')shock=0
 if(g.shake){
 const j=Math.max(0,1-shock/FX.hit)
 camera.position.y+=.066*quake*Math.sin(time*71)+.071*j*Math.sin(shock*95)
 camera.translateZ(j*.16)
 }
 if(g.state==='recall')camera.fov+=Math.sin(Math.min(1,burst/FX.swell)*Math.PI)*12

 listen(g,quake)
 treeWind(p,g.speed,quake)
 puffHigh.value=innerHeight*(camera.userData.sharp??1)
 // Take off and landing push a ring of dust outward.
 const f=age/FX.dust,rolled=1-(1-Math.min(1,f))**2.4
 for(let j=0;age<FX.dust&&j<FX.dustPuffs;j++){
  const a=j*2.4,r=(.5+4.6*rolled)*(.72+.34*Math.sin(j*45)**2)
  dust.put(j,launch.x+r*Math.cos(a),launch.y+.12+rolled*(.5+.5*Math.cos(j*6)),launch.z+r*Math.sin(a),.7+2.5*rolled*(.7+.3*Math.sin(j*3)),j+rolled*(j%2?1:-1),.34*(1-f)**1.4*Math.min(1,f*14))
 }
 dust.done(age<FX.dust?FX.dustPuffs:0)
 // Thin vapour behind the boots at speed.
 if(flight&&speed>.45&&time>nextPuff&&suit.burning().length){nextPuff=time+FX.trailGap;puffTrail.unshift({at:p.clone().addScaledVector(dir,-1.6),age:0,spin:time*7%6.28});puffTrail.length=Math.min(puffTrail.length,FX.trail)}
 let live=0
 for(const q of puffTrail){q.age+=dt;const n=q.age/FX.trailLife;if(n<1)trail.put(live++,q.at.x,q.at.y+1-.2*n,q.at.z,.5+2.2*n,q.spin+n,.13*(1-n)**1.5*Math.min(1,n*9))}
 trail.done(live)
 // Loose stone and dust fall from the damaged place.
 chips.visible=quake>0
 if(quake>0){
  const [x,h,z]=C.points[g.activeRescue]
  for(let j=0;j<26;j++){
   const drop=-beat*beat*(5+4*Math.sin(j)),out=1+beat*.35
   chipAt.set(x+5*Math.sin(j*3.4)*out,h+drop,z+5*Math.cos(j*3.4)*out);chipTurn.setFromAxisAngle(chipSize.set(Math.sin(j),.4,Math.cos(j)).normalize(),beat*(3+j%5));chips.setMatrixAt(j,chip.compose(chipAt,chipTurn,chipSize.setScalar(.5+.9*Math.abs(Math.sin(j*7)))))
   grit.put(j,x+5*Math.sin(j*3.4),h+drop*.45,z+5*Math.cos(j*3.4),1.1+beat*2.6,j+beat,.4*quake)
  }
  chips.instanceMatrix.needsUpdate=true
 }
 grit.done(quake>0?26:0)
 birds.lines.visible=active&&beat<FX.flock
 if(birds.lines.visible){
 birds.lines.position.copy(flock)
 for(let i=0;i<12;i++){
 const x=7*Math.sin(i*1.7)+beat*(3+Math.cos(i)),y=i*.35+beat*(3+Math.sin(i)),z=-beat*5+Math.cos(i*2)*6
 const f=.31*Math.sin(time*18+i)
 birds.pos.setXYZ(i*4,x-.51,y+f,z);birds.pos.setXYZ(i*4+1,x,y,z);birds.pos.setXYZ(i*4+2,x,y,z);birds.pos.setXYZ(i*4+3,x+.51,y+f,z)
 }
 birds.pos.needsUpdate=true
 }
 wind.lines.visible=flight&&speed>.2
 if(wind.lines.visible){
 wind.lines.position.copy(camera.position);wind.lines.quaternion.copy(camera.quaternion);wind.lines.material.opacity=speed*.18
 for(let i=0;i<40;i++){
 const d=2+(i*3.77+time*g.speed)%19,r=3+i%8,x=r*Math.sin(i*2.4),y=r*Math.cos(i*2.4)
 wind.pos.setXYZ(i*2,x,y,-d);wind.pos.setXYZ(i*2+1,x,y,-d-3*speed)
 }
 wind.pos.needsUpdate=true
 }
 let j=0,k=0
 for(const a of suit.plates){
 if(a.piece<0||a.parent&&(!flight||speed<=.25))continue
 point.copy(a.centre).applyMatrix4(a.slot.matrixWorld)
 if(a.parent&&a.on&&flight&&speed>.25){
 jets.pos.setXYZ(j++,point.x,point.y,point.z)
 jets.pos.setXYZ(j++,point.x-dir.x*speed*3,point.y-dir.y*speed*3,point.z-dir.z*speed*3)
 }
 if(a.parent)continue
 let old=prev.get(a.name)
 if(!old){old=point.clone();prev.set(a.name,old)}
 if((g.state==='recall'||g.state==='roam')&&a.flying){
 if(k<48)shine.put(k>>1,point.x,point.y,point.z,.34,0,.34)
 recall.pos.setXYZ(k++,point.x,point.y,point.z)
 recall.pos.setXYZ(k++,old.x,old.y,old.z)
 }
 old.copy(point)
 }
 shine.done(Math.min(24,k>>1))
 jets.lines.material.opacity=.43*speed
 for(const [s,n] of [[jets,j],[recall,k]] as const){s.lines.visible=n>0;s.lines.geometry.setDrawRange(0,n);s.pos.needsUpdate=true}
 saved=g.saved;lastHeavy=g.heavy;air=flight;oldState=g.state
}