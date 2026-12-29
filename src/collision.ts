import {C} from './config'
import {solids,movers,V,type Solid} from './world'
const grid=new Map<number,Solid[]>()
function cells(x:number,z:number,r:number,fn:(k:number)=>void){
 for(let i=Math.floor((x-r)/C.cell);i<=Math.floor((x+r)/C.cell);i++)
 for(let j=Math.floor((z-r)/C.cell);j<=Math.floor((z+r)/C.cell);j++)fn(i*100+j)
}
// Built at the first step, when every part of the city has added its solid shapes.
function build(){for(const s of solids)cells(s.x,s.z,Math.max(s.w,s.d),k=>{const list=grid.get(k);if(list)list.push(s);else grid.set(k,[s])})}
/** `step` is how high a ledge she walks up without jumping. */
export function move(p:InstanceType<typeof V>,v:InstanceType<typeof V>,dt:number,step=0){
 if(!grid.size)build()
 let impact=0,floor=0,ride:(typeof movers)[number]|undefined
 // Sweep in increments smaller than the pilot radius, resolve each contact.
 const steps=Math.max(1,Math.ceil(v.length()*dt/(C.radius*.5)))
 for(let i=0;i<steps;i++){
 const old=p.y
 p.addScaledVector(v,dt/steps)
 floor=0;ride=undefined
 const touch=(b:Solid)=>{
 const x=p.x-b.x,z=p.z-b.z
 const n=new V(b.round?x:x-Math.max(-b.w,Math.min(b.w,x)),0,b.round?z:z-Math.max(-b.d,Math.min(b.d,z)))
 const depth=C.radius+(b.round?b.w:0)-n.length()
 if(depth<=0)return
 if(b.base!==undefined){
 if(p.y+C.height<=b.base)return
 if(old+C.height<=b.base){p.y=b.base-C.height;v.y=Math.min(0,v.y);return}
 }
 if(old>=b.h-.00001-step){if(b.h>floor){floor=b.h;ride=undefined};return}
 n.normalize();p.addScaledVector(n,depth+.00001)
 const inward=v.dot(n)
 if(inward<0){
 const hard=v.length()>=C.hit
 if(hard)impact=Math.max(impact,v.length())
 v.addScaledVector(n,-inward*(hard?1+C.rebound:1))
 }
 }
 cells(p.x,p.z,C.radius,k=>{for(const b of grid.get(k)??[])touch(b)})
 for(const m of movers)if(Math.abs(m.x-p.x)<9&&Math.abs(m.z-p.z)<9){const was=floor;touch(m);if(floor>was)ride=m}
 p.y=Math.max(floor,p.y)
 }
 return {impact,floor,ride:p.y<=floor?ride:undefined}
}
