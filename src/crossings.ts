import * as T from 'three'
import {Assembly} from './assembly'
import {C} from './config'
import {movers,river,scene,solid,walls} from './world'
const iron=0x343d44,stone=0xb5ab98,brick=0x84523d,copper=0x546359,brass=0xb18d51,glass=0x46717d,cream=0xe8dfc3,red=0xa42b24

// ---- the big river bridge: two stone gate towers with copper roofs, joined high up by two glazed walkways
{
 const a=new Assembly(),x=480,z=river(x),h=8
 for(const s of [-1,1]){
  const Z=z+s*16
  a.box(x,1.1,Z,26,3.4,11,0x817666);a.box(x,2.9,Z,27,.4,12,stone);solid(x,Z,13.5,6,3.1)
  for(const k of [-1,1]){
   const X=x+k*9.6
   a.box(X,14,Z,4.2,22.4,7,brick);solid(X,Z,2.1,3.5,46)
   for(const q of [-1,1])for(const j of [-1,1])a.box(X+j*2.05,24,Z+q*3.45,.75,42,.75,stone)
   for(const y of [6,11,17,25,31,38.5])a.box(X,y,Z,4.7,.42,7.5,stone)
   for(const y of [13.8,20.6])for(const q of [-1,1]){a.box(X,y,Z+q*3.53,1.5,3.6,.1,glass);a.box(X,y,Z+q*3.58,.12,3.6,.1,cream);a.box(X,y+1.9,Z+q*3.58,2,.3,.24,stone);a.box(X+k*2.13,y,Z+q*1.6,.1,3.4,1.2,glass)}
  }
  // The gate: the road goes through under a stepped arch.
  a.box(x,32,Z,23.4,13.6,7,brick);solid(x,Z,11.7,3.5,46,25.2)
  for(const [w,y] of [[14.8,24.6],[12.4,23.8]])a.box(x,y+.4,Z,w,.8,6.6,stone)
  for(const k of [-1,1]){a.box(x+k*6.6,22.9,Z,1.8,1.6,6.4,stone);a.box(x+k*7.2,21.4,Z,.8,1.8,6.2,stone)}
  for(const q of [-1,1]){
   for(let k=-2;k<=2;k++){a.box(x+k*2.5,34.6,Z+q*3.53,1.25,5.2,.1,glass);a.box(x+k*2.5,34.6,Z+q*3.58,.1,5.2,.1,cream);a.box(x+k*2.5,37.4,Z+q*3.6,1.7,.32,.26,stone)}
   a.box(x,28.8,Z+q*3.58,13,1.3,.16,stone);a.box(x,28.8,Z+q*3.68,11.6,.5,.06,brass)
   a.add(new T.CylinderGeometry(1.9,1.9,.3,28).rotateX(Math.PI/2),cream,x,42,Z+q*3.7);a.add(new T.TorusGeometry(1.9,.16,6,28),brass,x,42,Z+q*3.86)
   a.box(x,42.7,Z+q*3.9,.16,1.3,.08,iron);a.box(x+.5,42,Z+q*3.9,1,.16,.08,iron)
  }
  a.box(x,39,Z,24.2,.5,7.8,stone);a.box(x,42.4,Z,23.4,6.6,7,brick);a.box(x,46,Z,25,.6,8.6,stone);solid(x,Z,12.5,4.3,46.3,45.6)
  // Steep main roof and four corner turrets.
  a.add(new T.CylinderGeometry(1.4,9.4,9,4,1).rotateY(Math.PI/4).scale(1.35,1,.46),copper,x,50.7,Z);a.box(x,55.3,Z,3,.3,1.3,brass);a.drum(x,57,Z,.09,3.2,brass,8);a.add(new T.SphereGeometry(.34,12,8),brass,x,58.6,Z)
  for(const k of [-1,1])for(const q of [-1,1]){
   const X=x+k*11.2,Q=Z+q*3
   a.drum(X,46.8,Q,1.25,5.4,stone,12);a.drum(X,49.6,Q,1.45,.3,cream,12);a.add(new T.ConeGeometry(1.42,5,12),copper,X,52.2,Q);a.add(new T.SphereGeometry(.18,8,6),brass,X,54.8,Q)
  }
  // Chains from the towers down to the banks, with hangers to the road.
  for(const k of [-1,1]){
   const X=x+k*7.75,at=(n:number)=>[X,h+1.2+20*(1-n)**2,Z+s*(3.5+n*23.3)]
   for(let i=0;i<10;i++){const p=at(i/10),q=at((i+1)/10);a.rod(p,q,.26,copper);if(i)a.rod(p,[X,h-.4,p[2]],.07,iron)}
   a.box(X,h+1.4,z+s*42.4,1.6,4.4,2,stone);a.add(new T.ConeGeometry(1.25,1.3,4).rotateY(Math.PI/4),copper,X,h+4.2,z+s*42.4);solid(X,z+s*42.4,.8,1,h+3.6)
  }
 }
 for(const k of [-1,1]){
  const X=x+k*7
  a.box(X,33,z,3,.4,25.2,stone);a.box(X,36.6,z,3.3,.35,25.2,copper);solid(X,z,1.6,12.6,36.8,32.8)
  for(const j of [-1,1]){a.box(X+j*1.45,34.8,z,.06,3,25,glass);for(let i=-12;i<=12;i+=2){a.box(X+j*1.5,34.8,z+i,.16,3.3,.2,cream);if(i<12)a.rod([X+j*1.55,33.2,z+i],[X+j*1.55,36.4,z+i+2],.07,cream)}}
 }
 // Lamps along the road.
 for(let i=-38;i<=38;i+=9.5)for(const k of [-1,1])if(Math.abs(Math.abs(i)-16)>5){a.drum(x+k*6.9,h+2.2,z+i,.07,3.6,iron,7);a.add(new T.SphereGeometry(.24,10,8),0xffdc97,x+k*6.9,h+4.1,z+i)}
 const m=a.build();scene.add(m);walls.push(m)
}

// ---- cable car: two end stations, a tower in the middle and four cabins that really travel
const L=C.cable
/** Height of the cable: a slack curve from the station to the tower and down again. */
const cableY=(z:number)=>{const north=z<L.mid,end=north?L.from:L.to,low=L.low[north?0:1],n=(z-end)/(L.mid-end);return low+(L.top-low)*n-9*n*(1-n)*(north?1:.45)}
{
 const a=new Assembly()
 for(const s of [-1,1])for(let i=0;i<40;i++){const A=L.from+(L.to-L.from)*i/40,B=L.from+(L.to-L.from)*(i+1)/40;a.rod([L.x+s*L.side,cableY(A),A],[L.x+s*L.side,cableY(B),B],.09,iron)}
 a.box(L.x,L.top+.5,L.mid,13.6,.6,1.1,iron);for(const s of [-1,1]){a.rod([L.x+s*1.9,L.top-4.5,L.mid],[L.x+s*L.side,L.top+.3,L.mid],.18,iron);for(const q of [-1.2,0,1.2])a.add(new T.CylinderGeometry(.42,.42,.2,14).rotateZ(Math.PI/2),brass,L.x+s*L.side,L.top-.3,L.mid+q)}
 ;[L.from,L.to].forEach((z,i)=>{
  const s=i?1:-1,y=L.low[i],f=y-4.7,Z=z+s*3 // the platform is where the cabin floor stops
  a.box(L.x,f/2,Z+s*1.5,5,f,5,brick);solid(L.x,Z+s*1.5,2.5,2.5,f)
  for(const k of [-1,1])for(const q of [-1,1]){a.box(L.x+k*8.4,f/2,Z+q*3.6,.7,f,.7,iron);a.rod([L.x+k*8.4,f-7,Z+q*3.6],[L.x+k*2.5,f-.6,Z+q*2],.2,iron)}
  for(let k=5;k<f-2;k+=7)a.box(L.x,k,Z+s*1.5,5.5,.4,5.5,stone)
  a.box(L.x,f-.3,Z,18.4,.6,9,stone);a.box(L.x,f-.75,Z,17.6,.4,8.2,iron);solid(L.x,Z,9.2,4.5,f,f-.95)
  for(const k of [-1,1])for(let q=-3.8;q<=4;q+=1.9)a.box(L.x+k*9,f+.55,Z+q,.06,1.1,.06,iron)
  for(const k of [-1,1])a.box(L.x+k*9,f+1.1,Z,.08,.08,8.8,brass)
  a.box(L.x,f+1.1,Z+s*4.4,18,.08,.08,brass);for(let k=-8;k<=8;k+=2)a.box(L.x+k,f+.55,Z+s*4.4,.06,1.1,.06,iron)
  // Roof with the big turning wheels under it.
  for(const k of [-1,1])for(const q of [-1,1])a.box(L.x+k*2.6,f+3.4,Z+q*3.4,.4,6.8,.4,iron)
  a.box(L.x,f+6.9,Z,17.5,.35,9.4,copper);a.box(L.x,f+7.2,Z,12,.3,6.4,glass);a.box(L.x,f+6.6,Z,17.7,.3,9.6,cream);solid(L.x,Z,8.8,4.75,f+7.3,f+6.5)
  for(const k of [-1,1]){a.add(new T.TorusGeometry(1.7,.2,8,26),red,L.x+k*L.side,y+.4,Z+1.8*s);a.drum(L.x+k*L.side,y+1.6,Z+1.8*s,.14,1.6,iron,8)}
  a.box(L.x,f+2,Z+s*1.4,3.6,4,3,glass);a.box(L.x,f+4.1,Z+s*1.4,3.9,.25,3.3,cream);solid(L.x,Z+s*1.4,1.8,1.5,f+4.2,f)
 })
 const m=a.build();scene.add(m);walls.push(m)
}
const kit=new Assembly()
{
 const side=[[-2.1,-4.5],[2.1,-4.5],[2.4,-3.5],[2.25,-1.8],[1.8,-1.45],[-1.8,-1.45],[-2.25,-1.8],[-2.4,-3.5]]
 kit.hull(side,4,glass,.25);kit.hull([[-2.14,-4.55],[2.14,-4.55],[2.44,-3.5],[-2.44,-3.5]],4.12,cream,.1);kit.hull([[-2.24,-1.85],[2.24,-1.85],[1.85,-1.38],[-1.85,-1.38]],4.12,red,.1)
 for(const s of [-1,1]){for(const x of [-2.2,-.7,.7,2.2])kit.box(x,-2.7,s*2.03,.1,1.7,.08,cream);kit.box(s*2.36,-2.7,0,.08,1.7,.1,cream);kit.box(0,-3.62,s*2.07,4.7,.1,.06,brass)}
 kit.rod([0,-1.4,0],[0,.05,0],.12,iron);kit.box(0,.12,0,.3,.36,1.7,iron);for(const z of [-.6,.6])kit.add(new T.CylinderGeometry(.2,.2,.24,12).rotateZ(Math.PI/2),brass,0,.2,z)
}
const cabin=kit.build(),cabins=new T.InstancedMesh(cabin.geometry,cabin.material,4),spot=new T.Matrix4()
cabins.castShadow=true;cabins.frustumCulled=false;scene.add(cabins)
for(let i=0;i<4;i++)movers.push({x:L.x+(i<2?-1:1)*L.side,z:0,w:2.3,d:2.05,h:0,base:0,round:false,vz:0})
/** Cabins go there and back and wait at both ends. */
export function runCabins(time:number){
 movers.forEach((m,i)=>{
  const n=((time/L.trip+i*.5+(i>1?.25:0))%1+1)%1,there=n<.5?n*2:2-n*2,go=T.MathUtils.smootherstep(there,L.rest/2,1-L.rest/2),z=L.from+(L.to-L.from)*go,y=cableY(z)
  m.vz=m.h?z-m.z:0;m.z=z;m.h=y-1.32;m.base=y-4.6
  cabins.setMatrixAt(i,spot.makeTranslation(m.x,y,z))
 })
 cabins.instanceMatrix.needsUpdate=true
}
runCabins(0)
