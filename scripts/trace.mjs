// Records everything the browser does in a time window and explains the longest frame gap inside it.
// usage: node scripts/trace.mjs fromSecond toSecond "?scene=roam"
import {createPlayer,launchBrowser} from './player.mjs'
const [,,from='108',to='130',query='?scene=roam']=process.argv
const b=await launchBrowser()
try{
 const t0=Date.now(),p=await createPlayer(b,query,{width:1280,height:720})
 const at=async s=>{const now=await p.page.evaluate(()=>performance.now());await p.page.waitForTimeout(Math.max(0,s*1000-now))}
 if(query.includes('roam')){await p.k.down('Space');await p.page.waitForTimeout(1500);await p.k.up('Space')}
 await at(+from)
 const cdp=await b.newBrowserCDPSession(),events=[]
 cdp.on('Tracing.dataCollected',e=>events.push(...e.value))
 await p.page.evaluate(()=>{window.__all=[];let l=performance.now();const f=t=>{if(t-l>35){window.__all.push([Math.round(t),Math.round(t-l)]);performance.mark('gap:'+Math.round(t-l))}l=t;requestAnimationFrame(f)};requestAnimationFrame(f)})
 await cdp.send('Tracing.start',{transferMode:'ReportEvents',traceConfig:{includedCategories:['toplevel','v8','devtools.timeline','blink','blink.user_timing','cc','gpu','viz','memory','disabled-by-default-v8.gc','base','renderer.scheduler']}})
 await at(+to)
 console.log('gaps [page ms, length]',JSON.stringify(await p.page.evaluate(()=>window.__all)),'all',JSON.stringify(await p.gaps()))
 const done=new Promise(r=>cdp.once('Tracing.tracingComplete',r));await cdp.send('Tracing.end');await done
 const names={},threads={}
 for(const e of events)if(e.ph==='M'){if(e.name==='process_name')names[e.pid]=e.args.name;if(e.name==='thread_name')threads[e.pid+':'+e.tid]=e.args.name}
 const marks=events.filter(e=>e.name?.startsWith?.('gap:')).map(e=>({ts:e.ts,ms:+e.name.slice(4)})).sort((a,b)=>b.ms-a.ms)
 for(const m of marks.slice(0,3)){
 console.log('\nGAP',m.ms,'ms: longest work inside it')
 const start=m.ts-(m.ms+30)*1000,rows=events.filter(e=>e.ph==='X'&&e.dur>8000&&e.ts<m.ts&&e.ts+e.dur>start).sort((a,b)=>b.dur-a.dur).slice(0,22)
 for(const e of rows)console.log(' ',(e.dur/1000).toFixed(0).padStart(5),'ms',((e.ts-start)/1000).toFixed(0).padStart(5),'|',names[e.pid],'/',threads[e.pid+':'+e.tid],'|',e.name,JSON.stringify(e.args).slice(0,150))
 }
}finally{await b.close()}
