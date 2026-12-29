import './hud.css'
import {R} from './config'
import {best} from './rules'
import {isTouch} from './touch'

export const names=['Workshop','Footbridge','Clock tower','Observation wheel','Water tank','Cable car','Signal tower','Unfinished tower']
export const labels=['','Helmet','Left arm','Right arm','Back unit','Left boot','Right boot']
const lost=['','no markers','slower turns','slower turns','slower','slower, leans','slower, leans']
// The wheel follows the body: helmet on top, arms beside it, boots below, back unit at the bottom.
export const wheelAngle=[0,-90,-150,-30,90,150,30].map(d=>d*Math.PI/180)
const areaRadius=120,wheelRadius=130

export type HudView={
 goal:string, hurt:boolean, boss:number|null, aim:{lock:{x:number,y:number,size:number}|null}|null,
 timer:number|null, pieces:number[]|null, energy:number, empty:boolean, prompt:string, toast:string,
 menuKey:string, menu:()=>string,
 wheel:{site:number,pick:number}|null,
 crown:{x:number,y:number,ringX:number,ringY:number,good:boolean,progress:number}|null
}

export function createHud(root:HTMLElement,press:(key:string)=>void){
 root.innerHTML=`<div id="hud" hidden><div id="timer"></div>
 <svg id="suit" viewBox="0 0 38 60"><rect class="core" x="13" y="16" width="12" height="20" rx="2"/>
 <rect data-id="1" x="13" y="2" width="12" height="12" rx="5"/><rect data-id="2" x="4" y="17" width="6" height="20" rx="2"/><rect data-id="3" x="28" y="17" width="6" height="20" rx="2"/>
 <rect data-id="4" x="16" y="20" width="6" height="12" rx="1"/><rect data-id="5" x="12" y="39" width="6" height="18" rx="2"/><rect data-id="6" x="20" y="39" width="6" height="18" rx="2"/></svg>
 <div id="boost"><i></i></div></div>
 <div id="goal"></div><div id="boss" hidden><b>The Grinder</b><div><i></i></div></div><div id="aim" hidden><u></u><s hidden></s></div><div id="hurt"></div>
 <div id="toast"></div><div id="prompt"></div><div id="wheel" hidden></div>
 <div id="crown" hidden><div class="area"></div><div class="ring"></div><div class="dot"></div><div class="bar"><i></i></div></div>
 <div id="menu"></div>`
 const find=<E extends Element=HTMLElement>(q:string)=>root.querySelector(q) as unknown as E
 const hud=find('#hud'),timer=find('#timer'),suit=find<SVGElement>('#suit'),boost=find('#boost'),bar=find('#boost i')
 const toast=find('#toast'),prompt=find('#prompt'),wheel=find('#wheel'),crown=find('#crown'),menu=find('#menu')
 const goal=find('#goal'),boss=find('#boss'),bossBar=find('#boss i'),aim=find('#aim'),lock=find('#aim s'),hurt=find('#hurt')
 const ring=find('#crown .ring'),dot=find('#crown .dot'),push=find('#crown .bar i')
 ring.style.width=ring.style.height=2*R.tolerance*areaRadius+'px'
 ring.style.margin=-R.tolerance*areaRadius+'px'
 root.addEventListener('click',e=>{
 const button=(e.target as Element).closest<HTMLButtonElement>('button[data-key]')
 if(button&&!button.disabled)press(button.dataset.key!)
 })
 // Only touch the page when a value changed. Rebuilding it every frame lost clicks and made garbage.
 const shown=new Map<string,string>()
 const changed=(key:string,value:string)=>{if(shown.get(key)===value)return false;shown.set(key,value);return true}
 const text=(el:HTMLElement,value:string)=>{if(changed(el.id,value))el.textContent=value}

 const wheelButtons=(site:number,pieces:number[])=>'<div class="back"></div><em>Leave one piece<br>★ Best · +'+R.extra+' s<br>'+(isTouch?'Use cancels':'1–6 · E cancels')+'</em>'+R.ids.map(id=>{
 const a=wheelAngle[id],x=Math.cos(a)*wheelRadius,y=Math.sin(a)*wheelRadius,good=best(site,id),left=pieces.includes(id)
 return `<button data-key="Digit${id}" data-id="${id}" class="${good?'best':''}" style="left:${x.toFixed()}px;top:${y.toFixed()}px"${left?'':' disabled'}>${id} ${labels[id]}<small>${!left?'in use':(good?'★ ':'')+lost[id]}</small></button>`
 }).join('')
 menu.innerHTML='<section></section>'
 timer.textContent='30';prompt.textContent='E · Save';wheel.innerHTML=wheelButtons(1,[1,2,3,4,5])

 return {
 draw(v:HudView){
 hud.hidden=!v.pieces
 text(goal,v.goal)
 boss.hidden=v.boss===null;if(v.boss!==null)bossBar.style.transform=`scaleX(${v.boss.toFixed(3)})`
 aim.hidden=!v.aim;lock.hidden=!v.aim?.lock
 if(v.aim?.lock){const l=v.aim.lock;lock.style.transform=`translate(${l.x.toFixed(1)}px,${l.y.toFixed(1)}px)`;lock.style.setProperty('--r',l.size.toFixed()+'px')}
 if(changed('hurt',String(v.hurt)))hurt.className=v.hurt?'on':''
 timer.hidden=v.timer===null
 if(v.timer!==null){
 text(timer,String(Math.ceil(Math.max(0,v.timer))))
 timer.classList.toggle('low',v.timer<=R.low)
 }
 if(v.pieces&&changed('suit',v.pieces.join()))suit.querySelectorAll('[data-id]').forEach(r=>r.classList.toggle('gone',!v.pieces!.includes(Number(r.getAttribute('data-id')))))
 bar.style.transform=`scaleX(${(v.energy/100).toFixed(3)})`
 boost.classList.toggle('empty',v.empty)
 text(toast,v.toast);text(prompt,v.prompt)
 if(changed('menu',v.menuKey))menu.innerHTML=v.menuKey?v.menu():''
 wheel.hidden=!v.wheel
 if(v.wheel&&v.pieces){
 const {site,pick}=v.wheel
 if(changed('wheel',site+':'+v.pieces.join()))wheel.innerHTML=wheelButtons(site,v.pieces)
 if(changed('pick',site+':'+pick+':'+v.pieces.join()))wheel.querySelectorAll('button').forEach(b=>b.classList.toggle('pick',Number(b.dataset.id)===pick))
 }
 crown.hidden=!v.crown
 if(v.crown){
 const c=v.crown
 ring.style.transform=`translate(${c.ringX*areaRadius}px,${c.ringY*areaRadius}px)`
 dot.style.transform=`translate(${c.x*areaRadius}px,${c.y*areaRadius}px)`
 ring.classList.toggle('good',c.good)
 push.style.transform=`scaleX(${c.progress.toFixed(3)})`
 }
 }
 }
}
