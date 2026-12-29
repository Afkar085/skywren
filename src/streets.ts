import * as T from 'three'
import {Assembly} from './assembly'
import {blocks,river,solids,walls,scene} from './world'
import {C,L} from './config'
const stone=0xab9f8b,iron=0x343b3c,zinc=0x81898a,brick=0x924938
type Stream={tree:boolean,o:T.InstancedMesh,m:T.Matrix4[],reach:number,near:number}
const streams:Stream[]=[]
const view=new T.Frustum(),bounds=new T.Sphere(),proj=new T.Matrix4()
const windPoint=new T.Vector3()
let wake=0,shiver=0
export function treeWind(at:T.Vector3,speed:number,quake:number){
 windPoint.copy(at);wake=speed/C.boost;shiver=quake
}
const cast=L.reach*1.6
export function streets(camera:T.Camera,at:T.Vector3){
 view.setFromProjectionMatrix(proj.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
 const sway=performance.now()*.025,economy=camera.userData.economy?.75:1
 for(const s of streams){
 const {o,m,tree}=s,far:T.Matrix4[]=[]
 o.count=0
 for(const mat of m){
 const c=bounds.center.setFromMatrixPosition(mat),close=o.castShadow&&c.distanceToSquared(at)<cast*cast
 if(!close){
 if(c.distanceToSquared(camera.position)>(s.reach*economy)**2)continue
 bounds.radius=s.reach>150?14:24
 if(!view.intersectsSphere(bounds))continue
 }
 if(tree){
 const strength=wake*Math.max(0,1-c.distanceTo(windPoint)/24)
 mat.elements[4]=.19*strength*Math.sign(c.x-windPoint.x)+shiver*.052*Math.sin(sway+mat.elements[14])
 }
 if(close)o.setMatrixAt(o.count++,mat);else far.push(mat)
 }
 // The ones around her come first, so the shadow pass can stop after them.
 s.near=o.count
 for(const mat of far)o.setMatrixAt(o.count++,mat)
 o.visible=o.count>0;o.instanceMatrix.clearUpdateRanges();o.instanceMatrix.addUpdateRange(0,o.count*16);o.instanceMatrix.needsUpdate=true
 }
}
function stream(o:T.InstancedMesh,m:T.Matrix4[],tree:boolean,shadow:boolean,reach:number){
 const s:Stream={o,tree,m,reach,near:0};let all=0
 o.onBeforeShadow=()=>{all=o.count;o.count=s.near};o.onAfterShadow=()=>{o.count=all}
 o.frustumCulled=false;o.castShadow=shadow;o.receiveShadow=true;streams.push(s);scene.add(o)
}
/** Copies of a kit at [x,y,z,turn]. `reach` is how far away they are still drawn, in metres. */
export function instances(kit:Assembly,items:number[][],shadow=false,tree=false,reach=280){
 const proto=kit.build()
 stream(new T.InstancedMesh(proto.geometry,proto.material,items.length),items.map(([x,y,z,r=0])=>new T.Matrix4().makeRotationY(r).setPosition(x,y,z)),tree,shadow,reach)
}
/** The same for a shape with its own material, such as leaves. A fifth number is the size. */
export function planted(geometry:T.BufferGeometry,material:T.Material,items:number[][],shadow=false,reach=420){
 stream(new T.InstancedMesh(geometry,material,items.length),items.map(([x,y,z,r=0,k=1])=>new T.Matrix4().makeRotationY(r).scale(new T.Vector3(k,k,k)).setPosition(x,y,z)),true,shadow,reach)
}
const lamp=new Assembly(),rail=new Assembly(),bench=new Assembly()
// Street lamp: base, tapered post, arm and lantern.
for(const s of [-1,1]){
 const X=s*20.6,Z=s*13
 lamp.drum(X,.4,Z,.16,.8,iron,8);lamp.drum(X,2.9,Z,.07,5,iron,8);lamp.drum(X,5.3,Z,.11,.16,iron,8)
 lamp.add(new T.CylinderGeometry(.26,.15,.52,6),0xffdc97,X,5.68,Z);lamp.add(new T.ConeGeometry(.34,.24,6),iron,X,6.05,Z)
 lamp.box(X,.55,-Z,.16,1.1,.16,iron);lamp.box(X,.55,-Z+2,.16,1.1,.16,iron)
}
instances(lamp,blocks.map(({x,z})=>[x,0,z]),false,false,150)
/** Cells of the street grid without a building: garden squares. */
export const squares:number[][]=[]
{
 const built=new Set(blocks.map(b=>b.x+','+b.z)),spots=C.points.slice(1)
 for(let x=30;x<C.size;x+=60)for(let z=30;z<C.size;z+=60)if(!built.has(x+','+z)&&Math.abs(z-river(x))>72&&Math.hypot(x-390,z-540)>78)squares.push([x,0,z])
 for(const s of [-1,1]){
  for(let i=-15.6;i<=15.7;i+=1.3){if(Math.abs(i)<1.6)continue;rail.box(i,.55,s*15.8,.05,1.1,.05,iron);rail.box(s*15.8,.55,i,.05,1.1,.05,iron)}
  for(const t of [-1,1])for(const y of [.25,.98]){rail.box(t*8.7,y,s*15.8,14,.05,.05,iron);rail.box(s*15.8,y,t*8.7,.05,.05,14,iron)}
  bench.box(s*7,.46,0,.5,.07,1.9,0x825639);bench.box(s*7.24,.8,0,.06,.42,1.9,0x825639)
  for(const t of [-1,1])bench.box(s*7,.22,t*.8,.46,.44,.08,iron)
 }
 bench.drum(0,.35,0,1.5,.7,stone,16);bench.drum(0,.95,0,.55,.6,stone,8);bench.drum(0,2,0,.34,1.6,stone,8);bench.add(new T.SphereGeometry(.42,10,7),0xb18d51,0,3.1,0)
 const clear=squares.filter(([x,,z])=>!spots.some(([a,,b])=>Math.abs(a-x)<22&&Math.abs(b-z)<22)&&Math.hypot(x-C.points[0][0],z-C.points[0][2])>40)
 instances(rail,clear,false,false,120);instances(bench,clear,false,false,120)
}
const vent=new Assembly(),stack=new Assembly(),light=new Assembly(),garden=new Assembly(),hut=new Assembly()
vent.box(0,.09,0,3.3,.18,2.3,stone);vent.box(0,.72,0,3,1.08,2,zinc)
for(let j=-1;j<=1;j+=2){
 vent.drum(j*.78,1.3,0,.61,.12,iron,14);vent.drum(j*.78,1.37,0,.12,.04,zinc,8)
 for(let k=-3;k<=3;k++)vent.box(j*.78+k*.16,1.37,0,.03,.03,1.02,zinc)
 for(let k=0;k<6;k++)vent.box(0,.32+k*.15,j*1.01,2.68,.06,.03,iron)
 vent.rod([1.4,.14,j*.25],[5.4,.14,j*.25],.06,zinc);vent.rod([5.4,.14,j*.25],[5.4,.14,j*.25-3],.06,zinc)
}
for(let k=0;k<3;k++)vent.box(2.2+k*1.3,.08,0,.12,.16,.8,iron)
vent.drum(-2.6,.5,1.6,.26,1,zinc,12);vent.drum(-2.6,1.05,1.6,.42,.2,zinc,12);vent.add(new T.ConeGeometry(.44,.2,12),zinc,-2.6,1.25,1.6)
stack.box(0,1,0,1.9,2,.85,brick);stack.box(0,1.86,0,2.02,.12,.95,brick);stack.box(0,2.02,0,2.14,.2,1.05,stone);stack.box(0,.1,0,2.1,.3,1,iron)
for(let j=-1;j<=1;j++){stack.add(new T.CylinderGeometry(.16,.22,.6,10),0xa8583a,j*.61,2.4,0);stack.drum(j*.61,2.68,0,.2,.08,0xa8583a,10)}
stack.rod([.8,2,.3],[.8,4.2,.3],.025,iron);for(let k=0;k<4;k++)stack.rod([.35,3.4+k*.22,.3],[1.25,3.4+k*.22,.3],.014,iron)
// Long glazed rooflight.
light.box(0,.2,0,5.2,.4,2.6,stone)
for(const s of [-1,1]){
 light.add(new T.BoxGeometry(5,.05,1.55).rotateX(s*.62),0x46717d,0,.82,s*.6)
 for(let j=-4;j<=4;j++)light.add(new T.BoxGeometry(.06,.08,1.6).rotateX(s*.62),zinc,j*.61,.84,s*.6)
 light.box(s*2.5,.62,0,.05,.5,1.6,0x46717d)
}
light.box(0,1.29,0,5.1,.08,.14,zinc)
garden.box(0,.27,0,5,.54,2,0x725440);garden.box(0,.52,0,4.8,.06,1.8,0x3a2a1c)
garden.box(0,1.1,-.95,5,1.3,.05,0x825639);for(let k=-2;k<=2;k++)garden.box(k*1.2,1.1,-.9,.08,1.3,.08,0x725440)
// Stair house with a door and a lead roof.
hut.box(0,1.35,0,4.4,2.7,3.4,brick);hut.box(0,2.76,0,4.9,.14,3.9,zinc);hut.box(0,2.62,0,4.6,.16,3.6,stone)
hut.box(.9,1.05,1.71,.95,2.1,.06,0x425a64);hut.box(.9,2.2,1.78,1.3,.1,.3,stone);hut.box(-1.1,1.6,1.71,1,.8,.05,0x46717d)
for(const y of [1.2,1.6,2])hut.box(-1.1,y,1.75,1.1,.05,.05,0xe8dfc3)
hut.drum(-1.3,3.2,-.6,.7,.9,zinc,16);hut.drum(1.2,3.15,.4,.1,.8,iron,8)
const kits=[vent,stack,light,garden,hut],sets:number[][][]=kits.map(()=>[])
const size=[[3,1.34,2],[2,2.7,1],[5.2,1.3,2.6],[5,1.7,2],[4.6,2.8,3.6]]
export const beds:number[][]=[]
for(const {x,h,z,kind} of blocks){
 if(x===C.points[0][0]&&z===C.points[0][2])continue
 for(let j=0;j<6;j++){
 const id=j>3?(j===4?4:(kind+x/60+z)%2?2:0):kind>=4&&kind<8&&j<2?1:(kind+j+(x+z)/60)%4
 const X=j===4?x-1.5:j===5?x+3.5:x+(j%2?1:-1)*(7+kind%5),Z=j===4?z-1-kind%3:j===5?z+6:z+(j<2?-9:9)+Math.sin(x*z+j)*3
 sets[id].push([X,h,Z]);if(id===3)beds.push([X,h+.35,Z])
 const [w,y,d]=size[id]
 solids.unshift({x:X,z:Z,w:w/2,d:d/2,h:h+y,base:h,round:false})
 }
}
kits.forEach((k,i)=>instances(k,sets[i],true,false,[190,260,230,170,320][i]))
