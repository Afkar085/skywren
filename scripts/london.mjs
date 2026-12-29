import {launchBrowser,createPlayer,POINTS,BEST} from './player.mjs'
import sharp from 'sharp'
import {mkdirSync,writeFileSync} from 'node:fs'
const dir='art/review/london/'+process.argv[2]+'/'
mkdirSync(dir,{recursive:true})
const b=await launchBrowser()
try{
 const {page:p,k,errors}=await createPlayer(b,'?manual&scene=workshop',{width:1920,height:1080})
 const images=[],stats=[]
 async function snap(name,eye){
 const r=await p.evaluate(async eye=>{
 window.__shot=eye
 const wait=()=>new Promise(r=>requestAnimationFrame(r))
 await wait();await wait()
 const t=performance.now();let n=0
 do{await wait();n++}while(performance.now()-t<650)
 return [Math.round(n*1000/(performance.now()-t)),__game.drawCalls,__game.triangles]
 },eye)
 const i=images.length,buf=await sharp(await p.screenshot()).resize(640).jpeg({quality:86}).toBuffer()
 writeFileSync(dir+name+'.jpg',buf)
 images.push({input:await sharp(buf).resize(220).png().toBuffer(),left:i%4*220,top:Math.floor(i/4)*124})
 stats.push([name,...r])
 }
 await snap('workshop')
 for(const [i,name] of ['bridge','clock','wheel','tank','cabin','rail'].entries()){
 const site=i+1,eye=[[16,10,29],[12,4,26],[18,5,77],[17,7,25],[12,5,18],[15,6,23]][i]
 const start=()=>p.evaluate(i=>{reviewSite(i);advance(32)},site)
 await start();await snap(name+'-danger',eye)
 await k.press('e');await p.evaluate(()=>advance(2));await k.press(String(BEST[site][0]));await p.evaluate(()=>advance(107));await snap(name+'-held',eye)
 await start();await p.evaluate(()=>advance(Math.ceil(__game.timer*60+5)));await snap(name+'-lost',eye)
 }
 for(const [name,x,y,z,e] of [['street',240,1,215,[0,1,14]],['aerial',366,100,385,[39,45,51]],['finale',460,170,80,[21,11,26]]]){
 await p.evaluate(a=>{reviewSite(7);place(a);advance(2)},{x,y,z});await snap(name,e)}
 writeFileSync(dir+'metrics.csv','view,fps,calls,triangles\n'+stats.map(a=>a.join(',')).join('\n'))
 await sharp({create:{width:880,height:744,channels:3,background:'#222'}}).composite(images).jpeg().toFile(dir+'proof.jpg')
 console.log(stats,errors)
}finally{await b.close()}