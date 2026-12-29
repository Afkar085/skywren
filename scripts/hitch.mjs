// Longest frame in the second around each first-time event: launch, wheel, piece leaving, RECALL, result.
import {createPlayer,launchBrowser} from './player.mjs'
const b=await launchBrowser(),all={}
try{
 for(let n=0;n<Number(process.argv[2]||2);n++){
 const add=(name,gaps)=>(all[name]??=[]).push(Math.max(0,...gaps.map(g=>g[0])))
 const watch=async(name,p,run,ms=700)=>{await p.page.evaluate(()=>{window.__max=0;let l=performance.now();window.__on=true;const f=t=>{window.__max=Math.max(window.__max,t-l);l=t;if(window.__on)requestAnimationFrame(f)};requestAnimationFrame(t=>{l=t;requestAnimationFrame(f)})});await run();await p.page.waitForTimeout(ms);add(name,[[Math.round(await p.page.evaluate(()=>{window.__on=false;return window.__max}))]])}
 let p=await createPlayer(b,'?seed=123');await p.page.waitForTimeout(500)
 await watch('play',p,()=>p.k.press('Enter'));await watch('launch',p,()=>p.suitUp());await p.page.close()
 p=await createPlayer(b,'?scene=recall&seed=5');await p.until(s=>s.state==='crown');await watch('crown',p,async()=>{});await p.page.close()
 p=await createPlayer(b,'?scene=rescue&seed=123&manual');await p.page.waitForTimeout(400);await p.page.evaluate(()=>{window.place({x:390,y:33,z:700});window.advance(1)})
 await watch('wheel',p,()=>p.k.press('e'));await watch('piece',p,()=>p.k.press('1'));await watch('smoke',p,()=>p.page.evaluate(()=>window.advance(300)));await p.page.close()
 }
 for(const [name,v] of Object.entries(all))console.log(name.padEnd(8),v.join(' '),'ms')
}finally{await b.close()}
