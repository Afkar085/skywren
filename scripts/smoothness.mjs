// Measures how evenly the camera and the body move from frame to frame during the same flight.
// "jerk" is the change of speed between two frames, as a share of the speed. Lower is smoother.
import {createPlayer,launchBrowser} from './player.mjs'
const b=await launchBrowser()
try{
 const p=await createPlayer(b,'?scene=flight')
 await p.page.mouse.click(600,300);await p.page.waitForTimeout(500)
 await p.page.evaluate(()=>{window.__rows=[];const f=t=>{const g=window.__game;window.__rows.push([t,g.position.x,g.position.y,g.position.z,...(window.__view?.()??[])]);requestAnimationFrame(f)};requestAnimationFrame(f)})
 await p.keys(['Space']);await p.page.waitForTimeout(1500);await p.keys([]);await p.page.waitForTimeout(1200)
 await p.keys(['w']);await p.page.waitForTimeout(1500);await p.keys(['w','Shift']);await p.page.waitForTimeout(1200)
 for(let i=0;i<20;i++){await p.mouse(12,0);await p.page.waitForTimeout(30)}
 await p.page.waitForTimeout(500);await p.keys([]);await p.page.waitForTimeout(2500)
 const rows=await p.page.evaluate(()=>window.__rows)
 const report=(name,at)=>{
 let sum=0,n=0,worst=0
 for(let i=2;i<rows.length;i++){
 const d=(a,b)=>Math.hypot(...[0,1,2].map(k=>rows[a][at+k]-rows[b][at+k]))/Math.max(1,rows[a][0]-rows[b][0])*1000
 const v=d(i,i-1),u=d(i-1,i-2);if(Math.max(u,v)<3)continue
 const j=Math.abs(v-u)/Math.max(u,v);sum+=j;n++;worst=Math.max(worst,j)
 }
 console.log(name.padEnd(8),'mean jerk',(sum/n*100).toFixed(2)+'%','frames',n)
 }
 if(rows[0].length>4){report('camera',4);report('hero',7)}else console.log('no __view in this build')
 console.log('errors',p.errors)
}finally{await b.close()}
