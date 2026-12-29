import {loadOnHarness} from './rules'
import {C,FX,AUX} from './config'

type Bus={gain:GainNode,osc?:OscillatorNode}
type Listener={state:string,speed:number,walking:boolean,grounded:boolean,paused:boolean,muted:boolean,pieces:number[],timer:number,won:boolean,position:{y:number}}
let ctx:AudioContext,master:GainNode,buffer:AudioBuffer
let motor:Bus,turbine:Bus,wind:Bus,city:Bus,crowd:Bus,rumble:Bus
let sample=0,quiet=true
let next=0,beat=0,previous='',lastClick=0
// No context, buffer or running oscillator before a gesture.
export function unlock(){
 if(ctx){void ctx.resume();return}
 ctx=new AudioContext()
 master=ctx.createGain();master.gain.value=0
 const limiter=ctx.createDynamicsCompressor()
 master.connect(limiter).connect(ctx.destination)
 buffer=ctx.createBuffer(1,2*ctx.sampleRate,ctx.sampleRate)
 const data=buffer.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=2*Math.random()-1
 motor=voice(60,'triangle');turbine=voice(130,'sine')
 wind=hiss(880,.45);city=hiss(230,.65);crowd=hiss(1150,2.8);rumble=hiss(56,2)
 void ctx.resume()
}
function channel(){
 const gain=ctx.createGain();gain.gain.value=0;gain.connect(master);return gain
}
function voice(hz:number,type:OscillatorType):Bus{
 const osc=ctx.createOscillator(),gain=channel()
 osc.type=type;osc.frequency.value=hz;osc.connect(gain);osc.start()
 return {osc,gain}
}
function hiss(hz:number,Q:number){
 const n=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=channel()
 filter.type='bandpass';filter.frequency.value=hz;filter.Q.value=Q
 n.buffer=buffer;n.loop=true;n.connect(filter).connect(gain);n.start()
 return {gain}
}
function note(hz:number,vol:number,len:number,type:OscillatorType='sine',delay=0,end=hz){
 const o=ctx.createOscillator(),g=channel(),at=ctx.currentTime+delay
 o.type=type;o.frequency.setValueAtTime(hz,at);o.frequency.exponentialRampToValueAtTime(end,at+len)
 g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(vol,at+.009);g.gain.exponentialRampToValueAtTime(.0001,at+len)
 o.connect(g);o.start(at);o.stop(at+len+.02);o.onended=()=>{o.disconnect();g.disconnect()}
}
export function clack(group:number,heavy:boolean){
 if(!ctx||ctx.currentTime-lastClick<.045)return
 lastClick=ctx.currentTime
 note(1240+group*90,.047,.067,'triangle',0,370)
 note(190,heavy?.21:.091,.21,'sine',.014,46)
 if(heavy)note(264+group*52,.085,.43,'triangle',.03)
}
// Four synchronized parts. Keep the same pulse while the arrangement changes.
function music(rescue:boolean,danger:boolean,finale:boolean){
 const t=ctx.currentTime
 if(t<next)return
 const i=beat++%32,root=[146.83,196,174.61,130.81][i>>3]
 next=Math.max(t,next)+.24
 if(i%8===0)for(const f of [1,1.5,2.25])note(root*f,.029,2.24)
 if(rescue&&i%2===0)note(root*[2,3,2.25,3.56][(i>>1)%4],.03,.44,'triangle')
 if(danger){note(i%4?110:170,i%4?.025:.065,.19,'triangle',0,45);if(i%4===2)note(root/2,.077,.63)}
 if(finale&&i%4===0)for(const f of [1,2,3])note(root*f,.05,1.4,'triangle',f*.035)
}
export function listen(g:Listener,quake:number){
 if(!ctx)return
 const t=ctx.currentTime,fast=g.speed/C.boost,air=!g.walking,power=.34+.66*g.pieces.length/6
 const finale=['finale','recall','boss','fallen','crown'].includes(g.state),rescue=['rescue','locking','gap','wheel'].includes(g.state)
 const silent=g.muted||g.paused||document.hidden
 if(silent!==quiet){quiet=silent;master.gain.setTargetAtTime(silent?0:.59,t,.018)}
 if(silent||t<sample&&previous===g.state)return
 sample=t+1/30
 const level=(bus:Bus,n:number)=>bus.gain.gain.setTargetAtTime(n,t,.075)
 const strain=loadOnHarness(g.pieces),surge=strain*Math.sin(t*AUX.rate)*Math.sin(t*AUX.rate*.43)
 const hz=(56+fast*91)*power*(1+.12*surge)
 motor.osc!.frequency.setTargetAtTime(hz,t,.06)
 turbine.osc!.frequency.setTargetAtTime(hz*2.03+strain*124,t,.11)
 level(motor,air?(.083+.07*fast)*power:0);level(turbine,air?.026*power+strain*.036+surge*.013:0)
 level(city,.11/(1+g.position.y/95));level(wind,air?.025+fast*.25:0)
 level(rumble,quake*1.35)
 const cheer=g.state==='won'
 level(crowd,cheer?.61+.085*Math.sin(t*13):0)
 if(g.state!==previous){
 if(g.state==='recall'){note(48,.21,2.1,'triangle',0,505);note(74,.1,1.6,'sine',.18,920)}
 if(g.state==='crown'){note(135,.34,.88,'sine',0,32);note(440,.066,1.3)}
 if(cheer)for(let i=0;i<11;i++)note(390+27*i,.024,1.6,'sine',i*.085,700+24*i)
 previous=g.state
 }
 music(rescue||finale,rescue&&g.timer<FX.urgent||finale,finale||cheer)
}
export function silence(){if(ctx){quiet=true;master.gain.setTargetAtTime(0,ctx.currentTime,.012)}}
export function alarm(){if(ctx){note(690,.024,.32,'triangle');note(880,.025,.28,'triangle',.33)}}

// ---- the fight
let lastPulse=0,lastBoom=0,lastPing=0
function burst(volume:number,length:number,hz:number){
 const n=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),g=channel(),t=ctx.currentTime
 n.buffer=buffer;filter.type='lowpass';filter.frequency.setValueAtTime(hz,t);filter.frequency.exponentialRampToValueAtTime(60,t+length)
 g.gain.setValueAtTime(volume,t);g.gain.exponentialRampToValueAtTime(.0001,t+length);n.connect(filter).connect(g);n.start(t,Math.random());n.stop(t+length);n.onended=()=>{n.disconnect();g.disconnect()}
}
/** One shot from an arm, lower from the chest. */
export function pulse(arms:number){if(!ctx||ctx.currentTime-lastPulse<.05)return;lastPulse=ctx.currentTime;const hz=arms?940:420;note(hz,.085,.13,'sawtooth',0,hz*.22);note(hz*1.5,.05,.07,'sine',0,hz*.5)}
/** A machine breaks. Quieter far away. */
export function boom(at:{distanceTo(p:never):number},from:unknown,size:number){if(!ctx||ctx.currentTime-lastBoom<.06)return;lastBoom=ctx.currentTime;const near=1/(1+at.distanceTo(from as never)/90);burst(.75*size**.5*near,.5+.4*size,1700);note(92,.3*size**.5*near,.4+.25*size,'sine',0,30)}
export function ping(slag=false){if(!ctx||ctx.currentTime-lastPing<.06)return;lastPing=ctx.currentTime;if(slag)note(210,.05,.22,'sawtooth',0,90);else note(1900,.04,.08,'triangle',0,900)}
export function hurt(){if(!ctx)return;burst(.5,.25,900);note(150,.2,.3,'square',0,52)}
