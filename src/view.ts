import * as T from 'three'
import {C,S} from './config'
const {damp,lerp,degToRad,clamp}=T.MathUtils

export type Shot={eye:T.Vector3,look:T.Vector3,back:number}
export type Pose={
 /** position between two simulation steps */ at:T.Vector3, dir:T.Vector3, speed:number, thrust:number,
 bank:number, lean:number, roll:number, rollSide:number, walking:boolean, grounded:boolean,
 yaw:number, pitch:number, shake:number, time:number, zoom:number, freeYaw:number, freePitch:number
}
const UP=new T.Vector3(0,1,0)

/** Turns the simulation state into a smooth body pose and follow camera. Nothing here changes the game. */
export function createView(camera:T.PerspectiveCamera,hero:T.Object3D,walls:T.Object3D[]){
 const ray=new T.Raycaster(),body=new T.Quaternion(),want=new T.Quaternion(),spin=new T.Quaternion()
 const euler=new T.Euler(0,0,0,'YXZ'),forward=new T.Vector3(),axis=new T.Vector3(),centre=new T.Vector3(),offset=new T.Vector3()
 let distance:number=C.foot,fov:number=C.narrow,room=1,heading=0,bob=0,bank=0,fresh=true

 function pose(s:Pose,dt:number){
 if(Math.hypot(s.dir.x,s.dir.z)>.1)heading=Math.atan2(-s.dir.x,-s.dir.z)
 // Upright in hover, almost flat at full speed. Thrust starts the lean just before she moves.
 const flat=s.walking?0:clamp(s.speed/C.boost*C.flat+s.thrust*C.leanFirst*(1-s.speed/C.boost),0,C.flatMax)
 const tilt=(Math.PI/2-Math.asin(clamp(s.dir.y,-1,1)))*flat
 want.setFromEuler(euler.set(-tilt,heading,0))
 body.slerp(want,fresh?1:1-Math.exp(-C.bodyFollow*dt))
 bank=fresh?0:damp(bank,s.walking?0:s.bank,C.bankFollow,dt)
 // Bank and barrel roll turn around the direction of travel.
 axis.set(-Math.sin(heading),0,-Math.cos(heading))
 if(!s.walking&&s.speed>1)axis.lerp(s.dir,clamp(s.speed/C.hit,0,1)).normalize()
 const n=1-s.roll/C.roll,turn=s.roll>0?s.rollSide*n*n*(3-2*n)*Math.PI*2:0
 spin.setFromAxisAngle(axis,turn-bank*degToRad(C.bank)-s.lean)
 hero.quaternion.copy(body).premultiply(spin)
 bob=damp(bob,s.walking?0:clamp(1-s.speed/C.soft,0,1),C.bobFollow,dt)
 hero.position.copy(s.at);hero.position.y+=1+C.bob*bob*Math.sin(s.time*2)
 }

 function follow(s:Pose,dt:number){
 const fast=clamp((s.speed-C.cruise)/(C.boost-C.cruise),0,1)
 distance=damp(distance,Math.max(1.35,(s.walking?C.foot:lerp(C.cam,C.far,fast))*s.zoom),fresh?1e6:C.camFollow*2,dt)
 fov=damp(fov,s.walking?C.narrow:lerp(C.fov,C.wide,fast),fresh?1e6:C.camFollow,dt)
 forward.set(0,0,-1).applyEuler(euler.set(clamp(s.pitch+s.freePitch,-C.pitch,C.pitch),s.yaw+s.freeYaw,0))
 centre.copy(s.at);centre.y+=1
 offset.copy(forward).multiplyScalar(-distance);offset.y+=C.eye*Math.min(1,s.zoom)*(1-.75*Math.min(1,Math.abs(s.freeYaw)))
 const length=offset.length();offset.normalize()
 ray.set(centre,offset);ray.far=length+C.camGap
 const hit=ray.intersectObjects(walls,false)[0]
 // Move in at once so a wall never covers the view, and drift back out slowly.
 const free=hit?Math.max(.05,hit.distance-C.camGap)/length:1
 room=free<room||fresh?free:damp(room,free,C.camOut,dt)
 camera.position.copy(centre).addScaledVector(offset,length*room)
 camera.position.y=Math.max(.2,camera.position.y)+s.shake
 camera.up.copy(UP);camera.lookAt(centre.addScaledVector(forward,3))
 camera.rotateZ(bank*degToRad(C.camRoll)*clamp(s.speed/C.cruise,0,1))
 camera.fov=fov
 }
 return {
 update(s:Pose,dt:number){pose(s,dt);follow(s,dt);fresh=false},
/** Shows a scripted shot. `back` swings the camera around her to where the follow camera already is. */
 show(shot:Shot,at:T.Vector3){
 camera.up.copy(UP)
 if(!shot.back){fresh=true;camera.position.copy(shot.eye);camera.lookAt(shot.look);camera.fov=S.fovShot;return}
 const k=shot.back,polar=(p:T.Vector3)=>({a:Math.atan2(p.x-at.x,p.z-at.z),r:Math.hypot(p.x-at.x,p.z-at.z),y:p.y-at.y}),from=polar(shot.eye),to=polar(camera.position)
 let turn=to.a-from.a;turn=Math.atan2(Math.sin(turn),Math.cos(turn))
 const a=from.a+turn*k,r=lerp(from.r,to.r,k)+S.swingOut*Math.sin(Math.PI*k),y=lerp(from.y,to.y,k)+S.swingUp*Math.sin(Math.PI*k)
 // `centre` still holds the point the follow camera looks at.
 offset.lerpVectors(shot.look,centre,k);camera.position.set(at.x+Math.sin(a)*r,at.y+y,at.z+Math.cos(a)*r);camera.lookAt(offset);camera.fov=lerp(S.fovShot,camera.fov,k)
 },
 /** Skip all smoothing on the next frame, after a restart or a camera cut. */
 snap(){fresh=true}
 }
}
