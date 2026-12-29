// Photographs the three corner views. usage: node scripts/corner-views.mjs <name>  ->  art/review/<name>-{roof,lane,sky}.jpg
import {base,launchBrowser} from './player.mjs'
const name=process.argv[2]||'now',b=await launchBrowser(),errors=[]
try{
 const p=await b.newPage({viewport:{width:1280,height:720}});p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await p.goto(base+'/corner.html',{timeout:60000});await p.waitForFunction(()=>window.corner,null,{timeout:60000})
 for(const v of ['roof','lane','sky']){await p.click('#'+v);await p.waitForTimeout(900);await p.screenshot({path:`art/review/${name}-${v}.jpg`,quality:90})}
 console.log(await p.evaluate(()=>window.corner),'errors',errors)
}finally{await b.close()}
