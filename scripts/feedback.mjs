import {launchBrowser,createPlayer} from './player.mjs'
import sharp from 'sharp'
const b=await launchBrowser(),audio=process.argv[2]==='sound'
try{
 const {page:p,k,errors}=await createPlayer(b,'?manual&seed=123')
 const go=n=>p.evaluate(n=>advance(n),n)
 const snap=async n=>{await p.waitForTimeout(170);await sharp(await p.screenshot()).resize(500).jpeg().toFile('evidence/'+process.argv[2]+n+'.jpg')}
 if(audio)await p.evaluate(()=>{
 const Original=window.AudioContext
 window.AudioContext=class extends Original{
 constructor(...args){super(...args);window.context=this}
 createDynamicsCompressor(){const node=super.createDynamicsCompressor();window.monitor=this.createAnalyser();node.connect(monitor);return node}
 }
 })
 await snap('title')
 if(audio&&await p.evaluate(()=>!!window.context))throw Error('audio before click')
 await p.getByRole('button',{name:'Play',exact:true}).click()
 await k.down('w');await go(120);await k.up('w');await k.press('e');await go(1)
 const level=()=>p.evaluate(()=>{const samples=new Float32Array(monitor.fftSize);monitor.getFloatTimeDomainData(samples);return Math.max(...samples.map(Math.abs))})
 if(audio){
 await p.waitForTimeout(750);const on=await level()
 await k.press('m');await p.waitForTimeout(520);const off=await level()
 await k.press('m');await p.waitForTimeout(450);const again=await level()
 console.log('peak, muted, unmuted',on,off,again)
 if(!(on>.001&&off<.0001&&again>.001))throw Error('mute or start failed')
 }
 for(let i=0;i<47;i++){await go(10);await p.waitForTimeout(40)}
 await snap('takeoff')
 await k.down('w');await k.down('Shift');for(let i=0;i<48;i++){await go(3);await p.waitForTimeout(50)}await snap('boost')
 await k.up('w');await k.up('Shift')
 await p.goto(new URL('/?manual&scene=recall&seed=123',p.url()).href)
 await p.waitForFunction(()=>window.__game?.frames>5,null,{timeout:60000})
 await go(76)
 for(let i=0;i<12;i++){await go(3);await p.waitForTimeout(70)}
 await snap('recall')
 console.log(errors)
 if(errors.length)process.exitCode=1
}finally{await b.close()}