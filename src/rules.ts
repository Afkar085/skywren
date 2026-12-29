import {R,AUX} from './config'
// Pure game rules. No drawing and no browser here, so tests/unit can check them directly.
export type Mode='play'|'hard'|'roam'|'train'

export function best(site:number,piece:number){return R.best[site]?.includes(piece)??false}

/** Fraction of lift transferred to the permanent waist nozzles. */
export function reserve(back:boolean,left:boolean,right:boolean){
 return (back?0:AUX.backShare)+AUX.bootShare*(+!left + +!right)
}
export const loadOnHarness=(pieces:number[])=>reserve(pieces.includes(4),pieces.includes(5),pieces.includes(6))

export function losses(left:number[]){
 let turn=1,speed=1
 for(const id of R.ids)if(!left.includes(id)){turn*=R.turn[id];speed*=R.speed[id]}
 return {turn,speed}
}

export function rank(saved:number,perfect:number,win:boolean){
 if(saved===R.count)return perfect===saved&&win?'Skywren':'Guardian'
 return saved>=R.engineer?'Engineer':'Apprentice'
}

/** Five of the six places in a random order. The same seed always gives the same order. */
export function order(seed:number,last:string){
 const sites=R.ids.slice()
 let n=seed>>>0
 for(let i=sites.length-1;i>0;i--){
 n=(Math.imul(n,1664525)+1013904223)>>>0
 const j=Math.floor(n/4294967296*(i+1))
 ;[sites[i],sites[j]]=[sites[j],sites[i]]
 }
 const result=sites.slice(0,R.count)
 if(result.join()===last)result.reverse()
 return result
}

export function rescueTime(index:number,hard:boolean,bonus:number){return (hard?R.hard:R.normal)[index]+bonus}
export function finaleTime(hard:boolean,bonus:number){return (hard?R.short:R.final)+bonus}
export function lockTime(site:number,piece:number){return best(site,piece)?R.lock:R.slowLock}
export function secondsScore(timer:number){return Math.floor(Math.max(0,timer))*R.second}
export function pushNeeded(saved:number){return R.push+R.penalty*(R.count-saved)}
/** 0 to 1 flight of the recalled piece number `slot`, `elapsed` seconds after RECALL. */
export function recallProgress(elapsed:number,slot:number){return Math.min(1,Math.max(0,(elapsed-slot*R.stagger)/R.travel))}
export function recallTime(count:number){return count?R.travel+(count-1)*R.stagger:0}
