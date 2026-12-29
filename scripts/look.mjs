// Fixed views at full sharpness with graphics card time. usage: node scripts/look.mjs outfolder [view,view] [q] [w h]
import {mkdirSync} from 'node:fs'
import {base,launchBrowser} from './player.mjs'
const [out='evidence/look',only='',q='0',w=1920,h=1080]=process.argv.slice(2);mkdirSync(out,{recursive:true})
// name: [scene query, hero place or null, eye(6 numbers, absolute, plus fov) or shot(3, around her)]
export const VIEWS={
 title:['?',null,null],shop:['?scene=workshop',null,null],
 street:['?scene=flight',[270,3,215],{eye:[270,1.7,236,268,9,180]}],
 cross:['?scene=flight',[210,3,215],{eye:[232,2,240,190,8,236]}],
 corner:['?scene=flight',[210,3,215],{eye:[251,2.2,216,262,2.6,196]}],car:['?scene=flight',[210,3,215],{eye:[0,0,0,0,0,0],find:1}],square:['?scene=flight',[330,8,215],{eye:[352,4,232,326,3,205]}],top:['?scene=flight',[330,52,330],{eye:[222,26,218,206,20,206]}],
 roofs:['?scene=flight',[330,52,330],{follow:0}],
 low:['?scene=flight',[270,24,250],{follow:0,pitch:-.05}],
 sunward:['?scene=flight',[330,60,170],{follow:Math.PI,pitch:-.12}],
 high:['?scene=flight',[390,150,600],{follow:.3,pitch:-.35}],
 river:['?scene=flight',[250,12,352],{follow:1.5,pitch:-.05}],
 park:['?scene=flight',[390,14,610],{follow:0}],
 bridge:['?site=1',null,{eye:[172,36,330,150,28,296]}],clock:['?site=2',null,{eye:[616,60,282,590,49,250]}],
 wheel:['?site=3',null,{eye:[160,68,655,120,56,600]}],tank:['?site=4',null,{eye:[172,44,135,150,28,110]}],
 cabin:['?site=5',null,{eye:[708,66,492,690,54,470]}],rail:['?site=6',null,{eye:[416,40,730,390,24,700]}],
 tower:['?site=7',null,{eye:[505,190,140,460,150,80]}],
 zfront:['?scene=roam',null,{shot:[.9,.35,-3]}],zback:['?scene=roam',null,{shot:[-1,.5,3]}],zface:['?scene=workshop&bare',null,{face:1}],zhair:['?scene=workshop&bare',null,{face:-1}],zvisor:['?scene=roam',null,{face:1}],zbare:['?scene=workshop&bare',null,{shot:[1.2,.3,-3]}],
 recall:['?scene=recall',null,{adv:80}],recall2:['?scene=recall',null,{adv:130}],dust:['?scene=roam',null,{land:1}],vapour:['?scene=flight',[330,60,330],{shot:[2.2,1.4,5],speed:70,keys:1}],smoke:['?site=3',null,{eye:[190,75,690,120,70,600],helmet:1}],
 zfly:['?scene=flight',[330,60,330],{shot:[2.6,.8,3.4],speed:60}],
}
const b=await launchBrowser(),names=only?only.split(','):Object.keys(VIEWS)
try{
 const p=await b.newPage({viewport:{width:+w,height:+h}}),bad=[]
 p.on('pageerror',e=>bad.push(e.message));p.on('console',m=>{if(['error','warning'].includes(m.type()))bad.push(m.text().slice(0,400))})
 let open=''
 for(const n of names){
  const [query,at,cam]=VIEWS[n],site=query.match(/site=(\d)/)?.[1],url=(site?'?scene=flight':query)+'&manual&seed=1&q='+q
  if(open!==url||site){await p.goto(base+'/'+url);await p.waitForFunction(()=>window.__game?.frames>5,null,{timeout:90000});open=url}
  await p.evaluate(({n,at,cam,site,bare})=>{
   __eye=__shot=undefined
   if(site)reviewSite(+site)
   if(at)place({x:at[0],y:at[1],z:at[2],yaw:cam?.follow??0,speed:cam?.speed??0,pitch:cam?.pitch??0})
   advance(3);if(cam?.eye)__eye=cam.eye;if(cam?.find){let best;for(const o of scene.children)if(o.isInstancedMesh&&o.count===10){const e=o.instanceMatrix.array;for(let i=0;i<10;i++)if(e[i*16+13]>-5){best??=[];best.push([e[i*16+12],e[i*16+14]])}}const [X,Z]=best[1];__eye=[X+9,2.4,Z+7,X,1.6,Z]};if(cam?.shot)__shot=cam.shot;window.__face=cam?.face
  },{n,at,cam,site})
  if(query.includes('bare'))await p.keyboard.press('f')
  if(query.includes('bare'))await p.evaluate(()=>advance(200))
  await p.evaluate(()=>{const s=document.querySelector('#ui');if(!location.search.startsWith('?&'))s.style.opacity=0})
  await p.evaluate(()=>{if(!window.__face)return;const [,,,x,y,z]=__view(),s=window.__face;__eye=[x+.45,y+.68,z-1*s,x,y+(s>0?.55:.42),z,38]})
  if(cam?.adv)await p.evaluate(n=>advance(n),cam.adv)
  if(cam?.land){await p.evaluate(()=>{const [,,,x,y,z]=__view();place({x,y:y+1,z,yaw:0,speed:14,pitch:-1.45});__eye=[x+4,y+1.6,z+6,x,y,z]});await p.keyboard.down('c');for(let i=0;i<30&&!(await p.evaluate(()=>{advance(1);return __game.grounded}));i++);await p.keyboard.up('c')}
  if(cam?.keys){await p.keyboard.down('w');await p.keyboard.down('Shift');for(let i=0;i<40;i++){await p.evaluate(()=>advance(2));await p.waitForTimeout(16)}}
  if(cam?.helmet)await p.evaluate(()=>{__game.pieces=__game.pieces.filter(i=>i!==1)})
  await p.waitForTimeout(cam?.keys?20:350)
  if(cam?.keys){await p.keyboard.up('w');await p.keyboard.up('Shift')}
  const r=await p.evaluate(()=>({ms:bench(20).toFixed(1),calls:__game.drawCalls,tris:__game.triangles}))
  await p.screenshot({path:`${out}/${n}.jpg`,quality:88,type:'jpeg'})
  console.log(n.padEnd(8),r.ms+' ms',r.calls,r.tris)
 }
 console.log('problems',[...new Set(bad)])
}finally{await b.close()}
