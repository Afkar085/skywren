// Pictures of the main states, for a quick look. usage: node scripts/states.mjs folder
import {chromium} from 'playwright'
const base=process.env.SKYWREN_URL||'http://127.0.0.1:5173',out=process.argv[2]
const b=await chromium.launch({channel:'chromium',args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']})
const open=async q=>{const p=await b.newPage({viewport:{width:960,height:540}});p.on('pageerror',e=>console.log('ERROR',q,e.message));p.on('console',m=>m.type()==='error'&&console.log('CONSOLE',q,m.text()));await p.goto(base+'/'+q);await p.waitForFunction(()=>window.__game?.frames>5);return p}
try{
 await Promise.all([
 (async()=>{const p=await open('');await p.screenshot({path:out+'/1title.png'})})(),
 (async()=>{const p=await open('?scene=roam&manual');await p.evaluate(()=>{const g=window.__game;Object.assign(g,{state:'wheel',activeRescue:3,pick:4,pieces:[1,2,4,6]})});await p.waitForTimeout(200);await p.screenshot({path:out+'/2wheel.png'})})(),
 (async()=>{const p=await open('?scene=recall&seed=5&manual');await p.evaluate(()=>window.advance(95));await p.waitForTimeout(100);await p.screenshot({path:out+'/3recall.png'})})(),
 (async()=>{const p=await open('?scene=crown&seed=5');await p.keyboard.down('w');await p.waitForTimeout(1500);await p.screenshot({path:out+'/4crown.png'})})(),
 (async()=>{const p=await open('?scene=crown&seed=5&manual');await p.evaluate(()=>window.advance(3120));await p.waitForTimeout(100);await p.screenshot({path:out+'/5lost.png'});await p.evaluate(()=>window.advance(200));await p.waitForTimeout(100);await p.screenshot({path:out+'/6result.png'})})(),
 ])
}finally{await b.close()}
