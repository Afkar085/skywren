import './touch.css'
// Simple phone controls: left stick, drag anywhere on the right to look, and buttons. They act like keys.
export const isTouch=matchMedia('(hover: none) and (pointer: coarse)').matches
const values=new Map<string,number>()
const REACH=56
export const touch={value:(key:string)=>values.get(key)??0,show:(_on:boolean,_training:boolean)=>{}}

export function setupTouch(press:(key:string)=>void,look:(dx:number,dy:number)=>void){
 if(!isTouch)return
 const root=document.createElement('div')
 root.id='touch';root.hidden=true
 root.innerHTML='<div class="look"></div><div class="stick"><i></i></div><button data-hold="Space">Up</button><button data-hold="KeyC">Down</button><button data-hold="ShiftLeft">Boost</button><button data-hold="KeyE">Use</button><button data-hold="KeyG">Fire</button><button data-hold="Escape">Pause</button>'
 root.insertAdjacentHTML('beforeend','<button data-hold="KeyQ">Roll</button><button data-hold="KeyR">Scan</button><button data-hold="Enter" hidden>Skip</button>')
 const skip=root.querySelector<HTMLButtonElement>('[data-hold=Enter]')!
 // Below the menus and the wheel, so their buttons can still be tapped.
 document.querySelector('#ui')!.before(root)
 const stick=root.querySelector<HTMLElement>('.stick')!,knob=stick.querySelector('i')!,area=root.querySelector<HTMLElement>('.look')!
 const release=()=>{for(const k of ['KeyW','KeyA','KeyS','KeyD'])values.delete(k);knob.style.transform=''}
 const steer=(e:PointerEvent)=>{
 const r=stick.getBoundingClientRect()
 let x=(e.clientX-r.left-r.width/2)/REACH,y=(e.clientY-r.top-r.height/2)/REACH
 const length=Math.max(1,Math.hypot(x,y));x/=length;y/=length
 knob.style.transform=`translate(${x*REACH}px,${y*REACH}px)`
 values.set('KeyD',Math.max(0,x)).set('KeyA',Math.max(0,-x)).set('KeyS',Math.max(0,y)).set('KeyW',Math.max(0,-y))
 }
 stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);steer(e)}
 stick.onpointermove=e=>{if(stick.hasPointerCapture(e.pointerId))steer(e)}
 stick.onpointerup=stick.onpointercancel=release
 let lastX=0,lastY=0
 area.onpointerdown=e=>{area.setPointerCapture(e.pointerId);lastX=e.clientX;lastY=e.clientY}
 area.onpointermove=e=>{if(!area.hasPointerCapture(e.pointerId))return;look((e.clientX-lastX)*2,(e.clientY-lastY)*2);lastX=e.clientX;lastY=e.clientY}
 root.querySelectorAll<HTMLElement>('[data-hold]').forEach(b=>{
 const key=b.dataset.hold!
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);values.set(key,1);press(key)}
 b.onpointerup=b.onpointercancel=()=>values.delete(key)
 })
 touch.show=(on,training)=>{
 if(skip.hidden===training)skip.hidden=!training
 if(root.hidden===!on)return
 root.hidden=!on
 if(!on){values.clear();release()}
 }
}
