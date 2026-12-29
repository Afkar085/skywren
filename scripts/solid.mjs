// Compares what is drawn with what she can stand on or hit, over the whole map. usage: node scripts/solid.mjs [part 0-2]
import {base,launchBrowser} from './player.mjs'
const part=+(process.argv[2]??0),b=await launchBrowser(),p=await b.newPage({viewport:{width:480,height:270}})
try{
 await p.goto(base+'/?scene=flight&manual&q=4');await p.waitForFunction(()=>window.__game?.frames>5,null,{timeout:90000})
 const found=[]
 for(let X=30,i=0;X<780;X+=60)for(let Z=30;Z<780;Z+=60,i++){
  if(i%3!==part)continue
  found.push(...await p.evaluate(async([X,Z])=>{
   place({x:X,y:120,z:Z});__eye=[X,170,Z+1,X,0,Z,80];await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
   if(!window.__three){let m;scene.traverse(o=>{if(o.isDirectionalLight)m=o});window.__three=m}
   const V=scene.position.constructor,out=[];const {Raycaster}=await import('/node_modules/.vite/deps/three.js').catch(()=>({}))
   const ray=new Raycaster(new V(),new V(0,-1,0),0,400)
   const list=scene.children.filter(o=>o!==scene&&!o.isPoints&&!o.isLine&&o.visible&&!o.isLight)
   for(const o of list)o.traverse(m=>{if(m.isInstancedMesh)m.boundingSphere=null})
   for(let k=0;k<26;k++){
    const x=X-29+58*((k*.7548777)%1),z=Z-29+58*((k*.5698403)%1);ray.ray.origin.set(x,280,z)
    const hit=ray.intersectObjects(list,true).find(h=>!h.object.isPoints&&!h.object.isLine&&!h.object.isSkinnedMesh&&h.object.visible&&!([h.object.material].flat()[0].isShaderMaterial)&&Math.hypot(h.point.x-X,h.point.y-121,h.point.z-Z)>5)
    let top=0;for(const s of solids){const dx=Math.abs(x-s.x),dz=Math.abs(z-s.z);if(s.round?Math.hypot(dx,dz)<=s.w:dx<=s.w&&dz<=s.d)top=Math.max(top,s.h)}
    const y=hit?.point.y??0;if(Math.abs(y-top)>.7)out.push([x.toFixed(1),z.toFixed(1),'seen '+y.toFixed(1),'solid '+top.toFixed(1),hit?.object.name||[hit?.object.material].flat()[0]?.customProgramCacheKey?.().slice(0,24)||'',hit?.instanceId??''].join('  '))
   }
   return out
  },[X,Z]))
 }
 console.log(found.length+' of '+169*26/3+' points differ');console.log(found.slice(0,40).join('\n'))
}finally{await b.close()}
