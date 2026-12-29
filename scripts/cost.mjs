// What each part of the picture costs on the graphics card. usage: node scripts/cost.mjs [view] [q]
import {base,launchBrowser} from './player.mjs'
const [name='roofs',q='0']=process.argv.slice(2)
const at={roofs:[330,52,330,0,0],low:[270,24,250,0,-.05],park:[390,14,610,0,0],high:[390,150,600,.3,-.35]}[name]
const b=await launchBrowser()
try{
 const p=await b.newPage({viewport:{width:1920,height:1080}});await p.goto(base+'/?scene=flight&manual&seed=1&q='+q);await p.waitForFunction(()=>window.__game?.frames>5,null,{timeout:60000})
 await p.evaluate(([x,y,z,yaw,pitch])=>{place({x,y,z,yaw,pitch});advance(3)},at);await p.waitForTimeout(400)
 console.log(await p.evaluate(()=>{
  renderer.setAnimationLoop(null)
  // Switch each part off and on in turn, so a busy graphics card disturbs both sides alike.
  const mid=a=>a.sort((x,y)=>x-y)[a.length>>1],out=[['everything',bench(40).toFixed(1)+' ms']]
  const test=(label,off,on)=>{const a=[],c=[];for(let i=0;i<9;i++){on();a.push(bench(2));off();c.push(bench(2))}on();out.push([label,(100*(1-mid(c)/mid(a))).toFixed(0)+' %'])}
  test('shadow pass',()=>{renderer.shadowMap.autoUpdate=false},()=>{renderer.shadowMap.autoUpdate=true})
  const groups={}
  for(const o of scene.children){if(!o.visible||!(o.isMesh||o.isLine||o.isPoints||o.isLineSegments||o.children.length))continue;const k=(o.name||o.material?.customProgramCacheKey?.()||o.type).slice(0,40)+(o.isInstancedMesh?' instanced':'');(groups[k]??=[]).push(o)}
  for(const [k,list] of Object.entries(groups))test(k+' x'+list.length,()=>list.forEach(o=>o.visible=false),()=>list.forEach(o=>o.visible=true))
  return out.sort((a,b)=>parseFloat(b[1])-parseFloat(a[1])).map(r=>r.join('  ')).join('\n')
 }))
}finally{await b.close()}
