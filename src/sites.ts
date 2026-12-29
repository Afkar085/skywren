import * as T from 'three'
import {C} from './config'
import {Assembly} from './assembly'
import {scene,walls,solid} from './world'
const iron=0x343d44,cream=0xe8dfc3,brass=0xb18d51,red=0xa42b24,glass=0x46717d,brick=0x84523d,stone=0xb5ab98,zinc=0x81898a,concrete=0x807973,orange=0xef9c33
const standing:Record<number,number[][]>={1:[[5,.85,.95,.05]],2:[[6.2,6.2,1.03,0]],4:[[5.9,5.9,1.1,-6.1]],5:[[2.6,2.05,1.15,-2.1]],6:[[4.7,4.6,.75,0]]}
const jobs=C.points.map(([x,h,z],i)=>{
 const a=new Assembly(),b=new Assembly(),light=new Assembly()
 const ring=(o:Assembly,r:number,t:number,y:number,z:number,c:number,n=48)=>o.add(new T.TorusGeometry(r,t,6,n),c,0,y,z)
 const frame=(w:number,step:number)=>{
 for(let s of [-1,1])for(let j of [-1,1]){
 a.box(s*w,-h/2,j*w,.55,h,.55,iron)
 for(let y=-h;y+step<=0;y+=step){
 a.rod([s*w,y,j*w],[-s*w,y+step,j*w],.16,cream)
 a.rod([s*w,y,j*w],[s*w,y+step,-j*w],.16,iron)
 a.box(0,y,j*w,w*2,.24,.56,iron)
 }
 }}
 if(i===1){
 for(const s of [-1,1]){
 a.box(s*4,-h/2,0,1.1,h,2,cream)
 for(const j of [-1,1])for(let k=1;k<=5;k++)a.rod([s*4,-1.2*(k<5?5-k:0),0],[s*4,-23.4,j*(41-(5-k)*7.6)],k===5?.19:.09,k===5?iron:zinc)
 for(const y of [-7,-14.5])a.box(0,y,0,8,1,1.3,cream)
 a.box(s*4,-.2,0,1.5,.5,2.4,stone);a.box(s*4,-h+1.6,0,2.2,3.2,3.4,stone);a.box(s*4,-h+3.3,0,2.5,.3,3.7,stone)
 for(let z=-36;z<=36;z+=12)if(z){a.drum(s*3.9,-22,z,.05,3,iron,6);a.add(new T.SphereGeometry(.2,8,6),0xffdc97,s*3.9,-20.4,z)}
 }
 b.box(0,0,0,10,.9,1.7,cream)
 b.rod([-4,0,0],[1,1,2],.22,red);b.rod([4,0,0],[2,1,2],.22,iron)
 }else if(i===2){
 a.box(0,-h/2,0,11.9,h,11.9,brick)
 for(let y=-h;y<0;y+=5){
 a.box(0,y,0,12.35,.38,12.35,cream)
 for(let j of [-1,1])for(let k=-3;k<=3;k+=3){
 if(y+5>=-1)continue
 a.box(k,y+2.3,j*5.99,1.25,2.8,.12,glass);a.box(j*5.99,y+2.3,k,.12,2.8,1.25,glass)
 for(const m of [-1,0,1]){a.box(k+m*.6,y+2.3,j*6.05,.1,2.8,.1,cream);a.box(j*6.05,y+2.3,k+m*.6,.1,2.8,.1,cream)}
 for(const m of [-1.45,0,1.45]){a.box(k,y+2.3+m,j*6.06,1.5,m?.2:.09,m?.3:.1,m?stone:cream);a.box(j*6.06,y+2.3+m,k,m?.3:.1,m?.2:.09,1.5,m?stone:cream)}
 }}
 for(const j of [-1,1])for(const k of [-1,1]){a.box(j*5.95,-h/2,k*5.95,1.1,h,1.1,stone);b.box(j*5.1,1.25,k*5.1,1,1.5,1,stone);b.add(new T.ConeGeometry(.78,1.9,4).rotateY(Math.PI/4),0x546359,j*5.1,2.95,k*5.1);b.add(new T.SphereGeometry(.17,8,6),brass,j*5.1,3.95,k*5.1)}
 a.box(0,-h+1,0,12.9,2,12.9,stone)
 b.box(0,0,0,12.4,.5,12.4,stone);b.box(0,.38,0,11.4,.3,11.4,0x546359)
 for(const j of [-1,1])for(let k=-3.4;k<=3.5;k+=.85){b.drum(k,.95,j*5.2,.1,.8,stone,6);b.drum(j*5.2,.95,k,.1,.8,stone,6)}
 for(const j of [-1,1]){b.box(0,1.42,j*5.2,9,.16,.36,stone);b.box(j*5.2,1.42,0,.36,.16,9,stone)}
 for(let j of [-1,1]){
 b.add(new T.CylinderGeometry(4.6,4.6,.55,48).rotateX(Math.PI/2),cream,0,-3,j*6.2)
 ring(b,4.5,.26,-3,j*6.5,brass)
 for(let l=0;l<12;l++){const t=l*Math.PI/6;b.box(3.7*Math.sin(t),-3+3.7*Math.cos(t),j*6.55,.24,.74,.18,iron,-t)}
 b.rod([0,-3,j*6.7],[2,-1,j*6.7],.17,iron);b.rod([0,-3,j*6.7],[-1.5,-3,j*6.7],.23,iron)
 }
 }else if(i===3){
 a.drum(0,-h/2-1,0,2.2,h-2,iron)
 for(const j of [-1,1]){
 ring(a,28,.42,0,j*1.35,cream,80);ring(a,26.6,.22,0,j*1.35,iron,80)
 }
 for(let l=0;l<24;l++){const t=l*Math.PI/12,X=28*Math.sin(t),Y=28*Math.cos(t)
 a.rod([0,0,-2],[X,Y,1],.06,zinc);a.rod([0,0,2],[X,Y,-1],.06,zinc)
 const next=(l+1)*Math.PI/12;for(const s of [-1,1])a.rod([28*Math.sin(t),28*Math.cos(t),s*1.35],[26.6*Math.sin(next),26.6*Math.cos(next),-s*1.35],.08,cream)
 // Rounded glass capsule outside the rim, always upright.
 const X2=X*1.075,Y2=Y*1.075;a.add(new T.SphereGeometry(1,18,12).scale(1.7,1.45,2.7),glass,X2,Y2,0);a.add(new T.SphereGeometry(1,18,4,0,6.2832,2.1,1.05).scale(1.76,1.5,2.76),cream,X2,Y2,0)
 for(const z of [-1.35,0,1.35])a.add(new T.TorusGeometry(1,.035,6,28).scale(1.72*Math.sqrt(1-(z/2.7)**2),1.47*Math.sqrt(1-(z/2.7)**2),1),cream,X2,Y2,z)
 a.add(new T.TorusGeometry(1,.03,6,32).rotateY(Math.PI/2).scale(1,1.47,2.72),cream,X2,Y2,0)}
 for(const j of [-1,1])for(const k of [-1,1])a.rod([0,0,j*2],[k*16,-h,j*9],.75,cream)
 a.box(0,-h+.6,0,38,1.2,22,stone);a.box(0,-h+1.5,0,30,.6,9,concrete)
 // Everything on the wheel that looks solid is solid: base, hub, rim and cabins.
 solid(x,z,19,11,1.2);solid(x,z,15,4.5,1.8)
 solid(x,z,3,4,h+.8,h-1.8);solid(x,z,2.1,4,h+2.4,h-3.4)
 for(let l=0;l<96;l++){const t=l*Math.PI/48,X=28*Math.sin(t),Y=28*Math.cos(t),up=.95*Math.abs(Math.sin(t))+.42;solid(x+X,z,.95*Math.abs(Math.cos(t))+.42,1.77,h+Y+up,h+Y-up)}
 for(let l=0;l<24;l++){const t=l*Math.PI/12,X=30.1*Math.sin(t),Y=30.1*Math.cos(t);solid(x+X,z,1.35,2.2,h+Y+1.35,h+Y-1.4)}
 b.add(new T.CylinderGeometry(3,3,8,24).rotateX(Math.PI/2),iron,0,-1,0)
 ring(b,2,.42,-1,4,red)
 for(let j=0;j<10;j++)b.box(2.64*Math.cos(j*.628),2.64*Math.sin(j*.628)-1,4.1,.26,.26,.23,cream)
 }else if(i===4){
 a.drum(0,-h/2-7,0,5,h-14,brick)
 frame(3.6,7)
 b.drum(0,-3,0,6,7,0x867159,36)
 for(let j=0;j<36;j++){
 const f=j*Math.PI/18
 b.rod([5.99*Math.sin(f),-6,5.99*Math.cos(f)],[5.99*Math.sin(f),.5,5.99*Math.cos(f)],.046,iron)
 }
 for(let y=-6;y<1;y+=1.4)b.drum(0,y,0,6.14,.2,iron,36)
 b.add(new T.ConeGeometry(6.4,1.2,36),0x546359,0,1,0);b.drum(0,1.6,0,.5,.5,zinc,12)
 for(const s of [-1,1])a.rod([5.2,-h,s*.3],[5.2,-7,s*.3],.05,zinc);for(let y=-h+.5;y<-7;y+=.6)a.rod([5.2,y,-.3],[5.2,y,.3],.03,zinc)
 a.rod([-1,-14,0],[-1,-6,0],.35,iron);for(let y=-h+3;y<-14;y+=4)a.drum(0,y,0,5.12,.3,stone,28)
 a.drum(0,-14,0,5.3,.4,stone,28)
 }else if(i===5){
 frame(2,10)
 for(const j of [-1,1])for(const z of [-2.2,2.2]){a.add(new T.CylinderGeometry(.62,.62,.2,18).rotateZ(Math.PI/2),iron,j*1.4,.9,z);a.add(new T.CylinderGeometry(.2,.2,.3,10).rotateZ(Math.PI/2),orange,j*1.4,.9,z)}
 a.box(0,.2,0,5,.3,5.4,iron)
 const side=[[-2.3,-2.5],[2.3,-2.5],[2.6,-1.6],[2.45,.2],[2,.55],[-2,.55],[-2.45,.2],[-2.6,-1.6]]
 b.hull(side,4,glass,.25);b.hull([[-2.36,-2.55],[2.36,-2.55],[2.64,-1.55],[-2.64,-1.55]],4.12,red,.1);b.hull([[-2.44,.16],[2.44,.16],[2.05,.62],[-2.05,.62]],4.12,red,.1)
 for(const s of [-1,1])for(const x of [-2.45,-.75,.75,2.45])b.box(x,-.7,s*2.03,.12,1.75,.08,cream)
 for(const s of [-1,1]){b.box(s*2.55,-.7,0,.08,1.75,.12,cream);b.box(0,-1.62,s*2.07,5.1,.1,.06,cream);b.rod([s*1.6,.6,0],[0,1.8,0],.13,iron)}
 }else if(i===6){
 frame(3,6)
 a.box(0,-h/2-3,0,3.4,h-6,3.4,brick) // stair core
 a.box(0,-4.1,0,7.2,3.8,7.2,brick);a.box(0,-2.1,0,8.2,.3,8.2,stone);a.box(0,-1.1,0,7,1.9,7,glass);a.box(0,-5.9,0,9,.24,9,concrete)
 for(const s of [-1,1]){
 for(let k=-3;k<=3;k++){a.box(k*1.16,-1.1,s*3.53,.12,1.9,.1,cream);a.box(s*3.53,-1.1,k*1.16,.1,1.9,.12,cream)}
 for(const y of [-1.95,-1.1,-.25]){a.box(0,y,s*3.54,7.1,.1,.12,cream);a.box(s*3.54,y,0,.12,.1,7.1,cream)}
 for(let k=-4.4;k<=4.5;k+=1.1){a.box(k,-5.3,s*4.4,.06,1.1,.06,iron);a.box(s*4.4,-5.3,k,.06,1.1,.06,iron)}
 a.box(0,-4.75,s*4.4,8.8,.07,.07,iron);a.box(s*4.4,-4.75,0,.07,.07,8.8,iron)
 for(let k=0;k<8;k++)a.box(s*3.4,-8-k*1.6,3.3,.93,.17,.34,brass)
 }
 b.box(0,0,0,9.4,.4,9.4,iron);for(let j=-4;j<=4;j++)b.box(j,.25,0,.09,.16,9.2,zinc)
 b.box(0,.4,0,3,.5,9.2,zinc)
 for(const s of [-1,1]){
 b.drum(3*s,1.6,2,.1,2.6,iron,10);b.box(3*s+.95*s,2.4,2,2,.42,.1,red,.35*s);b.box(3*s+1.6*s,2.6,2.02,.22,.42,.12,cream,.35*s)
 for(const y of [1.5,1.95])b.add(new T.CylinderGeometry(.18,.18,.2,12).rotateX(Math.PI/2),y>1.6?0xc21a12:0x2a8a4a,3*s,y,2.14)
 }
 }else if(i===7){
 frame(5.8,10)
 for(let y=-h;y<=0;y+=10)a.box(0,y-.22,0,12.4,.44,12.4,concrete)
 for(let y=-h;y<0;y+=5)if(y%10)a.box(0,y-.15,0,11.4,.3,11.4,concrete)
 // Concrete lift core, glazed lower floors and orange nets higher up. The shape is solid, so it must look solid.
 a.box(0,-h/2,0,6.6,h,6.6,stone)
 for(let y=-h,n=0;y<0;y+=5,n++)for(let s=0;s<4;s++){
 const t=s%2?1:-1,x=s<2,d=5.5,open=n>11&&(n*7+s*5)%3===0
 if(open)continue
 const c=n<13?glass:n<24?0x9a9d98:orange,D=n<13?d:d+.3
 a.box(x?t*D:0,y+2.5,x?0:t*D,x?.1:10.6,n<13?4.5:4.2,x?10.6:.1,c)
 if(n<13)for(let k=-2;k<=2;k++)a.box(x?t*(d+.08):k*2.1,y+2.5,x?k*2.1:t*(d+.08),x?.1:.12,4.5,x?.12:.1,iron)
 }
 // Builders' hoist on one side.
 for(const k of [-1,1])a.box(-6.4,-h/2,k*.7,.14,h,.14,orange);for(let y=-h;y<0;y+=2)a.box(-6.4,y,0,.08,.08,1.4,orange);a.box(-6.9,-42,0,1,2.4,1.5,orange)
 for(const j of [-1,1])for(const k of [-1,1])for(let q=0;q<4;q++)a.rod([j*(5+q%2*.4),0,k*(5+(q>>1)*.4)],[j*(5+q%2*.4),1,k*(5+(q>>1)*.4)],.03,0x6b4a35)
 for(let k=-5;k<=5;k+=2.5)for(const s of [-1,1]){a.box(k,.55,s*5.9,.05,1.1,.05,orange);if(s<0)a.box(s*5.9,.55,k,.05,1.1,.05,orange)} // open on the east side, where she steps off
 for(const s of [-1,1])for(const y of [.55,1.08]){a.box(0,y,s*5.9,11.8,.05,.05,orange);if(s<0)a.box(s*5.9,y,0,.05,.05,11.8,orange)}
 for(let j of [-1,1])for(let k of [-1,1]){
 for(let q=-7;q<7;q+=2)b.rod([k*7,-.7,q],[k*7,.7,q+2],.15,cream)
 b.box(0,j*.72,k*7,15,.42,.55,brass);b.box(k*7,j*.72,0,.55,.42,15,brass)
 for(let q=-7;q<7;q+=2)b.rod([q,-.7,k*7],[q+2,.7,k*7],.13,iron)
 }
 }else b.box(0,0,0,.01,.01,.01,iron)
 if(i){const base=a.build();base.position.set(x,h,z);scene.add(base);walls.push(base)}
 const o=b.build(true,true);scene.add(o)
 // What she stands on at the other places, as high as it is drawn. The damaged parts sit half a metre up.
 for(const [w,d,top,low] of standing[i]??[])solid(x,z,w,d,h+top,h+low)
 light.box(0,1.04,0,2.7,.1,.35,0xffffff)
 for(const s of [-1,1])light.box(s*1.55,1.18,0,.29,.52,.42,0xffffff)
 const beacon=light.build(false,true);if(i===3)beacon.position.z=4.5;o.add(beacon)
 return {o,beacon}
})
export const props=jobs.map(j=>j.o)
export function signals(active:number,held:Iterable<number>,lost:Set<number>,t:number){
 const safe=new Set(held)
 jobs.forEach(({o,beacon},i)=>{
 const risk=active===i&&!safe.has(i),down=lost.has(i)
 beacon.visible=i>0&&(risk||safe.has(i)||down)
 beacon.material.emissive.setHex(down?0xb01f10:safe.has(i)?0x00b766:0xff6600)
 beacon.material.color.copy(beacon.material.emissive)
 beacon.material.emissiveIntensity=risk?1+.9*Math.sin(t*10):.55
 if(i&&i<7&&down){o.rotation.z=-.86;o.position.y=C.points[i][1]-6;o.position.x=C.points[i][0]+6}
 })
}