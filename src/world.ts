import * as T from 'three'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'
import {C,L} from './config'
import {toSun,town,bakeShade,matchSky,lit} from './light'
import {facadeMaterial,skylineMaterial} from './facade'
import {groundMaterial} from './ground'
export const scene=new T.Scene(), V=T.Vector3
scene.fog=new T.FogExp2(L.fog,L.haze)
const sun=new T.DirectionalLight(L.sunColor,L.sun)
sun.castShadow=true;sun.shadow.mapSize.setScalar(L.shadow);sun.shadow.bias=L.bias;sun.shadow.normalBias=L.normal
Object.assign(sun.shadow.camera,{left:-L.reach,right:L.reach,top:L.reach,bottom:-L.reach,near:1,far:L.depth})
scene.add(sun,sun.target,new T.HemisphereLight(L.skyLight,L.bounce,L.ambient))
export const setShadows=(on:boolean)=>{sun.shadow.autoUpdate=on;sun.shadow.intensity=on?1:0}
/** The one sun light and its shadow travel with her. */
export function followSun(at:T.Vector3){sun.target.position.copy(at);sun.position.copy(at).addScaledVector(toSun,L.depth*.6)}
export async function loadSky(){
 const sky=await new HDRLoader().loadAsync(import.meta.env.BASE_URL+'suit/sky.hdr');sky.mapping=T.EquirectangularReflectionMapping;matchSky(sky)
 scene.environment=scene.background=sky;scene.environmentIntensity=L.env
 scene.backgroundRotation.y=scene.environmentRotation.y=L.skyTurn
}
export function mesh(g:T.BufferGeometry,color:number,x=0,y=0,z=0){
 const m=new T.Mesh(g,lit(new T.MeshStandardMaterial({color})));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;scene.add(m);return m
}
export type Solid={x:number,z:number,w:number,d:number,h:number,round:boolean,base?:number}
export const solids:Solid[]=[]
export const walls:T.Mesh[]=[],blocks:{x:number,z:number,h:number,kind:number}[]=[]
export function block(x:number,z:number,w:number,d:number,h:number,color:number,round=false,kind=-1){
 solids.push({x,z,w:w/2,d:d/2,h,round})
 const o=mesh(round?new T.CylinderGeometry(w/2,w/2,h,32):new T.BoxGeometry(w,h,d),color,x,h/2,z)
 walls.push(o)
 if(kind>=0){blocks.push({x,z,h,kind});o.visible=false}
 return o
}
export function river(x:number){
 const i=Math.min(C.river.length-2,Math.max(0,Math.floor(x/150))),[a,b]=C.river[i],[d,e]=C.river[i+1]
 return b+(e-b)*(x-a)/(d-a)
}
for(let x=30;x<C.size;x+=60)for(let z=30;z<C.size;z+=60){
 const bank=Math.abs(z-river(x)),park=Math.hypot(x-390,z-540)<78
 if(bank<56||park||C.points.some(([a,,b])=>Math.hypot(x-a,z-b)<49))continue
 const kind=(bank<124||z>610?0:x<280?4:x>420?8:0)+Math.floor((Math.sin(x*17+z)*.499+.5)*4)
 block(x,z,36,36,3.2*L.floors[kind],0x93999e,false,kind)
}
C.points.forEach(([x,h,z],i)=>{
 const w=[36,9,12,4.4,10,4,7,12][i]
 // The footbridge has two pillars with a way through. The water tank stands on a narrower shaft.
 if(i===1){for(const s of [-1,1]){block(x+s*4,z,1.1,2,h,0xaba398).visible=false;solids.push({x:x+s*4,z,w:1.1,d:1.7,h:3.3,round:false})}return}
 block(x,z,w,w,i===4?h-6:h,0xaba398,i===3||i===4,i?-1:12).visible=false
})
/** A solid box: middle, half width, half depth, top and underside. */
export const solid=(x:number,z:number,w:number,d:number,h:number,base?:number)=>{const s:Solid={x,z,w,d,h,base,round:false};solids.push(s);return s}
/** Solid things that travel. `vz` is how far they moved in the last step, so she can ride on them. */
export const movers:(Solid&{vz:number})[]=[]
import {KTX2Loader} from 'three/addons/loaders/KTX2Loader.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
// Low skyline on the same street grid carries the view beyond the soft boundary.
const outside:{x:number,z:number,w:number,d:number,h:number}[]=[]
for(let i=-10;i<23;i++)for(let j=-10;j<23;j++){
 const x=i*60+30,z=j*60+30
 if(x>0&&z>0&&x<C.size&&z<C.size||Math.abs(z-river(x))<58)continue
 const far=Math.hypot(x-C.size/2,z-C.size/2)/900
 outside.push({x,z,w:18,d:18,h:3.2*Math.round(4+4*Math.sin(x*.7+z*3)**2+3*Math.cos(i*j)**2+(Math.sin(i*7.3+j*3.1)>.93?14:0)*far)+.7})
}
const skyline=new T.InstancedMesh(new T.BoxGeometry(1,1,1),skylineMaterial(),outside.length)
outside.forEach(({x,z,h},i)=>skyline.setMatrixAt(i,new T.Matrix4().makeScale(36,h,36).setPosition(x,h*.5,z)))
skyline.frustumCulled=false;scene.add(skyline)
const built=new Set(blocks.map(b=>b.x+','+b.z)),floor=groundMaterial((x,z)=>x<0||z<0||x>C.size||z>C.size?Math.abs(z-river(x))>=58:built.has(x+','+z))
const ground=new T.Mesh(new T.PlaneGeometry(6000,6000).rotateX(-Math.PI/2),floor.material)
ground.position.set(C.size/2,0,C.size/2);ground.receiveShadow=true;ground.renderOrder=2;scene.add(ground)
bakeShade([...blocks.map(({x,z,h})=>({x,z,h:h+.5,w:18,d:18})),...outside,...[2,4].map(i=>({x:C.points[i][0],z:C.points[i][2],h:C.points[i][1],w:6,d:6}))])
const batches:T.InstancedMesh[][]=[]
export async function loadCity(renderer:T.WebGLRenderer){
 const ktx=new KTX2Loader().setTranscoderPath(import.meta.env.BASE_URL+'decoders/basis/').detectSupport(renderer)
 const [kit,...maps]=await Promise.all([new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(import.meta.env.BASE_URL+'london/kit.glb'),...['brick','concrete','asphalt'].map(n=>ktx.loadAsync(import.meta.env.BASE_URL+'london/'+n+'.ktx2'))])
 ktx.dispose()
 maps.forEach(t=>{t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=8})
 const [brick,stone,road]=maps;town.townBrick.value=brick;town.townStone.value=stone;floor.setRoad(road)
 const looks=[0,1].map(plaster=>[facadeMaterial(plaster,true),facadeMaterial(plaster)])
 for(let k=0;k<13;k++){
 const group:T.InstancedMesh[]=[]
 for(let level=0;level<3;level++){
 const obj=kit.scene.getObjectByName('bay'+k+'_'+level) as T.Mesh
 obj.updateMatrix()
 const geo=obj.geometry,a=geo.attributes
 const plain=(from:T.BufferAttribute|T.InterleavedBufferAttribute,size:number,flip=false)=>{
 const out=new T.Float32BufferAttribute(new Float32Array(from.count*size),size)
 for(let i=0;i<from.count;i++)for(let c=0;c<size;c++)out.setComponent(i,c,flip&&c===1?1-from.getComponent(i,c):from.getComponent(i,c))
 return out
 }
 const clean=new T.BufferGeometry().setIndex(geo.index)
 clean.setAttribute('position',plain(a.position,3)).setAttribute('normal',plain(a.normal,3)).setAttribute('color',plain(a.color,3)).setAttribute('uv',plain(a.uv,2,true)).setAttribute('kindAt',plain(a.uv1,2,true))
 // Undo the place on Blender's sheet; the origin of every building is the middle of its ground floor.
 clean.applyMatrix4(obj.matrix).translate(-(k%4)*46,0,Math.floor(k/4)*48)
 const o=new T.InstancedMesh(clean,looks[k===12||k<4?0:1][level?1:0],blocks.length)
 o.receiveShadow=!level;o.frustumCulled=false
 group.push(o);scene.add(o)
 }
 batches.push(group)
 }
 updateCity(new V(...C.points[0]))
}
const frustum=new T.Frustum(),sphere=new T.Sphere(),projection=new T.Matrix4()
const transform=new T.Matrix4()
const seen:{b:(typeof blocks)[number],d:number}[]=[]
export function updateCity(at:T.Vector3,camera?:T.Camera){
 if(camera){camera.updateMatrixWorld();frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));at=camera.position}
 for(const group of batches)for(const o of group)o.count=0
 seen.length=0
 for(const b of blocks){
 sphere.center.set(b.x,b.h*.5,b.z);sphere.radius=Math.hypot(26,b.h*.5)
 if(camera&&!frustum.intersectsSphere(sphere))continue
 seen.push({b,d:Math.hypot(Math.max(0,Math.abs(at.x-b.x)-18),Math.max(0,Math.abs(at.z-b.z)-18),Math.max(0,at.y-b.h))})
 }
 // Nearest first, so hidden walls are rejected before they are shaded.
 seen.sort((a,b)=>a.d-b.d)
 const near=camera?.userData.economy?.7:1
 for(const {b,d} of seen){
 const o=batches[b.kind][d<L.close*near?0:d<L.mid*near?1:2]
 o.setMatrixAt(o.count++,transform.makeTranslation(b.x,0,b.z))
 }
 for(const group of batches)for(const o of group){o.visible=o.count>0;if(o.visible)o.instanceMatrix.needsUpdate=true}
}
export const hero=new T.Group()
scene.add(hero)
