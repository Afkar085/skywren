// CPU profile of the slowest moment from page load. Prints where time goes, by function.
import {chromium} from 'playwright'
const base=process.env.SKYWREN_URL||'http://127.0.0.1:5173'
const b=await chromium.launch({channel:'chromium',args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']})
try{
 const p=await b.newPage({viewport:{width:1280,height:720}})
 const c=await p.context().newCDPSession(p)
 await c.send('Profiler.enable');await c.send('Profiler.setSamplingInterval',{interval:500});await c.send('Profiler.start')
 await p.addInitScript(()=>{window.__long=[];new PerformanceObserver(l=>l.getEntries().forEach(e=>window.__long.push([Math.round(e.startTime),Math.round(e.duration)]))).observe({entryTypes:['longtask']})})
 await p.goto(base+'/?seed=123');await p.waitForFunction(()=>window.__game?.frames>30)
 const {profile}=await c.send('Profiler.stop')
 const self=new Map(),nodes=new Map(profile.nodes.map(n=>[n.id,n])),parent=new Map()
 for(const n of profile.nodes)for(const id of n.children||[])parent.set(id,n.id)
 const total=new Map()
 profile.samples.forEach((id,i)=>{
  const dt=profile.timeDeltas[i]/1000,seen=new Set()
  const label=n=>n.callFrame.functionName+' '+n.callFrame.url.split('/').pop().split('?')[0]
  self.set(label(nodes.get(id)),(self.get(label(nodes.get(id)))||0)+dt)
  for(let q=id;q;q=parent.get(q)){const l=label(nodes.get(q));if(!seen.has(l)){seen.add(l);total.set(l,(total.get(l)||0)+dt)}}
 })
 const top=m=>[...m].sort((a,b)=>b[1]-a[1]).slice(0,14).map(([n,t])=>t.toFixed(0)+' ms  '+n).join('\n')
 console.log('long tasks',JSON.stringify(await p.evaluate(()=>window.__long)));console.log('SELF\n'+top(self)+'\nTOTAL\n'+top(total))
}finally{await b.close()}
