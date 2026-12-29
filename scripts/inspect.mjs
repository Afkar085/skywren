import {base,launchBrowser} from './player.mjs'
import sharp from 'sharp'
const [label,scene='suitup']=process.argv.slice(2),b=await launchBrowser()
try{
 const p=await b.newPage({viewport:{width:1920,height:1080}}),errors=[]
 p.on('pageerror',e=>errors.push(String(e)));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 async function open(q){await p.goto(base+'/?scene='+q);await p.waitForFunction(()=>window.__game?.frames>4)}
 await open(scene+'&seed=123')
 const a=await p.evaluate(()=>new Promise(resolve=>{
 const gaps=[];let t=performance.now(),last=t
 function draw(now){gaps.push(now-last);last=now
 if(now-t<7450)requestAnimationFrame(draw)
 else resolve([gaps.length*1000/(now-t),Math.max(...gaps),__game.drawCalls,__game.triangles,__game.detail])}
 requestAnimationFrame(draw)}))
 console.log(label,scene,a,errors)
 const photos=[]
 async function snap(){
 await p.waitForTimeout(350)
 photos.push(await sharp(await p.screenshot()).resize(400).png().toBuffer())}
 if(scene==='suitup'&&label!=='smooth'){
 await open('roam&manual')
 for(const eye of [[.8,.36,-2.5],[-.9,.48,2.5],[-1.9,.65,-1.4],[2.1,.3,1.4]]){
 await p.evaluate(e=>window.__shot=e,eye);await snap()}
 await p.keyboard.press('f');await p.evaluate(()=>advance(145))
 await p.evaluate(()=>window.__shot=[.35,.6,-2.25]);await snap()
 await p.keyboard.press('f');await p.evaluate(()=>advance(26));await snap()
 await p.evaluate(()=>advance(40));await snap()
 }else await snap()
 await sharp({create:{width:800,height:225*Math.ceil(photos.length/2),channels:3,background:'#222'}}).composite(photos.map((input,i)=>({input,left:i%2*400,top:225*Math.floor(i/2)}))).jpeg({quality:94}).toFile('evidence/'+label+'.jpg')
 if(errors.length)throw Error(errors.join())
}finally{await b.close()}