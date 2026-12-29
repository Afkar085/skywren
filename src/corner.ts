import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js'
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js'
import {GTAOPass} from 'three/addons/postprocessing/GTAOPass.js'
import {SMAAPass} from 'three/addons/postprocessing/SMAAPass.js'
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {RGBELoader} from 'three/addons/loaders/RGBELoader.js'
import {KTX2Loader} from 'three/addons/loaders/KTX2Loader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'

const scene=new T.Scene(), camera=new T.PerspectiveCamera(43,1,.08,200)
const r=new T.WebGLRenderer({antialias:true})
document.body.append(r.domElement)
r.shadowMap.enabled=true
r.shadowMap.type=T.PCFSoftShadowMap
r.shadowMap.autoUpdate=false
r.toneMapping=T.AgXToneMapping
r.outputColorSpace=T.SRGBColorSpace
r.toneMappingExposure=1.1
const controls=new OrbitControls(camera,r.domElement)
controls.maxPolarAngle=Math.PI*.495
controls.minDistance=1
controls.maxDistance=55
function view(x:number,y:number,z:number,a:number,b:number,c:number){
 camera.position.set(x,y,z);controls.target.set(a,b,c);controls.update()
}
const roof=()=>view(.25,17.85,20,-2.7,9.65,3)
roof()
document.querySelector('#roof')!.addEventListener('click',roof)
document.querySelector('#lane')!.addEventListener('click',()=>view(.5,1.65,16,-1,4,-7))
document.querySelector('#sky')!.addEventListener('click',()=>view(-8,15,13,-9,15,-3))
if(location.search.includes('clean'))document.querySelector('nav')!.remove()
function resize(){r.setPixelRatio(Math.min(1.5,1920/innerWidth));camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();r.setSize(innerWidth,innerHeight)}
resize()
addEventListener('resize',resize)
const msg=document.querySelector('output')!
/** A spray of leaves with cut-out edges, drawn once. */
function leaves(olive:boolean){
 const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d')!;let seed=olive?5:11
 const r=()=>(seed=(seed*16807)%2147483647)/2147483647
 for(let i=0;i<46;i++){
  const t=r(),x=128+(r()-.5)*200*(.35+t*.65),y=250-t*225,a=(x-128)/110+(r()-.5)*1.1,l=olive?30+r()*16:26+r()*20,w=olive?5:9+r()*4,k=.55+r()*.5
  g.save();g.translate(x,y);g.rotate(a);g.fillStyle=olive?`rgb(${112*k},${126*k},${78*k})`:`rgb(${62*k},${98*k},${40*k})`
  g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(w,-l*.45,0,-l);g.quadraticCurveTo(-w,-l*.45,0,0);g.fill()
  g.strokeStyle='rgba(210,220,160,.35)';g.lineWidth=1;g.beginPath();g.moveTo(0,0);g.lineTo(0,-l*.9);g.stroke();g.restore()
 }
 g.strokeStyle='#4a4128';g.lineWidth=3;for(const x of [70,128,190]){g.beginPath();g.moveTo(128,256);g.quadraticCurveTo(128,150,x,60);g.globalCompositeOperation='destination-over';g.stroke()}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
/** Glass that mirrors the sky over a room with real depth: back wall, side walls, floor, ceiling lamp and curtains. */
function glaze(m:T.MeshStandardMaterial,lit:boolean){
 m.color.set(0x05070a);m.metalness=0;m.roughness=.07;m.envMapIntensity=1.25
 m.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 vAt,vFace;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvAt=(modelMatrix*vec4(position,1.)).xyz;vFace=normalize(mat3(modelMatrix)*normal);')
  s.fragmentShader='varying vec3 vAt,vFace;\nfloat pick(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`
   vec3 look=normalize(vAt-cameraPosition),face=normalize(vFace);
   if(abs(face.y)<.5){
    bool x=abs(face.x)>.5;vec3 size=vec3(3.2,3.2,3.);
    vec3 p=vec3(x?vAt.z:vAt.x,vAt.y,0.),d=vec3(x?look.z:look.x,look.y,max(.05,-dot(look,face)));
    vec2 room=floor(p.xy/size.xy);vec3 q=vec3(fract(p.xy/size.xy)*size.xy,0.);
    vec3 far=(step(0.,d)*size-q)/d;float t=min(far.x,min(far.y,far.z));vec3 hit=q+d*t;
    float r=pick(room+floor(vAt.xz*.02)),on=${lit?'1.':'step(.80,r)*.55'};
    vec3 wall=mix(vec3(.55,.47,.38),vec3(.36,.42,.44),step(.5,fract(r*7.)));
    if(t==far.y)wall=hit.y<.1?vec3(.26,.18,.11):vec3(.62);
    if(t==far.z&&hit.x>.9&&hit.x<2.1&&hit.y<1.7)wall*=.45;                      // furniture against the back wall
    float lamp=on*2.6/(1.+1.4*dot(hit-vec3(1.6,2.7,1.3),hit-vec3(1.6,2.7,1.3)));
    vec3 inside=wall*(vec3(.020,.026,.034)+vec3(1.,.62,.30)*lamp*.55);
    float drawn=.12+.30*fract(r*13.),side=min(q.x,size.x-q.x);
    if(side<drawn*size.x*.5)inside=mix(vec3(.50,.44,.36),vec3(.30,.34,.38),step(.6,fract(r*5.)))*(.75+.25*sin(q.x*52.))*(.07+on*.32);
    totalEmissiveRadiance+=inside*(1.-pow(1.-max(0.,-dot(look,face)),4.));
   }`)
 }
 m.customProgramCacheKey=()=>'glaze'+lit
}
async function load(){
 const dir=import.meta.env.BASE_URL+'corner/'
 const hdr=new RGBELoader()
 const env=await hdr.loadAsync(dir+'light.hdr')
 env.mapping=T.EquirectangularReflectionMapping
 const sky=await hdr.loadAsync(dir+'sky.hdr')
 sky.mapping=T.EquirectangularReflectionMapping
 scene.environment=env;scene.background=sky
 scene.environmentIntensity=.54
 scene.fog=new T.FogExp2(0xb2becd,.0045)
 const {data,width,height}=env.image
 let peak=0,index=0
 for(let i=0;i<data.length;i+=4)if(data[i]>peak){peak=data[i];index=i/4}
 const phi=(index%width/width-.5)*Math.PI*2
 const elevation=Math.abs(.5-Math.floor(index/width)/height)*Math.PI
 const azimuth=1.38
 scene.backgroundRotation.y=scene.environmentRotation.y=phi-azimuth
 const sun=new T.DirectionalLight(0xffaf60,4.6)
 sun.position.set(Math.cos(azimuth),Math.tan(elevation),Math.sin(azimuth)).multiplyScalar(65)
 sun.target.position.set(0,0,0)
 Object.assign(sun.shadow.camera,{left:-29,right:29,top:27,bottom:-27,near:1,far:110})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.mapSize.setScalar(2048)
 sun.shadow.normalBias=.09;sun.shadow.bias=-.00012
 sun.castShadow=true
 scene.add(sun)
 const model=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(dir+'street.glb')
 const ktx=new KTX2Loader().setTranscoderPath(import.meta.env.BASE_URL+'decoders/basis/').setWorkerLimit(1).detectSupport(r)
 const sets:Record<string,[string,number,number]>={brick:['brick',1.125,1.05],stock:['brick',1.125,1.05],stone:['concrete',2,2],roof:['asphalt',4,4],tar:['asphalt',3,3],wood:['wood',2,2],white:['plaster',3,3],slate:['concrete',1,1]}
 const cache=new Map<string,T.Texture>()
 for(const [name,[type,u,v]] of Object.entries(sets)){
 for(const map of ['diff','nor_gl','arm']){
 const key=type+'-'+map
 if(type==='plaster'&&map==='diff')continue
 if(!cache.has(key))cache.set(key,await ktx.loadAsync(dir+key+'.ktx2'))
 const t=cache.get(key)!.clone()
 t.colorSpace=map==='diff'?T.SRGBColorSpace:T.NoColorSpace
 t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(1/u,1/v);t.anisotropy=8;t.needsUpdate=true
 cache.set(name+map,t)
 }
 }
 model.scene.traverse(o=>{
 if(!(o instanceof T.Mesh))return
 o.castShadow=o.receiveShadow=true
 const m=o.material as T.MeshStandardMaterial,n=m.name
 if(sets[n]){
 m.map=cache.get(n+'diff')!;m.normalMap=cache.get(n+'nor_gl')!
 m.roughnessMap=m.aoMap=cache.get(n+'arm')!
 m.color.set(({brick:0xffbea1,stock:0xcfa787,white:0xfff8ec,roof:0xc8bdaf,tar:0x9a9394,slate:0x625e64} as Record<string,number>)[n]??0xffffff)
 m.roughness=1
 }
 if(n==='glass'||n==='lit')glaze(m,n==='lit')
 if(n==='white'){m.map=null;m.normalScale.setScalar(.18);m.aoMap=m.roughnessMap=null;m.roughness=.9;m.color.set(0xfff0dc);m.envMapIntensity=2.1}
 if(n==='roof'){m.normalScale.setScalar(.25);m.color.set(0xdbcdc2);m.roughness=.9}
 if(n==='dark'){m.color.set(0x09090a);m.roughness=1;m.envMapIntensity=.06;m.metalness=.95}
 if(n==='tar'){m.roughnessMap=null;m.color.set(0xb4b6ba);m.normalMap=null;m.roughness=.95
  // Neutral grey stone, and only a little of the orange of the low sun.
  m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb=vec3(dot(diffuseColor.rgb,vec3(.3,.6,.1)));').replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nreflectedLight.directDiffuse=mix(reflectedLight.directDiffuse,vec3(dot(reflectedLight.directDiffuse,vec3(.3,.6,.1)))*vec3(.96,1.,1.06),1.);')}
  m.customProgramCacheKey=()=>'tar'}
 if(n==='leaf'||n==='olive'){m.map=leaves(n==='olive');m.color.set(0xffffff);m.alphaTest=.45;m.roughness=.75;m.metalness=0;m.envMapIntensity=1.3}
 if(n==='clay')m.color.set(0xa35437)
 if(n==='tile'||n==='slate'){m.map=cache.get('slatediff')!;m.color.set(n==='tile'?0x635f64:0x88848b)}
 if(n==='zinc'||n==='iron'){m.map=cache.get('stonediff')!;m.normalMap=cache.get('stonenor_gl')!;m.normalScale.setScalar(.12)}
 if(n!=='glass'&&n!=='lit'&&n!=='leaf'&&n!=='olive'&&n!=='tar'){
 m.customProgramCacheKey=()=>n==='white'?'white':'town'
 m.onBeforeCompile=s=>{
 s.vertexShader='varying vec3 town;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n town=(modelMatrix*vec4(position,1.)).xyz;')
 s.fragmentShader='varying vec3 town;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 float grime=0.5+0.5*sin(town.x*5.+town.z*4.+sin(town.z*7.2+town.x*14.1));
 float rain=sin(town.x*23.+town.z*19.5)*sin(town.x*4.2+town.z*3.3);
 float course=mod(town.y+0.08,3.2);
 float dirt=1.-smoothstep(0.,1.45,town.y);
 float streak=1.-smoothstep(0.,.8,abs(course-.35));
 diffuseColor.rgb*=.95-.11*grime+.065*rain-(.34*dirt+.17*streak)*(.6+grime);
 `)
 // The lane is narrow: sunlit brick opposite throws warm light back on the shaded terrace.
 if(n==='white')s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nreflectedLight.indirectDiffuse*=vec3(2.7,2.02,1.42);')
 }
 }
 
 if(n==='zinc'||n==='iron'){m.metalness=.54;m.roughness=.55}
 if(n==='leaf'||n==='olive'||n==='tile'||n==='slate')m.side=T.DoubleSide
 })
 scene.add(model.scene)
 r.shadowMap.needsUpdate=true
 const stats={calls:0,triangles:0}
 r.render(scene,camera)
 stats.calls=r.info.render.calls;stats.triangles=r.info.render.triangles
 const high=!location.search.includes('medium')
 const composer=new EffectComposer(r)
 composer.addPass(new RenderPass(scene,camera))
 const ao=new GTAOPass(scene,camera,innerWidth,innerHeight)
 ao.blendIntensity=1.25
 if(high)composer.addPass(ao)
 composer.addPass(new SMAAPass())
 composer.addPass(new OutputPass())
 addEventListener('resize',()=>composer.setSize(innerWidth,innerHeight))
 const render=()=>composer.render()
 render()
 controls.addEventListener('change',render);addEventListener('resize',render)
 requestAnimationFrame(render)
 msg.remove()
 Object.assign(window,{corner:{elevation:elevation*180/Math.PI,phi,...stats}})
}
load().catch(e=>{msg.textContent=String(e);console.error(e)})

