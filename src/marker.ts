import * as T from 'three'
import {H} from './config'
import {rescueSmoke} from './effects'
import {isTouch} from './touch'

// Shows where the active rescue is: a label on the place, or an arrow at the screen edge when it is out of view.
const root=document.createElement('div')
root.id='marker'
root.innerHTML='<i></i><b></b><span></span>'
document.body.append(root)
const [arrow,name,distance]=root.children as unknown as HTMLElement[]

const local=new T.Vector3()
let side=1

export const markerState={visible:false,onScreen:false,x:0,y:0,angle:0,smoke:false}

export function edgePoint(dx:number,dy:number,width:number,height:number,margin:number){
 const length=Math.hypot(dx,dy)||1
 const x=dx/length,y=dy/length
 const t=Math.min((width/2-margin)/Math.max(Math.abs(x),1e-6),(height/2-margin)/Math.max(Math.abs(y),1e-6))
 return {x:width/2+x*t,y:height/2+y*t}
}

export function drawMarker(camera:T.PerspectiveCamera,target:T.Vector3,label:string,metres:number,active:boolean,helmet:boolean,time:number){
 const s=markerState
 s.smoke=active&&!helmet
 rescueSmoke(target,s.smoke,time)
 s.visible=active&&helmet
 root.hidden=!s.visible
 if(!s.visible)return
 camera.updateMatrixWorld()
 local.copy(target).applyMatrix4(camera.matrixWorldInverse)
 const {x,y,z}=local
 const w=innerWidth,h=innerHeight
 // Directly behind the camera the side would flicker, so keep the last one.
 if(z<0||Math.abs(x)>z*H.behind)side=x<0?-1:1
 local.applyMatrix4(camera.projectionMatrix)
 const sx=(local.x+1)*w/2,sy=(1-local.y)*h/2
 s.onScreen=z<0&&sx>H.margin&&sx<w-H.margin&&sy>H.margin&&sy<h-H.margin
 if(s.onScreen){s.x=sx;s.y=sy;s.angle=Math.PI/2}
 else{
 const dx=z<0?x:side*Math.max(Math.abs(x),z)
 // On phones the lower half belongs to the buttons.
 Object.assign(s,edgePoint(dx,-y,w,isTouch?h*H.touchHeight:h,H.margin))
 s.angle=Math.atan2(-y,dx)
 }
 root.classList.toggle('edge',!s.onScreen)
 root.style.transform=`translate(${s.x.toFixed(1)}px,${s.y.toFixed(1)}px)`
 arrow.style.transform=`rotate(${s.angle.toFixed(3)}rad)`
 const text=Math.round(metres)+' m'
 if(name.textContent!==label)name.textContent=label
 if(distance.textContent!==text)distance.textContent=text
}
