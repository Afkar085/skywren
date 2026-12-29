import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {clack} from './sound'
import {reserve} from './rules'
import {C,S,FX,AUX} from './config'
import {hero,scene} from './world'
import {lit} from './light'
import type {Pose} from './view'
const inverseTurn=new T.Quaternion()
const {clamp,damp,lerp,degToRad,smoothstep}=T.MathUtils

/** Where a plate is: on her body, on the rack, at a damaged place, away, or flying between two of these (n = 0 to 1). */
export type Spot='on'|'rack'|'site'|'away' // away: called from the terrace, or sent back to it
export type Plan={from:Spot,to:Spot,n:number,site?:number[]}
type Info={until?:string,bone:string,piece:number,group:number,index:number,parent?:string,blade?:number,hinge?:number[]}
type Plate=Info&{name:string,rig:T.Bone,inverse:T.Matrix4,slot:T.Bone,centre:T.Vector3,size:T.Vector3,out:T.Vector3,atSite?:boolean,flying?:boolean,on:boolean,punch?:boolean,lockedAt:number,side:number,rack:T.Matrix4,held:T.Vector3}
type Clip='Idle'|'Walk'|'Run'|'Sprint'|'Fall'|'Land'|'Stand'|'Hover'|'Cruise'|'Boost'|'Brake'|'Roll'|'Lift'

const plates:Plate[]=[],byName=new Map<string,Plate>(),bones=new Map<string,T.Bone>()
const levels:T.Object3D[][]=[[],[],[]],racks=new T.Group(),model=new T.Group()
const actions=new Map<Clip,T.AnimationAction>(),weight=new Map<Clip,number>()
/** Her own head, worn whenever the helmet is off, and the braid that swings from it. */
const thin={value:0},head=new T.Group(),braid=new T.Group(),bodies:{g:T.BufferGeometry,neck:number,all:number}[]=[]
let headRest=new T.Matrix4(),swing=0,swingSide=0
let mixer:T.AnimationMixer,stride:Record<string,number>={},skeleton:T.Skeleton
const glow={value:S.glow},flames:{mesh:T.Mesh,plate:Plate,bone:T.Bone,rest:T.Matrix4,size:number}[]=[]
const fin={base:S.fins.foot[0],step:S.fins.foot[1]}
let load=0,plume=0
let hit=false,damage=0,flap=0
let level=0,landed=1e9,wasGrounded=true,clock=0,trail=0,sway=0,slow=0,lastSpeed=0,flare=0

// ---- looks: one material for the whole suit. Colour, metal, roughness, coat and light come from the vertices.
function wearTexture(){
 // Soft blotches in red, thin scratches in green. Made here, so nothing has to be downloaded.
 const n=256,data=new Uint8Array(n*n*4),grid=(m:number)=>Array.from({length:m*m},(_,i)=>{const x=Math.sin(i*127.1+m*311.7)*43758.5453;return x-Math.floor(x)})
 const octaves=[8,16,32,64].map(m=>({m,g:grid(m)}))
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  let v=0,a=.5
  for(const {m,g} of octaves){
   const u=x/n*m,w=y/n*m,i=Math.floor(u),j=Math.floor(w),p=u-i,q=w-j,s=p*p*(3-2*p),t=q*q*(3-2*q),at=(b:number,c:number)=>g[(c%m)*m+b%m]
   v+=a*lerp(lerp(at(i,j),at(i+1,j),s),lerp(at(i,j+1),at(i+1,j+1),s),t);a*=.5
  }
  data[(y*n+x)*4]=v/.9375*255;data[(y*n+x)*4+3]=255
 }
 for(let k=0;k<70;k++){
  const r=(i:number)=>{const x=Math.sin(k*12.9898+i*78.233)*43758.5453;return x-Math.floor(x)},a=r(1)*6.28,length=8+r(2)*50
  for(let i=0;i<length;i++){const x=Math.floor(r(3)*n+Math.cos(a)*i+n)%n,y=Math.floor(r(4)*n+Math.sin(a)*i+n)%n;data[(y*n+x)*4+1]=130+r(5)*125}
 }
 const t=new T.DataTexture(data,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t
}
function suitMaterial(){
 const m=new T.MeshPhysicalMaterial({vertexColors:true,metalness:1,roughness:1,clearcoat:1,envMapIntensity:1.32,clearcoatRoughness:.115,side:T.DoubleSide}),wear={value:wearTexture()}
 m.onBeforeCompile=s=>{
  s.uniforms.wear=wear;s.uniforms.glow=glow
  s.vertexShader='attribute vec4 look;attribute float shade;varying vec4 vLook;varying float vShade;varying vec2 vWear;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLook=look;vShade=shade;vWear=uv;')
  s.fragmentShader='uniform sampler2D wear;uniform float glow;varying vec4 vLook;varying float vShade;varying vec2 vWear;\n'+s.fragmentShader
   .replace('#include <color_fragment>',`#include <color_fragment>
    float blot=texture2D(wear,vWear*2.3).r,fine=texture2D(wear,vWear*9.1).r,scratch=texture2D(wear,vWear*3.7).g;
    float edge=step(vLook.w,-.5),lit=max(0.,vLook.w),painted=vLook.z*(1.-lit);
    diffuseColor.rgb*=1.-painted*(.16*smoothstep(.45,.8,blot)+.10*scratch);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.19,.18),edge*smoothstep(${S.chips.toFixed(2)},${(S.chips+.05).toFixed(2)},fine));
    diffuseColor.rgb*=mix(.35,1.,vShade);`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(vLook.y+painted*(.22*(blot-.5)+.25*scratch),.04,1.);')
   .replace('#include <metalnessmap_fragment>','float metalnessFactor=vLook.x;')
   .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=vColor.rgb*lit*glow;')
   .replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\nmaterial.clearcoat*=vLook.z;material.clearcoatRoughness+=painted*.11*scratch;material.specularColor+=vec3(.035,.085,.09)*(1.-step(.1,vLook.y));')
   .replace('#include <aomap_fragment>','reflectedLight.indirectDiffuse*=vShade;reflectedLight.indirectSpecular*=vShade;')
 }
 return lit(m,'suit')
}
function clothMaterial(){
 const m=new T.MeshStandardMaterial({color:S.look.trim[0],roughness:S.look.fabric[2],metalness:0,vertexColors:true})
 m.onBeforeCompile=s=>{
  s.uniforms.thin=thin;s.vertexShader='uniform float thin;attribute float slim;varying vec2 vWeave;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvWeave=uv;')
   // Under sleeves and trousers the undersuit draws in a little, so it never comes through them.
   .replace('#include <skinning_vertex>','#include <skinning_vertex>\ntransformed-=normalize(objectNormal)*slim*thin;')
  // A woven pattern that fades out before it can shimmer.
  s.fragmentShader='varying vec2 vWeave;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 w=vWeave*${S.weave.toFixed(1)};float keep=1.-smoothstep(.25,.9,max(fwidth(w.x),fwidth(w.y)));
   float over=sin(w.x*3.1416)*sin(w.y*3.1416),rib=smoothstep(.0,.35,abs(fract(vWeave.y*14.)-.5));
   diffuseColor.rgb*=1.+keep*.35*over;diffuseColor.rgb*=.86+.14*rib;`)
 }
 return lit(m,'cloth')
}
/** Joins meshes into one geometry. `slot` binds a whole mesh to one bone of the plate skeleton. */
function merge(list:{mesh:T.Mesh,slot:number}[]){
 let n=0,k=0;for(const {mesh} of list){n+=mesh.geometry.attributes.position.count;k+=mesh.geometry.index!.count}
 const at=(size:number)=>new Float32Array(n*size),position=at(3),normal=at(3),uv=at(2),color=at(3),look=at(4),shade=at(1),weights=at(4),slots=new Uint16Array(n*4),index=new Uint32Array(k)
 const v=new T.Vector3(),c=new T.Color(),turn=new T.Matrix3();let o=0,q=0
 for(const {mesh,slot} of list){
  mesh.updateWorldMatrix(true,false);turn.getNormalMatrix(mesh.matrixWorld)
  const a=mesh.geometry.attributes,row=S.look[(mesh.material as T.Material).name]??S.look.steel;c.setHex(row[0])
  for(let i=0;i<a.position.count;i++,o++){
   v.fromBufferAttribute(a.position as T.BufferAttribute,i).applyMatrix4(mesh.matrixWorld).toArray(position,o*3)
   v.fromBufferAttribute(a.normal as T.BufferAttribute,i).applyMatrix3(turn).normalize().toArray(normal,o*3)
   uv[o*2]=a.uv?a.uv.getX(i):0;uv[o*2+1]=a.uv?a.uv.getY(i):0
   c.toArray(color,o*3);look[o*4]=row[1];look[o*4+1]=row[2];look[o*4+2]=row[3];look[o*4+3]=row[4]
   shade[o]=a.color?a.color.getX(i):1;slots[o*4]=slot;weights[o*4]=1
  }
  const from=mesh.geometry.index!,base=o-a.position.count;for(let i=0;i<from.count;i++)index[q++]=from.getX(i)+base
 }
 const g=new T.BufferGeometry(),put=(name:string,data:Float32Array|Uint16Array,size:number)=>g.setAttribute(name,new T.BufferAttribute(data,size))
 put('position',position,3);put('normal',normal,3);put('uv',uv,2);put('color',color,3);put('look',look,4);put('shade',shade,1);put('skinIndex',slots,4);put('skinWeight',weights,4)
 g.setIndex(new T.BufferAttribute(index,1));return g
}
const meshesOf=(o:T.Object3D)=>{const out:T.Mesh[]=[];o.traverse(m=>{if(m instanceof T.Mesh)out.push(m)});return out}
const toGame=(p:number[])=>new T.Vector3(p[0],p[2],-p[1])   // Blender axes to game axes

export async function loadSuit(){
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),[gltf,own]=await Promise.all([loader.loadAsync(import.meta.env.BASE_URL+'suit/suit.glb'),loader.loadAsync(import.meta.env.BASE_URL+'suit/head.glb')]),root=gltf.scene
 root.updateMatrixWorld(true)
 root.traverse(o=>{if(o instanceof T.Bone)bones.set(o.name,o)})
 for(const n of ['spine_01','spine_03','thigh_l','thigh_r','upperarm_l','upperarm_r','lowerarm_l','lowerarm_r'])clean.set(bones.get(n)!,bones.get(n)!.quaternion.clone())
 const rig=root.getObjectByName('Zara')!,material=suitMaterial(),cloth=clothMaterial()
 stride=JSON.parse(rig.userData.stride)
 const parts=root.children.filter(o=>o.userData.bone) as T.Object3D[]
 for(const o of parts){
  const u=o.userData as Info,bone=bones.get(u.bone)!,box=new T.Box3().setFromObject(o),centre=box.getCenter(new T.Vector3()),slot=new T.Bone()
  slot.matrixAutoUpdate=false
  const middle=new T.Vector3().setFromMatrixPosition(bone.matrixWorld),out=centre.clone().sub(middle)
  if(u.bone.startsWith('spine')||u.bone==='pelvis')out.y*=.2
  if(out.length()<.02)out.set(0,0,1)
  const p:Plate={...u,name:o.name.replace('lod0_plate_',''),rig:bone,inverse:bone.matrixWorld.clone().invert(),slot,centre,size:box.getSize(new T.Vector3()),out:out.normalize(),on:false,lockedAt:-1e9,side:Math.sign(centre.x)*+(Math.abs(centre.x)>.03),rack:new T.Matrix4(),held:new T.Vector3()}
  plates.push(p);byName.set(p.name,p)
 }
 skeleton=new T.Skeleton(plates.map(p=>p.slot),plates.map(()=>new T.Matrix4()))
 levels.forEach((list,k)=>{
  const mesh=new T.SkinnedMesh(merge(plates.flatMap((p,slot)=>meshesOf(root.getObjectByName(`lod${k}_plate_${p.name}`)!).map(mesh=>({mesh,slot})))),material)
  mesh.bind(skeleton,new T.Matrix4());mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh);list.push(mesh)
  const body=meshesOf(root.getObjectByName(k?`lod${k}_body`:'body')!)[0] as T.SkinnedMesh;body.material=cloth;body.frustumCulled=false;body.castShadow=body.receiveShadow=true;list.push(body);splitHood(body)
 })
 setHead(own.scene)
 setRacks(meshesOf(root.getObjectByName('rack')!),material)
 for(const f of JSON.parse(rig.userData.flames) as {plate:string,bone:string,at:number[],size:number}[]){
  const mesh=new T.Mesh(flameShape,flameMaterial),bone=bones.get(f.bone)!;mesh.matrixAutoUpdate=false;mesh.frustumCulled=false
  scene.add(mesh);flames.push({mesh,plate:byName.get(f.plate)!,bone,rest:bone.matrixWorld.clone().invert().multiply(new T.Matrix4().setPosition(toGame(f.at))),size:f.size})
 }
 // Keep only the skeleton and the body of the loaded file.
 for(const o of [...root.children])if(o!==rig)root.remove(o)
 mixer=new T.AnimationMixer(root)
 for(const clip of gltf.animations){const a=mixer.clipAction(clip);a.play();a.setEffectiveWeight(0);actions.set(clip.name as Clip,a);weight.set(clip.name as Clip,0)}
 actions.get('Land')!.setLoop(T.LoopOnce,1).clampWhenFinished=true
 model.add(root);model.rotation.y=Math.PI;model.position.y=-1;hero.add(model);scene.add(racks,sparks)
 for(let i=1;i<=6;i++){
  // Where each plate of a piece sits when the piece stands on a damaged place.
  const box=new T.Box3();for(const p of plates)if(p.piece===i&&!p.parent)box.expandByPoint(p.centre.clone().addScaledVector(p.size,.5)).expandByPoint(p.centre.clone().addScaledVector(p.size,-.5))
  const foot=box.getCenter(new T.Vector3());foot.y=box.min.y;for(const p of plates)if(p.piece===i)p.held.copy(p.centre).sub(foot)
 }
}
/** Moves the triangles of the hood to the end of the list, so they can be left out while she shows her own head. */
function splitHood(body:T.SkinnedMesh){
 const g=body.geometry,from=g.index!,v=new T.Vector3(),hood=new Uint8Array(g.attributes.position.count),slim=new Float32Array(hood.length)
 body.updateWorldMatrix(true,false);for(let i=0;i<hood.length;i++){body.getVertexPosition(i,v).applyMatrix4(body.matrixWorld);hood[i]=+(v.y>S.head.cut&&Math.abs(v.x)<.13);const x=Math.abs(v.x);slim[i]=Math.max(smoothstep(x,.19,.23)*(1-smoothstep(x,.64,.68)),smoothstep(v.y,.12,.17)*(1-smoothstep(v.y,.76,.84)))}
 g.setAttribute('slim',new T.BufferAttribute(slim,1))
 const keep:number[]=[],rest:number[]=[]
 for(let i=0;i<from.count;i+=3){const t=[from.getX(i),from.getX(i+1),from.getX(i+2)];(t.every(k=>hood[k])?rest:keep).push(...t)}
 g.setIndex([...keep,...rest]);bodies.push({g,neck:keep.length,all:from.count})
}
function setHead(root:T.Object3D){
 root.updateMatrixWorld(true);headRest=bones.get('Head')!.matrixWorld.clone().invert()
 const pivot=new T.Vector3(...S.head.root)
 for(const m of meshesOf(root)){
  const old=m.material as T.MeshStandardMaterial,soft=/hair|tie/.test(old.name),swings=/braid|tie|tuft/.test(m.name)
  const material=lit(new T.MeshPhysicalMaterial({map:old.map,normalMap:old.normalMap,color:old.color,roughness:soft?.46:/eye/i.test(old.name)?.12:.56,
   sheen:soft?0:.35,sheenRoughness:.5,sheenColor:new T.Color(0xff8f6a),side:T.DoubleSide}),'head')
  if(old.map)old.map.anisotropy=8
  m.matrixWorld.decompose(m.position,m.quaternion,m.scale);m.material=material;m.castShadow=m.receiveShadow=true;m.frustumCulled=false
  if(swings){m.position.sub(pivot);braid.add(m)}else head.add(m)
 }
 braid.position.copy(pivot);head.add(braid);head.matrixAutoUpdate=false;scene.add(head)
}
function moveHead(s:Pose,bare:boolean,dt:number){
 head.visible=bare;thin.value=byName.get('thigh_l')!.on?0:S.slim;for(const b of bodies)b.g.setDrawRange(0,bare?b.neck:b.all)
 swing=damp(swing,s.walking?s.speed*S.head.trail+Math.abs(Math.sin(clock*9))*.05*smoothstep(s.speed,3,6):S.head.fly,S.head.rate,dt)
 swingSide=damp(swingSide,s.speed>.3?Math.sin(clock*(s.speed>3?8.4:5.2))*.09:Math.sin(clock*1.1)*.015,S.head.rate,dt)
 if(!bare)return
 head.matrix.multiplyMatrices(bones.get('Head')!.matrixWorld,headRest);head.matrixWorldNeedsUpdate=true
 braid.rotation.set(-swing,0,swingSide)
}
function setRacks(meshes:T.Mesh[],material:T.Material){
 const shape=merge(meshes.map(mesh=>({mesh,slot:0}))),at=C.points[0],m=new T.Matrix4()
 for(const [side,rows] of [[-1,S.left],[1,S.right]] as const){
  // She faces north (-z), so her left side is -x.
  const rack=new T.Mesh(shape,material);rack.position.set(at[0]+side*S.rack.x,at[1],at[2]+S.rack.z);rack.rotation.y=-side*S.rack.turn;rack.castShadow=rack.receiveShadow=true;rack.updateMatrixWorld();racks.add(rack)
  rows.forEach((row,j)=>row.forEach((name,i)=>{
   const p=byName.get(name);if(!p)return
   m.makeTranslation((i-1)*S.rack.column,S.rack.shelves[j]+p.size.y/2+.012,S.rack.out);p.rack.multiplyMatrices(rack.matrixWorld,m)
  }))
 }
}

// ---- thrusters and sparks
const flameShape=(()=>{const g=new T.CylinderGeometry(1,.25,1,14,6,true);g.translate(0,-.5,0);return g})()
const heat={time:{value:0}}
const flameMaterial=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:{color:{value:new T.Color(S.flameColor)},...heat},
 vertexShader:'varying float vLong;varying vec3 vN,vV;void main(){vLong=-position.y;vec4 p=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
 fragmentShader:'uniform vec3 color;uniform float time;varying float vLong;varying vec3 vN,vV;void main(){float core=pow(abs(dot(normalize(vN),normalize(vV))),2.2),fade=pow(clamp(1.-vLong,0.,1.),1.6);float beat=.86+.14*sin(time*70.-vLong*22.);gl_FragColor=vec4(mix(color,vec3(1.),core*fade*.8)*core*fade*beat*1.3,1.);}'})
const sparkAt=new Float32Array(S.sparks*8*3).fill(-1e4)
const sparks=new T.Points(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(sparkAt,3)),new T.PointsMaterial({color:0xffc983,size:S.sparkSize,blending:T.AdditiveBlending,transparent:true,depthWrite:false}))
sparks.frustumCulled=false

// ---- plates
const A=new T.Vector3(),B=new T.Vector3(),M=new T.Vector3(),qa=new T.Quaternion(),qb=new T.Quaternion(),sa=new T.Vector3(),sb=new T.Vector3(),mat=new T.Matrix4(),worn=new T.Matrix4(),back=new T.Matrix4(),spin=new T.Quaternion(),axis=new T.Vector3(),none=new T.Matrix4().makeScale(0,0,0),ahead=new T.Vector3(0,0,1)
const one=new T.Vector3(1,1,1),upright=new T.Quaternion()
/** Centre, turn and size of a plate at one of its spots. */
function spot(p:Plate,s:Spot,site:number[]|undefined,at:T.Vector3,q:T.Quaternion,scale:T.Vector3){
 worn.multiplyMatrices(p.rig.matrixWorld,p.inverse)
 if(s==='on'){worn.decompose(at,q,scale);at.copy(p.centre).applyMatrix4(worn);scale.copy(one)}
 else if(s!=='site')p.rack.decompose(at,q,scale)
 else{at.copy(p.held).multiplyScalar(S.held);at.x+=site![0];at.y+=site![1]+S.slab;at.z+=site![2];q.copy(upright);scale.setScalar(S.held)}
}
function placePlate(p:Plate,plan:Plan){
 const n=clamp(plan.n,0,1),still=n<=0?plan.from:n>=1?plan.to:null
 const on=still==='on'
 if(n>=1&&plan.from!==plan.to&&!p.on&&!p.atSite&&(on||still==='site')&&plan.n<2){p.lockedAt=clock;if(p.index===0||plan.from==='site'){hit=true;clack(p.group,plan.from!=='rack')};p.punch=plan.from==='away'}
 p.on=on;p.atSite=still==='site';p.flying=!still
 if(still==='on'){p.slot.matrixWorld.multiplyMatrices(p.rig.matrixWorld,p.inverse);return}
 if(still){spot(p,still,plan.site,A,qa,sa);p.slot.matrixWorld.compose(A,qa,sa).multiply(mat.makeTranslation(-p.centre.x,-p.centre.y,-p.centre.z));return}
 spot(p,plan.from,plan.site,A,qa,sa);spot(p,plan.to,plan.site,B,qb,sb)
 // Fly a curve to a point just off the target, slow down there, then snap on in the last 15 percent.
 const body=plan.to==='on'?qb:qa;axis.copy(p.out).applyQuaternion(body)
 const travel=Math.min(1,n/S.snap),close=n<=S.snap?0:((n-S.snap)/(1-S.snap))**2,e=plan.from==='away'?travel*(2-travel):plan.to==='away'?smoothstep(travel,0,1):1-(1-travel)**3,span=A.distanceTo(B)
 B.addScaledVector(axis,S.stand*sb.x*(1-close))
 M.lerpVectors(A,B,.5).addScaledVector(axis,span*S.arc*.6);M.y+=span*S.arc*.5
 A.multiplyScalar((1-e)**2).addScaledVector(M,2*e*(1-e)).addScaledVector(B,e*e)
 qa.slerp(qb,smoothstep(e,0,1)).multiply(spin.setFromAxisAngle(p.out,S.spin*Math.sin(Math.PI*e)*(p.side||1)))
 sa.lerp(sb,e)
 p.slot.matrixWorld.compose(A,qa,sa).multiply(mat.makeTranslation(-p.centre.x,-p.centre.y,-p.centre.z))
}
function placeBlade(p:Plate){
 const f=byName.get(p.parent!)!,h=A.set(f.hinge![0],f.hinge![2],-f.hinge![1]),angle=degToRad(damage*FX.flutter*Math.sin(clock*FX.flutterHz+p.blade!)+fin.base+(4-p.blade!)*fin.step)*Math.sign(h.x)+flap*Math.sin(clock*S.flap.rate-(4-p.blade!)*.3)*Math.sign(h.x)
 p.on=f.on
 p.slot.matrixWorld.copy(f.slot.matrixWorld).multiply(mat.makeTranslation(h.x,h.y,h.z)).multiply(back.makeRotationAxis(ahead,angle)).multiply(mat.makeTranslation(-h.x,-h.y,-h.z))
}

/** When plate i of a group leaves the rack and when it locks, in seconds of the long version. */
export function plateTime(group:number,index:number){const [start,gap,flight]=S.groups[group];return {start:start+gap*index,flight,lock:start+gap*index+flight}}

export type Scene={
 /** what the round wants for a piece (0 is the harness); suitup asks per plate */ plan:(piece:number,plate:{group:number,index:number,order:number})=>Plan,
 aim:{at:T.Vector3,amount:number,left:boolean,right:boolean}|null,
 stand:boolean, lift:boolean, racks:boolean, flare:number, suited:boolean, hold:boolean
}
const clipWeights=(s:Pose,v:Scene):Partial<Record<Clip,number>>=>{
 if(v.lift)return {Lift:1}
 if(s.roll>.08)return {Roll:1}
 if(v.stand)return {Stand:1}
 if(s.walking){
  if(!s.grounded)return {Fall:1}
  const speed=s.speed,run=smoothstep(speed,S.runFrom,S.runFull),walk=smoothstep(speed,.15,1.2)*(1-run),land=landed<S.landTime?1-smoothstep(landed,S.landTime*.45,S.landTime):0,still=1-Math.max(walk,run)
  const move=1-land*still
  return {Land:land*still,Idle:still*move,Walk:walk,Run:run}
 }
 const boost=smoothstep(s.speed,C.cruise+2,C.boost-8),fast=smoothstep(s.speed,3,C.cruise*.7),brake=smoothstep(slow,S.brakeFrom,S.brakeFrom*2)*smoothstep(s.speed,3,10)
 return {Brake:brake,Hover:(1-fast)*(1-brake),Cruise:fast*(1-boost)*(1-brake),Boost:boost*(1-brake)}
}
function moveBody(s:Pose,v:Scene,dt:number){
 if(s.grounded&&!wasGrounded&&s.walking){landed=0;actions.get('Land')!.reset().play()}
 wasGrounded=s.grounded;landed+=dt
 if(dt>0){slow=damp(slow,(lastSpeed-s.speed)/dt,8,dt);lastSpeed=s.speed}
 const want=clipWeights(s,v),rate=v.lift||s.roll>0?S.fast:S.fade
 let sum=0
 for(const [name] of actions){const w=damp(weight.get(name)!,want[name]??0,rate,dt);weight.set(name,w<.002?0:w);sum+=w<.002?0:w}
 for(const [name,a] of actions)a.setEffectiveWeight(sum?weight.get(name)!/sum:+(name==='Idle'))
 // The feet follow the ground: one second of clip covers `stride` metres.
 actions.get('Walk')!.timeScale=Math.max(.6,s.speed/stride.Walk);actions.get('Run')!.timeScale=Math.max(.6,s.speed/stride.Run)
 // The mixer skips bones whose clip value did not change, so take last frame's extras off first.
 for(const [b,q] of clean)b.quaternion.copy(q)
 mixer.update(dt)
 for(const [b,q] of clean)q.copy(b.quaternion)
 // Extra life on top of the clips.
 const turnBone=(name:string,x:number,y:number,z:number)=>{const b=bones.get(name)!;back.extractRotation(b.parent!.matrixWorld).premultiply(mat.extractRotation(model.matrixWorld).invert());qa.setFromRotationMatrix(back);qb.setFromEuler(euler.set(x,y,z));b.quaternion.premultiply(inverseTurn.copy(qa).invert().multiply(qb).multiply(qa))}
 hero.updateMatrixWorld(true)
 const air=s.walking?0:1
 trail=damp(trail,air*clamp(s.bank,-1,1),S.legRate,dt);sway=damp(sway,air*clamp(slow/60,-1,1),S.legRate,dt)
 let push=0,tip=0
 for(const p of plates){const t=clock-p.lockedAt;if(p.on&&t<.8&&!p.parent&&p.group>=0){const k=(p.punch?S.punch:1)*S.quiver*Math.exp(-S.quiverFade*t)*Math.sin(S.quiverRate*t);push+=k*(p.side||.6);tip+=k*.6}}
 turnBone('spine_01',tip,push*.8+trail*S.twist*.4,push+air*load*load*AUX.rock*Math.sin(clock*AUX.rate));turnBone('spine_03',tip*.5,trail*S.twist*.6,0)
 for(const side of ['l','r'] as const){
  const k=side==='l'?1:-1
  turnBone('thigh_'+side,-sway*S.legTrail,0,trail*S.legTrail)
  if(s.walking&&v.suited&&!v.stand)turnBone('upperarm_'+side,0,0,k*S.armsOut)
 }
 hero.updateMatrixWorld(true)
}
/** Points an arm at the target from the shoulder, straight through the elbow. */
function aimArms(aim:NonNullable<Scene['aim']>){
 for(const side of ['l','r'] as const){
  if(!(side==='l'?aim.left:aim.right))continue
  for(const [name,next] of [['upperarm_','lowerarm_'],['lowerarm_','hand_']]){
   const b=bones.get(name+side)!,end=bones.get(next+side)!
   A.setFromMatrixPosition(b.matrixWorld);B.setFromMatrixPosition(end.matrixWorld).sub(A).normalize();M.copy(aim.at).sub(A).normalize()
   qa.setFromUnitVectors(B,M);qb.identity().slerp(qa,aim.amount)
   b.parent!.getWorldQuaternion(qa);b.quaternion.premultiply(inverseTurn.copy(qa).invert().multiply(qb).multiply(qa));b.updateWorldMatrix(false,true)
  }
 }
}
const euler=new T.Euler(),clean=new Map<T.Bone,T.Quaternion>()
export const suit={
 update(s:Pose,v:Scene,camera:T.Camera,dt:number){
  hit=false;clock+=dt;heat.time.value=clock
  moveBody(s,v,dt)
  const mode=v.stand||s.walking?'foot':s.roll>.08?'roll':slow>S.brakeFrom&&s.speed>6?'brake':s.speed<12?'hover':s.speed<C.cruise+4?'cruise':'boost',[base,step]=S.fins[mode]
  flare=v.flare
  fin.base=damp(fin.base,lerp(base,S.fins.brake[0],flare),S.finRate,dt);fin.step=damp(fin.step,lerp(step,S.fins.brake[1],flare),S.finRate,dt)
  flap=damp(flap,mode==='hover'?(s.thrust>0&&s.dir.y>.4?S.flap.climb:S.flap.hover):mode==='cruise'?S.flap.cruise:0,4,dt)
  racks.visible=v.racks
  if(v.aim&&v.aim.amount>.01)aimArms(v.aim)
  const count:number[]=[0,0,0,0,0,0,0],helmet=byName.get('helmet')!
  for(const p of plates)if(!p.parent&&p.piece>=0)placePlate(p,v.plan(p.piece,{group:p.group,index:p.index,order:count[p.piece]++}))
  for(const p of plates){
   if(p.parent)placeBlade(p)
   else if(p.piece<0){const over=p.until?byName.get(p.until)!:helmet;p.on=!over.on&&p.name!=='goggles';if(p.on)p.slot.matrixWorld.multiplyMatrices(p.rig.matrixWorld,p.inverse);else p.slot.matrixWorld.copy(none)}
  }
  moveHead(s,!helmet.on,dt)
  const far=camera.position.distanceTo(hero.position);level=far<S.near&&(!camera.userData.economy||far<S.detailRange)?0:far<S.far?1:2
  levels.forEach((list,k)=>list.forEach(o=>o.visible=k===level))
  damage=s.walking?0:1-[1,2,3,4,5,6].filter(id=>plates.some(p=>p.piece===id&&p.on)).length/6
  glow.value=lerp(S.glow,S.glowFast,clamp(s.speed/C.boost,0,1))
  const power=s.walking&&!v.lift?0:clamp(.25*s.thrust+s.speed/C.boost*.75+(v.lift&&v.hold?.7:0),.12,1)
  load=reserve(byName.get("tail")!.on,byName.get("calf_l")!.on,byName.get("calf_r")!.on)
  plume=0
  for(const f of flames){
   f.mesh.visible=power>0&&f.plate.on&&v.suited
   if(!f.mesh.visible)continue
   if(f.plate.piece===0){
    const pulse=Math.sin(clock*AUX.rate)*Math.sin(clock*AUX.rate*.43)
    plume=(lerp(AUX.pilot,AUX.hover,load)+power*AUX.thrust*(.18+load))*(1+pulse*AUX.surge*load)
    const width=AUX.radius*(.5+.55*load+.15*power)
    f.mesh.matrix.multiplyMatrices(f.bone.matrixWorld,f.rest)
      .multiply(mat.makeRotationZ(f.plate.side*AUX.cant)).multiply(mat.makeScale(width,plume,width))
    f.mesh.matrixWorldNeedsUpdate=true
    continue
   }
   const w=S.flameWidth*f.size*(.8+.3*power),length=(1-.5*damage)*lerp(S.flame[0],S.flame[1],power)*f.size*(.92+.08*Math.sin(clock*47+f.size*9))
   f.mesh.matrix.multiplyMatrices(f.bone.matrixWorld,f.rest).multiply(mat.makeScale(w,length,w));f.mesh.matrixWorldNeedsUpdate=true
  }
  drawSparks()
 },
 harness:()=>({load,plume,jets:flames.filter(f=>f.mesh.visible&&f.plate.piece===0).length}),
 hit:()=>hit,burning:()=>flames.filter(f=>f.mesh.visible&&f.plate.piece!==0).map(f=>f.plate.piece),plates,bones,weights:weight,stride:()=>stride,level:()=>level
}
function drawSparks(){
 let i=0
 for(const p of plates){
  const t=clock-p.lockedAt;if(p.parent||t>S.sparkTime||t<0||i>=S.sparks*8)continue
  A.copy(p.centre).addScaledVector(p.out,.04).applyMatrix4(p.slot.matrixWorld)
  for(let k=0;k<S.sparks&&i<S.sparks*8;k++,i++){
   const a=k*2.4,h=Math.sin(k*7.3)
   sparkAt[i*3]=A.x+Math.cos(a)*S.sparkSpeed*t*(.4+.6*Math.abs(h));sparkAt[i*3+1]=A.y+(h*.7+.5)*S.sparkSpeed*t-S.sparkGravity*t*t;sparkAt[i*3+2]=A.z+Math.sin(a)*S.sparkSpeed*t*(.4+.6*Math.abs(h))
  }
 }
 sparks.visible=i>0;sparkAt.fill(-1e4,i*3);sparks.geometry.attributes.position.needsUpdate=true
}
