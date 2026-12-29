// Photographs the suit. usage: node scripts/suit.mjs [up|poses|pieces|...] Pictures go to evidence/suit.
import {mkdirSync} from 'node:fs'
import sharp from 'sharp'
import {base,launchBrowser} from './player.mjs'
const want=process.argv.slice(2),all=!want.length,on=n=>all||want.includes(n),dir='evidence/suit/';mkdirSync(dir,{recursive:true})
const b=await launchBrowser(),W=960,H=540
try{
 const p=await b.newPage({viewport:{width:W,height:H}}),errors=[],k=p.keyboard
 p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 const open=async q=>{await p.goto(base+'/'+q);await p.waitForFunction(()=>window.__game?.frames>5,null,{timeout:12000}).catch(e=>{throw Error(errors.join(' | ')||e.message)})}
 const go=n=>p.evaluate(n=>window.advance(n),Math.round(n*60)),wait=ms=>p.waitForTimeout(ms)
 const sheet=async(name,shots,cols=3)=>{
  const w=640,h=360,parts=await Promise.all(shots.map(async([label,buf],i)=>({input:await sharp(buf).resize(w,h).composite([{input:Buffer.from(`<svg width="${w}" height="30"><text x="8" y="21" font-size="17" font-family="sans-serif" fill="#fff" stroke="#000" stroke-width=".6">${label}</text></svg>`),left:0,top:0}]).png().toBuffer(),left:i%cols*w,top:Math.floor(i/cols)*h})))
  await sharp({create:{width:w*cols,height:h*Math.ceil(shots.length/cols),channels:3,background:'#222'}}).composite(parts).jpeg({quality:88}).toFile(dir+name+'.jpg')
 }
 const snap=()=>p.screenshot()
 if(on('start')){
  const s=[];await open('?manual');await wait(500);s.push(['title',await snap()])
  await open('?scene=workshop&manual');await wait(500);s.push(['workshop',await snap()])
  await k.down('w');await go(.6);await wait(500);s.push(['walk',await snap()]);await k.up('w');await sheet('start',s)
 }
 if(on('up')){
  await open('?scene=suitup&manual');const s=[];let t=0
  for(const at of [1,1.9,3,4.2,5,5.7,6.4,7,7.6]){await go(at-t);t=at;await wait(350);s.push([at+' s',await snap()])}
  await sheet('suit-up',s)
 }
 if(on('poses')){
  const s=[];await open('?scene=roam&manual')
  await wait(600);s.push(['stand',await snap()])
  await k.down('w');await go(.6);await wait(500);s.push(['walk',await snap()]);await k.down('Shift');await go(.6);await wait(500);s.push(['run',await snap()]);await k.up('w');await k.up('Shift')
  const at=(speed,yaw=0)=>p.evaluate(a=>window.place(a),{x:300,y:95,z:300,yaw,speed})
  await at(0);await go(.1);await wait(800);s.push(['hover',await snap()])
  for(const [name,speed,keys] of [['cruise',45,['w']],['boost',75,['w','Shift']]]){await at(speed);for(const c of keys)await k.down(c);await go(.1);await wait(900);s.push([name,await snap()]);for(const c of keys)await k.up(c)}
  await sheet('poses',s)
 }
 if(on('close')){
  // The same poses from the front and side, close up.
  const s=[],look=(dx,dy,dz)=>p.evaluate(a=>{window.__shot=a},[dx,dy,dz])
  await open('?scene=roam&manual')
  const at=speed=>p.evaluate(a=>window.place(a),{x:300,y:95,z:300,yaw:0,speed})
  for(const [name,speed,keys,eye] of [['stand',-1,[],[1.6,.6,-2.6]],['stand back',-1,[],[-1.3,.8,2.8]],['hover',0,[],[1.8,.5,-2.8]],['hover back',0,[],[1.2,.9,3.2]],['cruise',45,['w'],[2.8,.7,-2]],['cruise side',45,['w'],[-3.4,.2,.2]],['boost',75,['w','Shift'],[2.6,1.1,-2.2]],['boost top',75,['w','Shift'],[.6,3.2,1.6]],['boost back',75,['w','Shift'],[1.1,.9,3.4]]]){
   if(speed>=0){await at(speed);for(const c of keys)await k.down(c);await go(.1)}
   await look(...eye);await wait(900);s.push([name,await snap()]);for(const c of keys)await k.up(c)
  }
  await sheet('close',s)
 }
 if(on('pieces')){
  const s=[];await open('?scene=rescue&manual&seed=123')
  const P=[[300,40,250],[150,30,300],[590,55,250],[120,60,600],[150,35,110],[690,60,470],[390,30,700]]
  for(const id of [5,2,4,1,6]){
   const site=await p.evaluate(()=>window.__game.activeRescue),[x,y,z]=P[site]
   await p.evaluate(a=>window.place(a),{x:x+2.2,y:y+2.2,z:z+3.4,yaw:0,speed:0});await go(1/60);await k.press('e');await go(1/60);await k.press(String(id));await go(.8);await wait(500);s.push([`leaving ${id}`,await snap()])
   await go(2.6);await wait(400);s.push([`left ${id}`,await snap()]);await go(2.2)
  }
  await sheet('pieces',s,4)
 }
 if(on('end')){
  const s=[];await open('?scene=recall&manual&seed=5')
  for(const t of [.7,.6,.5]){await go(t);await wait(350);s.push(['recall',await snap()])}
  await go(1.2);await k.down('w');await go(.2);await wait(600);s.push(['crown',await snap()]);await k.up('w')
  await sheet('end',s,2)
 }
 console.log('errors',errors)
}finally{await b.close()}
