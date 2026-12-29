// First file of the game. It checks that the browser can draw 3D before loading the rest.
const say=(title:string,text:string,again=false)=>{
 document.getElementById('loading')?.remove()
 const box=document.querySelector('#ui section')??document.querySelector('#ui')!.appendChild(document.createElement('section'))
 box.innerHTML=`<h1>${title}</h1><p>${text}</p>${again?'<button class="main">Reload</button>':''}`
 box.querySelector('button')?.addEventListener('click',()=>location.reload())
}
const probe=document.createElement('canvas').getContext('webgl2')
const large=probe?.getParameter(probe.MAX_TEXTURE_SIZE)>=4096
probe?.getExtension('WEBGL_lose_context')?.loseContext()
if(!probe||!large)say('SKYWREN needs WebGL 2','This browser cannot draw the city. Use an up-to-date browser with hardware acceleration turned on.')
else import('./main').then(({canvas})=>{
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();document.exitPointerLock();for(const id of ['hud','prompt','toast','wheel','crown','marker'])document.getElementById(id)?.remove();const m=document.querySelector('#menu');if(m){m.innerHTML='<section></section>'};say('The graphics card stopped','Your best score is safe. Reload to fly again.',true)})
},e=>{console.error(e);say('SKYWREN could not load','Check your connection, then reload the page.',true)})
