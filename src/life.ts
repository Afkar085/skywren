import * as T from 'three'
import {Assembly} from './assembly'
import {scene,river,blocks,solids} from './world'
import {lit} from './light'
import {instances,planted,squares,beds} from './streets'
import {C} from './config'
const road=0x292d33
// ---- plants: a trunk with branches, and a crown of cut-out leaf cards that catch the low sun
function leafPicture(){
 const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d')!;let seed=11
 const r=()=>(seed=(seed*16807)%2147483647)/2147483647
 g.fillStyle='rgba(74,92,38,.004)';g.fillRect(0,0,256,256)
 for(let i=0;i<150;i++){
  const a=r()*6.28,d=Math.sqrt(r())*112,x=128+Math.cos(a)*d,y=128+Math.sin(a)*d,l=17+r()*17,w=5.5+r()*4,k=.5+r()*.55
  g.save();g.translate(x,y);g.rotate(r()*6.28);g.fillStyle=`rgb(${148*k},${164*k},${72*k})`
  g.beginPath();g.moveTo(0,l*.5);g.quadraticCurveTo(w*1.5,0,0,-l*.6);g.quadraticCurveTo(-w*1.5,0,0,l*.5);g.fill();g.restore()
 }
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
const leaf=lit(new T.MeshLambertMaterial({map:leafPicture(),vertexColors:true,side:T.DoubleSide,alphaTest:.4,alphaToCoverage:true}),'leaf',s=>{
 // Leaves are lit as a round crown, let the sun through, and keep their density when they get small.
 s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
  {vec2 t=vMapUv*256.;float far=log2(max(1.,length(fwidth(t))));diffuseColor.a=clamp(diffuseColor.a*(1.+far*.3),0.,1.);}`)
  .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
  reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.05,.85,.30)*townSun(vTown,vec3(0.,1.,0.))*(.35+.65*max(0.,dot(normalize(vTown-cameraPosition),SUN)));`)
  .replace('float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;','float faceDirection = 1.0;')
})
leaf.onBeforeCompile=(old=>(s,r)=>{s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;');old.call(leaf,s,r)})(leaf.onBeforeCompile)
/** A crown of leaf cards spread over balls [x,y,z,radius]. */
function crown(balls:number[][],cards:number,wide:number,tint:number){
 const pos:number[]=[],nor:number[]=[],uv:number[]=[],col:number[]=[],index:number[]=[],q=new T.Quaternion(),v=new T.Vector3(),n=new T.Vector3(),c=new T.Color()
 let seed=tint;const r=()=>(seed=(seed*16807)%2147483647)/2147483647
 for(const [x,y,z,R] of balls)for(let i=0;i<cards;i++){
  n.set(r()-.5,(r()-.42),r()-.5).normalize();const d=R*(.55+.45*r()),k=pos.length/3
  q.setFromUnitVectors(new T.Vector3(0,0,1),v.copy(n).add(new T.Vector3(r()-.5,r()-.5,r()-.5).multiplyScalar(1.5)).normalize())
  const w=wide*(.75+.5*r())*.5,centre=n.clone().multiplyScalar(d).add(new T.Vector3(x,y,z)),shade=.42+.58*Math.min(1,Math.max(0,(centre.y-balls[0][1]+R*1.5)/(R*2.6)))*(.7+.3*d/R)
  c.setHex(tint).multiplyScalar(shade*(.85+.3*r()))
  for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){v.set(a*w,b*w,0).applyQuaternion(q).add(centre);pos.push(...v.toArray());v.sub(new T.Vector3(x*.5,y-.6,z*.5)).normalize();nor.push(...v.toArray());uv.push((a+1)/2,(b+1)/2);col.push(c.r,c.g,c.b)}
  index.push(k,k+1,k+2,k,k+2,k+3)
 }
 const g=new T.BufferGeometry().setIndex(index)
 for(const [name,data,size] of [['position',pos,3],['normal',nor,3],['uv',uv,2],['color',col,3]] as const)g.setAttribute(name,new T.Float32BufferAttribute(data,size))
 return g
}
const plane=new Assembly(),young=new Assembly(),big:number[][]=[],small:number[][]=[],walkers:number[][]=[]
const boughs=[[0,7.2,0,2.4],[1.9,5.9,.6,1.7],[-1.7,6.1,1.1,1.8],[.3,6,-2,1.8],[-.7,5.3,-.4,1.8]]
plane.add(new T.CylinderGeometry(.16,.3,4.6,8),0x6b5c48,0,2.3,0)
for(const [x,y,z] of boughs)plane.rod([0,3.6,0],[x*.85,y-.5,z*.85],.075,0x5f503d)
young.add(new T.CylinderGeometry(.07,.12,2.6,7),0x5f503d,0,1.3,0);young.rod([0,2.2,0],[.5,3.4,.2],.04,0x5f503d);young.rod([0,2.2,0],[-.4,3.5,-.3],.04,0x5f503d)
for(let i=0;i<52;i++)big.push([390+49*Math.sin(i*3.2),0,540+54*Math.sin(i*9),i,.85+.35*Math.abs(Math.sin(i*5.1))])
for(const [x,,z] of squares)for(const [a,b] of [[-10,-11],[11,-9],[-11,10],[9,11],[12,1.5]])if(!C.points.some(([X,,Z])=>Math.hypot(X-x-a,Z-z-b)<(X===300?30:9)))big.push([x+a,0,z+b,x+a*z,.8+.3*Math.abs(Math.sin(x+b))])
for(const {x,z} of blocks)for(const s of [-1,1]){
 if((x+z*3)%7<4)small.push([x+20.7*s,0,z-4*s,x*z,.9+.2*Math.sin(x)])
 for(let k=0;k<2;k++)walkers.push([x+(19.4+k*.8)*s,0,z+Math.sin(x*z+k*3)*14,x+z*s+k])
}
const greens=[0x9aa850,0x7f9544]
instances(plane,big.map(([x,y,z,r])=>[x,y,z,r]),true,true,230)
greens.forEach((g,k)=>planted(crown(boughs,22,1.75,g),leaf,big.filter((_,i)=>i%2===k),true))
instances(young,small.map(([x,y,z,r])=>[x,y,z,r]),true,true,110)
planted(crown([[0,3.9,0,1.15],[.3,3.2,.2,.9]],20,1.15,0x93a54c),leaf,small,true,260)
planted(crown([[-1.6,.5,0,.55],[-.5,.6,0,.6],[.6,.5,0,.55],[1.7,.6,0,.6]],14,.7,0x7d9142),leaf,beds,false,190)
// ---- people: coat, legs, head and hair, three kinds
for(let k=0;k<3;k++){
 const person=new Assembly(),coat=[0x3a4252,0x7a4a34,0x565a4c][k],skin=[0xc38b69,0x8a5a3f,0xd9a883][k]
 person.add(new T.CylinderGeometry(.17,.25,.74,9),coat,0,1.12,0);person.add(new T.SphereGeometry(.185,9,6),coat,0,1.46,0)
 person.drum(0,1.57,0,.055,.12,skin,7);person.add(new T.SphereGeometry(.105,10,8),skin,0,1.71,-.01);person.add(new T.SphereGeometry(.118,10,6,0,6.3,0,1.7),k===1?0x1d1713:0x3b2a1e,0,1.735,.015)
 for(const s of [-1,1]){
  person.add(new T.CylinderGeometry(.075,.06,.78,7).rotateX(s*.24),0x23262c,s*.1,.4,s*-.09);person.box(s*.1,.05,s*-.2-.04,.1,.09,.25,0x1a1716)
  person.add(new T.CylinderGeometry(.055,.045,.62,6).rotateX(-s*.2),coat,s*.25,1.15,s*.04);person.add(new T.SphereGeometry(.05,6,5),skin,s*.25,.83,s*.1)
 }
 instances(person,walkers.filter((_,i)=>i%3===k),true,false,85)
}
// ---- traffic
const tyre=0x15161a,dark=0x385564
const hull=(a:Assembly,outline:number[][],width:number,colour:number,round=.09)=>a.hull(outline,width,colour,round)
function wheels(a:Assembly,at:number[],r:number,width:number){
 for(const x of at)for(const s of [-1,1]){
  a.add(new T.CylinderGeometry(r,r,.24,16).rotateX(Math.PI/2),tyre,x,r,s*(width/2-.1));a.add(new T.CylinderGeometry(r*.6,r*.6,.05,10).rotateX(Math.PI/2),0x81898a,x,r,s*(width/2+.03))
 }
}
/** A smooth shell through cross sections. Every section is [x, ...[height, half width]] from the sill to the middle of the top. */
function shell(a:Assembly,sections:[number,...number[][]][],colour:number){
 const pos:number[]=[],index:number[]=[],n=(sections[0].length-1)*2
 for(const [x,...ring] of sections)for(let i=0;i<n;i++){const k=i<n/2?i:n-1-i,[y,w]=ring[k] as number[];pos.push(x,y,i<n/2?w:-w)}
 for(let j=0;j<sections.length-1;j++)for(let i=0;i<n-1;i++){const p=j*n+i;index.push(p,p+n,p+1,p+1,p+n,p+n+1)}
 for(const j of [0,sections.length-1])for(let i=1;i<n-1;i++)index.push(j*n,...(j?[j*n+i+1,j*n+i]:[j*n+i,j*n+i+1]))
 const g=new T.BufferGeometry().setIndex(index).setAttribute('position',new T.Float32BufferAttribute(pos,3)).setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pos.length/3*2),2))
 g.computeVertexNormals();a.add(g,colour,0,0,0)
}
/** `tall` makes it a black cab: upright, higher, with a lamp on the roof. */
function car(colour:number,tall=0){
 const a=new Assembly(),cab=tall>0,h=cab?1.78:1.45,belt=cab?1.02:.92,W=.9
 // Lower body: narrow at the sill, widest at the wheels, tucked in under the windows. Bonnet and boot curve down.
 const body=(x:number,w:number,top:number,low=.3):[number,...number[][]]=>[x,[low,w*.9],[low+.1,w*.985],[.62,w],[Math.min(top-.05,.8),w*.975],[top,w*.86],[top+.035,w*.4]]
 shell(a,[body(-2.16,.66,.78,.42),body(-2.08,.8,cab?.96:.9,.34),body(-1.75,.87,belt),body(-1.1,W,belt+.02),body(0,W,belt+.01),body(.85,W,belt-.01),body(1.4,.885,cab?.95:.85),body(1.86,.83,cab?.88:.77,.33),body(2.1,.7,.66,.38),body(2.17,.55,.58,.42)],colour)
 // Windows all round, then the roof, then the pillars.
 const glass=(x:number,w:number,y:number):[number,...number[][]]=>[x,[belt-.04,w],[belt+(y-belt)*.5,w-.05],[y-.03,w-.13],[y,w-.22],[y+.01,(w-.22)*.4]],back=cab?-1.8:-1.72
 shell(a,[glass(back,.68,belt+.06),glass(back+(cab?.16:.42),.77,h-.09),glass(-.5,.8,h-.03),glass(.1,.79,h-.05),glass(cab?.55:.4,.77,h-.13),glass(cab?1.02:1.12,.7,belt+.05)],dark)
 const roof=(x:number,w:number,y:number):[number,...number[][]]=>[x,[y-.05,w],[y,w-.05],[y+.03,w*.45]]
 shell(a,[roof(back+(cab?.14:.4),.58,h-.09),roof(-.5,.63,h),roof(.1,.61,h-.02),roof(cab?.5:.36,.57,h-.1)],colour)
 for(const s of [-1,1]){
  for(const [x,X] of [[cab?.5:.36,cab?1:1.08],[-.38,-.36],[back+(cab?.18:.45),back+.03]])a.rod([X,belt,s*(x<-1?.7:.755)],[x,h-.08,s*(x<-1?.6:.635)],.035,colour)
  a.box(-.36,belt+.01,s*.8,2.3,.03,.03,0x81898a)
  for(const x of [1.32,-1.3]){a.add(new T.CylinderGeometry(.41,.41,.1,22).rotateX(Math.PI/2),0x15161a,x,.36,s*.86);a.add(new T.TorusGeometry(.42,.035,6,22,Math.PI),colour,x,.36,s*.9)}
  for(const x of [-.4,.52])a.box(x,.8,s*.905,.17,.03,.03,0x81898a)
  for(const x of [-.95,.02,.95])a.box(x,.66,s*.893,.012,.5,.02,0x1a1b1e)
  a.add(new T.SphereGeometry(.1,10,7).scale(.7,.75,1.15),colour,.86,belt+.1,s*.98)
  a.add(new T.SphereGeometry(.15,12,8).scale(.55,.6,1.25),0xfff0cf,2.04,.66,s*.52);a.add(new T.SphereGeometry(.13,10,7).scale(.4,.7,1.5),0xc21a12,-2.1,.76,s*.56)
 }
 a.box(2.15,.5,0,.06,.15,.8,0x1a1b1e);for(let k=-2;k<=2;k++)a.box(2.185,.5,k*.15,.02,.13,.025,0x81898a)
 a.box(2.17,.38,0,.03,.1,.44,0xe8e6d8);a.box(-2.18,.55,0,.03,.1,.44,0xd9b23a);a.box(0,.3,0,3.6,.12,1.5,0x15161a)
 for(const x of [1.32,-1.3])for(const s of [-1,1]){
  a.add(new T.CylinderGeometry(.33,.33,.22,22).rotateX(Math.PI/2),tyre,x,.33,s*.82);a.add(new T.CylinderGeometry(.215,.215,.03,18).rotateX(Math.PI/2),0x3a3d42,x,.33,s*.935)
  for(let k=0;k<5;k++){const q=k*Math.PI*2/5;a.box(x+Math.cos(q)*.11,.33+Math.sin(q)*.11,s*.95,.2,.045,.02,0x81898a,q)}
 }
 if(cab){a.box(.32,h+.07,0,.16,.12,.42,0xf0a030);a.box(.32,h+.015,0,.2,.03,.48,0x1a1b1e)}
 return a
}
function bus(colour:number){
 const a=new Assembly()
 hull(a,[[-5,.45],[5,.45],[5.08,2.2],[4.95,4.2],[4.8,4.36],[-4.9,4.36],[-5.05,4.2]],2.4,colour,.12)
 for(const s of [-1,1]){
  for(let j=0;j<7;j++){a.box(-4.1+j*1.27,1.72,s*1.2,1.14,.92,.06,dark);a.box(-4.1+j*1.27,3.42,s*1.2,1.14,.86,.06,dark)}
  a.box(4.45,1.5,s*1.21,.72,1.9,.05,dark);a.box(4.45,3.42,s*1.2,.8,.86,.06,dark)
  a.box(0,2.52,s*1.215,9.6,.05,.03,0xe8dfc3);a.box(-1.2,2.75,s*1.215,4.6,.38,.03,0xe8dfc3)
  a.box(5.12,.85,s*.85,.08,.2,.34,0xfff0cf);a.box(-5.1,.95,s*.95,.08,.3,.16,0xc21a12)
 }
 a.box(5.13,1.75,0,.06,1.2,2.1,dark);a.box(5.08,3.42,0,.08,.86,2.1,dark);a.box(5.13,2.62,0,.05,.34,1.5,0x1a1b1e);a.box(5.16,2.62,.1,.02,.18,.9,0xffb84a);a.box(-5.1,3.42,0,.06,.86,1.9,dark)
 wheels(a,[3.1,-2.9],.5,2.4);return a
}
const fleet=[bus(0xb61c1f),car(0x32465a),car(0xbcb7ac),car(0x17181b,.16),car(0x712f27),car(0x425a64)].map(kit=>{
 const body=kit.build(),o=new T.InstancedMesh(body.geometry,body.material,10);scene.add(o);return o
})
/** Far cars: the same outline with few faces. The bus is simple enough already. */
function farCar(colour:number,tall=0){
 const a=new Assembly(),h=tall?1.78:1.45
 a.box(0,.62,0,4.25,.6,1.76,colour);a.box(-.4,(h+.9)/2,0,2.3,h-.92,1.4,dark);a.box(-.45,h,0,1.7,.05,1.24,colour);for(const x of [1.32,-1.3])a.box(x,.33,0,.6,.6,1.84,tyre)
 a.box(2.13,.66,0,.05,.14,1.3,0xfff0cf);a.box(-2.13,.76,0,.05,.12,1.3,0xc21a12);return a
}
const farFleet=[null,farCar(0x32465a),farCar(0xbcb7ac),farCar(0x17181b,.16),farCar(0x712f27),farCar(0x425a64)].map(kit=>{
 if(!kit)return null
 const body=kit.build(),o=new T.InstancedMesh(body.geometry,body.material,10);o.castShadow=o.frustumCulled=false;scene.add(o);return o
})
const rail=new Assembly()
for(let j=0;j<65;j++){
 const x=j*12
 rail.box(x,4.95,720,12,.75,6,0x7f5342);rail.box(x,5.35,720,12,.1,5.3,0x5d554b)
 for(const s of [-1,1]){rail.box(x,5.65,720+s*2.85,12,.7,.3,0xb5ab98);rail.box(x,5.47,720+s*.72,12,.12,.08,0x81898a)}
 for(let k=-5;k<=5;k+=1.25)rail.box(x+k,5.41,720,.26,.06,2.5,0x3b3129)
 rail.box(x,2.4,720,2,4.8,5,0x894c36)
 solids.push({x,z:720,w:1,d:2.5,h:4.6,round:false},{x,z:720,w:6,d:2.65,h:5.4,base:4.55,round:false})
 for(const k of [-1,1])solids.push({x,z:720+k*2.85,w:6,d:.15,h:6,base:4.55,round:false})
 for(let k=0;k<8;k++){
 const t=(k+.5)*Math.PI/8
 rail.box(x+6+5*Math.cos(t),.3+4*Math.sin(t),720,2.12,.75,5,0x7f5342,t-Math.PI/2)
 }}
scene.add(rail.build(false))
const wagon=new Assembly()
hull(wagon,[[-4.95,.55],[4.95,.55],[5,2.9],[4.8,3.5],[-4.8,3.5],[-5,2.9]],2.7,0xe3ddd1,.18)
for(const s of [-1,1]){
 wagon.box(0,2.2,s*1.36,9.2,1.05,.05,dark);wagon.box(0,1.15,s*1.37,9.7,.35,.04,0xef9c33)
 for(const x of [-2.6,2.6]){wagon.box(x,1.75,s*1.385,1.3,2.1,.04,0xef9c33);for(const k of [-1,1])wagon.box(x+k*.31,2.15,s*1.41,.5,.95,.03,dark)}
 for(const x of [-3.4,3.4])wagon.box(x,.4,s*.8,2.1,.5,.3,0x292d33)
}
wagon.box(0,3.6,0,2.4,.24,1.6,0x81898a)
const train=wagon.build()
const cars=new T.InstancedMesh(train.geometry,train.material,7);scene.add(cars)
const matrix=new T.Matrix4()
export function animateTraffic(t:number,eye:T.Vector3){
 fleet.forEach((o,i)=>{
 const plain=farFleet[i];let near=0,far=0
 for(let j=0;j<10;j++){
 const x=(t*C.traffic[i]+j*129+i*175)%C.size,z=60*(j+1)-3.4
 const draw=Math.abs(z-river(x))>34&&Math.abs(x-300)>20&&Math.hypot(x-390,z-540)>84 // no road through the river, the workshop or the park
 if(!draw)continue
 matrix.makeTranslation(x,0,z)
 if(plain&&Math.hypot(x-eye.x,eye.y,z-eye.z)>C.farCar)plain.setMatrixAt(far++,matrix);else o.setMatrixAt(near++,matrix)
 }
 o.count=near;o.visible=near>0;if(plain){plain.count=far;plain.visible=far>0;plain.instanceMatrix.needsUpdate=true}
 o.castShadow=false;o.frustumCulled=false;o.instanceMatrix.needsUpdate=true})
 for(let j=0;j<7;j++)cars.setMatrixAt(j,matrix.makeTranslation((t*C.train+430)%900-j*10.3,5.3,720))
 cars.frustumCulled=false;cars.instanceMatrix.needsUpdate=true
}