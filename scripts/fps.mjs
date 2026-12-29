// Real frame rate in five moments of the game. usage: node scripts/fps.mjs [width height] [query]
import {base,launchBrowser} from './player.mjs'
const [w=1920,h=1080,extra='']=process.argv.slice(2),b=await launchBrowser()
try{
 const p=await b.newPage({viewport:{width:+w,height:+h}}),k=p.keyboard,errors=[];p.on('pageerror',e=>errors.push(e.message))
 const open=async q=>{const t=Date.now();await p.goto(base+'/'+q+extra);await p.waitForFunction(()=>window.__game?.frames>5,null,{timeout:40000});return Date.now()-t}
 const rate=async(name,ms=2500)=>{
  const r=await p.evaluate(ms=>new Promise(done=>{const a=[];let last=performance.now();const end=last+ms,f=t=>{a.push(t-last);last=t;if(t<end)requestAnimationFrame(f);else done(a.slice(2))};requestAnimationFrame(f)}),ms)
  r.sort((a,b)=>a-b);const g=await p.evaluate(()=>({calls:__game.drawCalls,tris:__game.triangles,detail:__game.detail}));console.log(name.padEnd(10),'fps',(1000*r.length/r.reduce((a,b)=>a+b,0)).toFixed(0).padStart(4),' 95% under',r[Math.floor(r.length*.95)].toFixed(0)+' ms',' longest',r.at(-1).toFixed(0)+' ms',' calls',g.calls,' triangles',g.tris,' detail step',g.detail)
 }
 console.log(w+'x'+h,'load ms',await open('?scene=workshop'));await p.waitForTimeout(6000);await rate('workshop')
 await open('?scene=suitup');await rate('suit up',6500)
 await open('?scene=rescue&seed=123');await p.waitForTimeout(8000);await rate('hover')
 await k.down('w');await p.waitForTimeout(1200);await rate('cruise',2000);await k.down('Shift');await p.waitForTimeout(800);await rate('boost',2000)
 console.log('errors',errors)
}finally{await b.close()}
