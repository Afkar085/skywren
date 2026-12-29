import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {lit} from './light'
const up=new T.Vector3(0,1,0)
// What each paint colour is made of: 1 brick, 2 glass, 3 metal, 4 stone, 5 glossy paint, 6 wood. Everything else is matt.
const made=new Map<number,number>()
const say=(kind:number,...colours:number[])=>colours.forEach(c=>made.set(c,kind))
say(1,0x84523d,0x924938,0x894c36,0x7f5342,0x735747,0x673d32);say(2,0x46717d,0x385564,0x50748a,0x5f8493,0x48616c)
say(3,0x343d44,0x343b3c,0x81898a,0xb18d51,0x36383c,0x333739,0x424b51,0x716860,0x292d33);say(4,0xab9f8b,0xb5ab98,0xb6ab93,0x817666,0x807973,0x978e82)
say(5,0xa42b24,0xb61c1f,0x32465a,0xbcb7ac,0x343739,0xe8dfc3,0xe3ddd1,0x273949,0x712f27,0xef9c33,0x425a64,0xf1efde,0x546359);say(6,0x825639,0x867159,0x725440)
/** Shared by everything built from parts: brick, stone and wood get their texture, metal, paint and glass mirror the sky. */
export const partMaterial=()=>lit(new T.MeshLambertMaterial({vertexColors:true}),'parts',s=>{
 s.vertexShader='attribute float made;varying float vMade;varying vec3 vAt,vFace;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vMade=made;vAt=position;vFace=normal;')
 s.fragmentShader=s.fragmentShader.replace('void main() {','varying float vMade;varying vec3 vAt,vFace;\nvoid main() {').replace('#include <color_fragment>',`#include <color_fragment>
 {int kind=int(vMade+.5);vec3 side=abs(vFace);vec2 m=side.y>.7?vAt.xz:side.x>side.z?vAt.zy:vAt.xy;
 vec3 n=inverseTransformDirection(normalize(vNormal),viewMatrix),look=normalize(vTown-cameraPosition),b=reflect(look,n);
 float rim=pow(1.-max(0.,-dot(look,n)),5.),worn=texture2D(townStone,m/3.1).g*2.6;
 if(kind==1)diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.35,.55,.1))),diffuseColor.rgb,.62)*1.12*mix(vec3(1.),clamp(texture2D(townBrick,m/vec2(1.125,1.05)).rgb/vec3(.30,.245,.215),.35,1.9),.7)*(.8+.2*worn);
 else if(kind==4)diffuseColor.rgb*=.62+.38*worn;
 else if(kind==6){float px=fwidth(m.x);diffuseColor.rgb*=(.72+.28*texture2D(townStone,vec2(m.x*2.,m.y*.21)).g*2.6)*(1.-.4*bars(m.x,.22,.012,px));}
 else if(kind>=2){
  float base=kind==2?.16:kind==3?.22:.045;vec3 tint=kind==3?mix(vec3(.5),diffuseColor.rgb*2.5,.6):vec3(1.);
  vec3 mirror=mix(vec3(.11,.095,.085),townSky(b),smoothstep(-.12,.18,b.y));
  float sun=townSun(vTown,n);
  totalEmissiveRadiance+=tint*mirror*(base+(kind==3?.25:.8)*rim)*(kind==3?.55+.35*worn:1.)*townOpen(vTown,n);
  totalEmissiveRadiance+=vec3(1.,.65,.35)*sun*(kind==3?.7*pow(max(0.,dot(b,SUN)),24.):5.*pow(max(0.,dot(b,SUN)),300.));
  diffuseColor.rgb*=kind==2?.35:kind==3?.75+.25*worn:.92;
 }}`)
})
const shared=partMaterial()
export class Assembly{
 parts:T.BufferGeometry[]=[]
 add(g:T.BufferGeometry,c:number,x:number,y:number,z:number,angle=0){
 const a=g.attributes.position,t=new T.Color(c),rgb=new Float32Array(a.count*3)
 for(let i=0;i<a.count;i++)t.toArray(rgb,i*3)
 g.setAttribute('color',new T.BufferAttribute(rgb,3));g.setAttribute('made',new T.BufferAttribute(new Float32Array(a.count).fill(made.get(c)??0),1));g.rotateZ(angle);g.translate(x,y,z)
 this.parts.push(g)
 }
 box(x:number,y:number,z:number,w:number,h:number,d:number,c:number,a=0){this.add(new T.BoxGeometry(w,h,d),c,x,y,z,a)}
 drum(x:number,y:number,z:number,r:number,h:number,c:number,n=20){this.add(new T.CylinderGeometry(r,r,h,n),c,x,y,z)}
 rod(a:number[],b:number[],r:number,c:number){
 const d=new T.Vector3(...b).sub(new T.Vector3(...a)),p=new T.Vector3(...a).addScaledVector(d,.5)
 this.add(new T.CylinderGeometry(r,r,d.length(),6).applyQuaternion(new T.Quaternion().setFromUnitVectors(up,d.normalize())),c,p.x,p.y,p.z)
 }
 /** Rounded body from a side outline of x,y pairs, `width` metres deep along z. */
 hull(outline:number[][],width:number,colour:number,round=.09,x=0,y=0,z=0){
 const s=new T.Shape(outline.map(([a,b])=>new T.Vector2(a,b)))
 this.add(new T.ExtrudeGeometry(s,{depth:width-round*2,bevelSize:round,bevelThickness:round,bevelSegments:2,curveSegments:4}).translate(0,0,-width/2+round),colour,x,y,z)
 }
 /** `own` gives the mesh its own material, for things that change colour. */
 build(shadow=true,own=false){
 const mesh=new T.Mesh(mergeGeometries(this.parts.map(g=>g.index?g.toNonIndexed():g)),own?partMaterial():shared)
 mesh.castShadow=shadow;mesh.receiveShadow=true;this.parts=[]
 return mesh
 }
}