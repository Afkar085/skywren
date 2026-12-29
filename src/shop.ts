import {Assembly} from './assembly'
import {scene,walls,solids} from './world'
import {C} from './config'
const [x,y,z]=C.points[0]
const doors=[new Assembly(),new Assembly()],a=new Assembly(),b=new Assembly(),iron=0x36383c,paint=0xef9c33,wood=0x825639,glass=0x5f8493
a.box(0,-.032,0,17,.08,18,0x424449)
for(let i=-8;i<=8;i+=2){
 a.box(i,.012,0,.02,.005,18,iron)
 a.box(0,.012,i,17,.005,.026,iron)
}
for(const s of [-1,1]){
 // The transom carries the door guides when the roof opens.
 a.box(0,4.68,s*8,16.4,.22,.19,iron)
 for(const k of [-8,-4,0,4,8]){
 a.box(s*8,2.45,k,.24,4.9,.26,iron)
 a.box(k,4.7,s*8,.26,.36,.28,paint)
 }
 a.box(s*8,1,0,.3,2,16,0x673d32)
 for(const h of [2,3.65,4.8])a.box(s*8,h,0,.26,.15,16.5,iron)
 a.box(s*6.9,.51,0,1.3,.99,12,0x424b51);a.box(s*6.9,1.05,0,1.35,.12,12,wood)
 for(let i=0;i<6;i++){
 const Z=i*1.78-4.7
 a.box(s*6.2,.54,Z,.05,.8,1.66,0x425a64);a.box(s*6.14,.75,Z,.06,.065,.57,paint)
 a.box(s*6.9,1.28,Z,.68,.36,.77,i%2?iron:paint)
 a.box(s*7.77,1.64,Z,.12,.71,1.5,glass)
 }
 const door=doors[s<0?0:1];door.box(s*4.25,4.75,0,8.5,.26,16,iron)
 for(let i=-7;i<=7;i+=2){
 door.box(s*4.25,4.54,i,8.4,.2,.15,0x716860)
 door.box(s*4.25,4.4,i,3,.05,.16,0xffebb7)
 }
 b.box(s*3,.018,0,.09,.012,11,paint)
 b.box(s*2,.018,-2.2,2,.012,.09,paint)
 solids.push({x:x+s*7.15,z,w:.96,d:8,h:y+4.9,base:y,round:false,})
}
const workshop=a.build(),deck=b.build(false)
for(const o of [workshop,deck]){o.position.set(x,y,z);scene.add(o)}
// Keep the camera clear of the benches without raycasting every tool.
workshop.geometry.computeBoundingBox();walls.push(workshop)

const leaves=doors.map(d=>d.build())
for(const o of leaves)scene.add(o)
export function shop(open:number){
 leaves.forEach((o,i)=>o.position.set(x+(i?1:-1)*open*6,y,z))
}