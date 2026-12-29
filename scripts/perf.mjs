// Measures frame gaps while playing with real keys. usage: node scripts/perf.mjs [seconds]
import {chromium} from 'playwright'
const base=process.env.SKYWREN_URL||'http://127.0.0.1:5173'
const seconds=Number(process.argv[2]||12)
const b=await chromium.launch({channel:'chromium',args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']})
try{
 const p=await b.newPage({viewport:{width:1280,height:720}})
 const errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.addInitScript(()=>{
  window.__gaps=[];window.__long=[]
  let last=performance.now()
  const f=t=>{const d=t-last;last=t;if(d>40)window.__gaps.push([Math.round(t),Math.round(d),window.__game?.state,window.__game?.frames]);requestAnimationFrame(f)}
  requestAnimationFrame(f)
  new PerformanceObserver(l=>l.getEntries().forEach(e=>window.__long.push([Math.round(e.startTime),Math.round(e.duration)]))).observe({entryTypes:['longtask']})
 })
 await p.goto(base+'/?seed=123')
 await p.waitForFunction(()=>window.__game?.frames>30)
 const gpu=await p.evaluate(()=>{const c=document.createElement('canvas').getContext('webgl2'),e=c.getExtension('WEBGL_debug_renderer_info');return c.getParameter(e.UNMASKED_RENDERER_WEBGL)})
 const k=p.keyboard
 await k.press('Enter');await k.down('w');await p.waitForTimeout(2500);await k.up('w')
 await k.press('e');await p.waitForTimeout(300);await k.press('e')
 await k.down('Space');await p.waitForTimeout(1500);await k.up('Space')
 await k.down('w');await k.down('Shift');await p.waitForTimeout(seconds*1000);await k.up('w');await k.up('Shift')
 console.log(JSON.stringify({gpu,errors,...await p.evaluate(()=>({gaps:window.__gaps,long:window.__long,fps:window.__game.fps,worst:window.__game.worst,calls:window.__game.drawCalls,tris:window.__game.triangles,state:window.__game.state}))},null,0))
}finally{await b.close()}
