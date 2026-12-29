import * as T from 'three'
import {Assembly} from './assembly'
import {C} from './config'
import {lit,town} from './light'
import {river,scene,walls,solids,solid} from './world'
const water=new T.BufferGeometry(),pos:number[]=[],index:number[]=[]
const ends=[[-900,river(-900)],...C.river.slice(1,-1),[1700,river(1700)]]
for(const [x,z] of ends){
 const n=pos.length/3
 pos.push(x,.024,z-C.width/2,x,.024,z+C.width/2)
 if(n)index.push(n-2,n-1,n,n,n-1,n+1)
}
water.setAttribute('position',new T.Float32BufferAttribute(pos,3));water.setIndex(index);water.computeVertexNormals()
const mat=lit(new T.MeshBasicMaterial({color:0xffffff}),'water',s=>{
 s.fragmentShader=s.fragmentShader.replace('void main() {',`
 // Two drifting copies of a tiled picture give the ripples. Its smaller versions calm them far away.
 float swell(vec2 p){return texture2D(townNoise,p/vec2(37.,19.)+townTime*vec2(.012,.006)).r+.42*texture2D(townNoise,p.yx/vec2(11.3,17.9)-townTime*vec2(.017,.021)).g+.2*texture2D(townNoise,p/vec2(9.7,6.9)+townTime*vec2(-.03,.024)).b;}
 void main() {`).replace('#include <color_fragment>',`
 vec2 p=vTown.xz;vec3 look=normalize(vTown-cameraPosition);
 float e=max(.12,fwidth(p.x)+fwidth(p.y)),h=swell(p);
 vec3 n=normalize(vec3((h-swell(p+vec2(e,0.)))*.62/e,1.,(h-swell(p+vec2(0.,e)))*.62/e));
 vec3 r=reflect(look,n);r.y=abs(r.y)+.01;
 float reach=40.,rise=vTown.y+reach*r.y/max(.1,length(r.xz))-townHeights(p+normalize(r.xz+1e-4)*reach).g*1.15;
 vec3 mirror=mix(vec3(.10,.085,.07),townSky(r),smoothstep(-7.,6.,rise));
 float lift=.03+.97*pow(1.-max(0.,-dot(look,n)),5.);
 vec3 silt=vec3(.050,.058,.044)*(.8+.5*h);
 float sun=townSun(vTown,vec3(0.,1.,0.));
 diffuseColor.rgb=mix(silt+vec3(.05,.035,.018)*sun,mirror,min(.92,lift*1.25));
 diffuseColor.rgb+=vec3(1.,.62,.32)*sun*(5.*pow(max(0.,dot(r,SUN)),220.)+.35*pow(max(0.,dot(r,SUN)),18.));
 `)})
scene.add(new T.Mesh(water,mat))
const quay=new Assembly()
for(let i=1;i<C.river.length;i++)for(const s of [-1,1]){
 const [x,z]=C.river[i-1],[X,Z]=C.river[i],angle=-Math.atan2(Z-z,X-x),w=Math.hypot(X-x,Z-z)+1
 for(const [y,h,d,c] of [[.34,.7,1,0x735747],[.74,.18,1.3,0xb5ab98]])
 quay.add(new T.BoxGeometry(w,h,d).rotateY(angle),c,(x+X)/2,y,(z+Z)/2+s*30.3)
}
for(const x of [150,360,480,600]){
 const z=river(x),w=x===150?8:15,h=x===150?6:8
 quay.box(x,h-.54,z,w,1.08,86,0x525354)
 for(const s of [-1,1]){
 quay.box(x+s*(w/2-.18),h+.3,z,.34,1,86,0xb6ab93)
 if(x!==480)quay.box(x,h/2-1,z+s*16,w+1,h,4,0x817666)
 for(let i=-42;i<43;i+=3)quay.box(x+s*w/2,h+.6,z+i,.28,1.5,.28,0x333739)
 for(let i=-42;i<42;i+=4)quay.rod([x+s*w/2,h-1,z+i],[x+s*w/2,h-2.6,z+i+2],.14,0xb59971)
 }
 solids.push({x,z,w:w/2,d:43,h,base:h-1.1,round:false})
 for(const s of [-1,1]){
 solids.push({x,z:z+s*16,w:w/2+.5,d:2,h:h-1,round:false})
 solid(x+s*(w/2-.18),z,.17,43,h+.8,h-1)
 // A sloped road joins each end to the street.
 const run=h*3.6,from=z+s*43,slope=Math.atan2(h,run),long=Math.hypot(h,run),lay=(X:number,up:number,W:number,H:number,c:number)=>
  quay.add(new T.BoxGeometry(W,H,long+.4).rotateX(s*slope),c,x+X,h/2+up,from+s*run/2)
 lay(0,-.55,w,1.08,0x525354)
 for(const k of [-1,1]){lay(k*(w/2-.18),.3,.34,1,0xb6ab93);lay(k*(w/2-.6),-1.35,.5,.9,0x333739)}
 for(const k of [.12,.42,.7]){const y=h*(1-k)-1;quay.box(x,y/2,from+s*run*k,w-1,y,1.4,0x894c36);quay.box(x,y-.1,from+s*run*k,w-.4,.3,1.8,0xb5ab98)}
 const n=Math.ceil(h/.3)
 for(let i=0;i<n;i++){const y=h*(1-(i+.5)/n),at=from+s*run*(i+.5)/n;solid(x,at,w/2,run/n/2,y,y-1.1);for(const k of [-1,1])solid(x+k*(w/2-.18),at,.17,run/n/2,y+.8,y-1)}
 }
}
const bank=quay.build();scene.add(bank);walls.push(bank)
const boats=Array.from({length:9},(_,i)=>{
 const b=new Assembly()
 b.box(0,.54,0,13,1,3.8,i%3?0x273949:0x712f27)
 b.box(-1,1.62,0,8,1.18,3,0x50748a)
 b.box(-1,2.28,0,8.4,.22,3.25,0xf1efde)
 for(let k=-5;k<=3;k+=2)b.box(k,1.6,0,.15,1.2,3.2,0xddd3bd)
 for(const s of [-1,1])b.rod([-5,.16,s*1.8],[-17,.12,s*3.8],.11,0xb1c7c4)
 const m=b.build(false);scene.add(m);return m
})
export function trafficOnWater(time:number){
 town.townTime.value=time
 boats.forEach((o,i)=>{
 const x=(i*93+time*C.boat)%C.size
 o.position.set(x,Math.sin(time+i)*.1,river(x)+(i%2?9:-9))
 o.rotation.y=-Math.atan((river(x+1)-river(x-1))*.5)
 })
}