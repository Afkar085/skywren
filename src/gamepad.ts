import {C} from './config'
// Standard gamepad. Buttons act like keys, sticks give values from 0 to 1.
// A jump and up, B down, X use, Y scan, LB roll, RB fire, RT boost, d-pad up suit on or off, Start pause.
const buttons:Record<number,string>={0:'Space',1:'KeyC',2:'KeyE',3:'KeyR',4:'KeyQ',5:'KeyG',7:'ShiftLeft',8:'KeyM',9:'Escape',12:'KeyF'}
const values=new Map<string,number>()
const was=new Set<number>()
export const pad={
 connected:false,lookX:0,lookY:0,
 value:(key:string)=>values.get(key)??0,
 /** Reads the first connected pad. `press` runs once for each button that went down. */
 poll(press:(key:string,button:number)=>void){
 const p=navigator.getGamepads?.().find(p=>p?.connected&&p.mapping==='standard')
 values.clear();pad.connected=!!p;pad.lookX=pad.lookY=0
 if(!p){was.clear();return}
 const stick=(i:number)=>{
 const x=p.axes[i]??0,y=p.axes[i+1]??0,length=Math.hypot(x,y)
 if(length<C.dead)return [0,0]
 const scale=(Math.min(1,length)-C.dead)/(1-C.dead)/length
 return [x*scale,y*scale]
 }
 const [x,y]=stick(0);[pad.lookX,pad.lookY]=stick(2)
 values.set('KeyD',Math.max(0,x)).set('KeyA',Math.max(0,-x)).set('KeyS',Math.max(0,y)).set('KeyW',Math.max(0,-y))
 p.buttons.forEach((b,i)=>{
 const on=b.pressed||b.value>.5
 if(on&&buttons[i])values.set(buttons[i],1)
 if(on&&!was.has(i)){was.add(i);press(buttons[i]??'',i)}
 if(!on)was.delete(i)
 })
 }
}
