import {launchBrowser,createPlayer} from './player.mjs'
import sharp from 'sharp'
const b=await launchBrowser()
try{
 const p=await createPlayer(b,'?seed=123',{width:1920,height:1080}),label=process.argv[2]
 await p.k.press('Enter')
 const {page}=p
 console.log(await page.evaluate(()=>{const gl=document.querySelector('canvas').getContext('webgl2');return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}))
 await page.evaluate(()=>{window.stats={}
 let last=performance.now()
 const frame=t=>{
 const s=__game,k=s.state,a=stats[k]??=[0,0,0,0,0]
 a[0]++;a[1]+=t-last;a[2]=Math.max(a[2],s.drawCalls);a[3]=Math.max(a[3],s.triangles);a[4]=Math.max(a[4],t-last)
 last=t;requestAnimationFrame(frame)}
 requestAnimationFrame(frame)})
 const shot=async name=>sharp(await page.screenshot()).resize(560).jpeg().toFile('evidence/'+label+name+'.jpg')
 await shot('start')
 const end=p.round({plan:(i,s)=>{console.log(i,s.activeRescue,Math.round(s.fps));return 'best'}})
 await p.until(s=>s.state==='rescue'&&s.y>65,30000)
 await shot('city')
 const s=await end
 console.log(s.log,s.won,s.saved,p.errors)
 console.table(await page.evaluate(()=>Object.fromEntries(Object.entries(stats).map(([k,[n,t,c,tr,h]])=>[k,{fps:Math.round(n*1000/t),calls:c,tris:tr,maxGap:Math.round(h)}]))))
 if(!s.won||s.saved!==5||p.errors.length)process.exitCode=1
}finally{await b.close()}