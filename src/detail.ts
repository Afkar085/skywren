import {D} from './config'
/** Keeps the game smooth: while frames are slow draw fewer pixels, then drop shadows; when there is time to spare go back up. */
export function makeDetail(initial=0){
 let level=initial,time=0,sum=0,count=0,easy=0,wait=D.retry,tried=false
 const last=D.sharp.length
 return{
  get level(){return level},
  get sharp(){return D.sharp[Math.min(level,last-1)]},
  get shadows(){return level<last},
  /** Give it every frame time in ms. True when the level changed. */
  frame(ms:number){
   ms=Math.min(ms,D.clip) // one long hitch must not count as slow play
   time+=ms;sum+=ms;count++
   if(time<D.window)return false
   const mean=sum/count,from=level;time=sum=count=0
   const slow=mean>(level<last-1?D.slow:D.verySlow)
   if(slow&&level<last)level=Math.min(last,level+(mean>D.severe&&level<last-1?2:1))
   // A 60 Hz screen never shows spare time, so after a while just try one step up. Wait longer after every try that failed.
   if(slow&&tried)wait*=2
   tried=false
   easy=mean<D.fast?easy+D.retry/D.patience:mean<D.steady?easy+D.retry/wait:0
   if(easy>=D.retry-1e-6&&level){level--;easy=0;tried=true}
   return level!==from
  }
 }
}
