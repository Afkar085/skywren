// Plays full rounds in real time with real keys and prints one row per round.
// usage: node scripts/rounds.mjs 1,2,3     Rounds 3, 6 and 9 are bad on purpose.
import {writeFileSync,mkdirSync} from 'node:fs'
import {createPlayer,launchBrowser} from './player.mjs'
const list=(process.argv[2]||'1,2,3,4,5,6,7,8,9,10').split(',').map(Number)
const plans={
 1:{name:'plays well, full suit up',skip:false},
 10:{name:'plays well, Hard Mode',hard:true},
 3:{name:'two missed, wrong pieces, crown held',plan:i=>i<2?'miss':'wrong',crown:'win'},
 6:{name:'wrong pieces, crown never pushed',plan:()=>'wrong',crown:'lose'},
 9:{name:'does nothing at all',plan:()=>'miss',crown:'late'}
}
const b=await launchBrowser()
mkdirSync('evidence',{recursive:true})
try{
 const p=await createPlayer(b,process.argv[3]||'')
 for(const n of list){
 const plan=plans[n]||{name:'plays well'},t=Date.now()
 await p.gaps()
 if(plan.hard)await p.page.getByRole('button',{name:'Hard Mode'}).click();else await p.k.press('Enter')
 try{
 const s=await p.round(plan),gaps=(await p.gaps()).filter(g=>g[0]>100)
 const memory=await p.memory()
 const row={round:n,how:plan.name,saved:s.saved,best:s.perfect,crown:s.won,score:s.score,rank:s.rank,hard:s.hard,seconds:Math.round((Date.now()-t)/1000),fps:Math.round(s.fps),freezes:gaps,...memory,log:s.log.join(', '),errors:p.errors.splice(0)}
 console.log(JSON.stringify(row));writeFileSync(`evidence/round-${n}.json`,JSON.stringify(row))
 }catch(e){console.log('ROUND',n,'FAILED',e.message.slice(0,700));await p.page.screenshot({path:`evidence/round-${n}-failed.png`}).catch(()=>{});process.exitCode=1;break}
 }
}finally{await b.close()}
