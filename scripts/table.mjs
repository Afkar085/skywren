// Prints the rounds saved in evidence/ as a Markdown table.
import {existsSync,readFileSync} from 'node:fs'
console.log('| Round | How | Saved | Best piece | Crown | Score | Rank | Time | fps | Frames over 100 ms | Errors |\n|---|---|---|---|---|---|---|---|---|---|---|')
for(let i=1;i<=10;i++){
 const f=`evidence/round-${i}.json`;if(!existsSync(f)){console.log(`| ${i} | not played |`);continue}
 const r=JSON.parse(readFileSync(f))
 console.log('| '+[r.round,r.how,r.saved+' of 5',r.best,r.crown?'held':'lost',r.score,r.rank,r.seconds+' s',r.fps,r.freezes.map(f=>`${f[0]} ms at ${(f[2]/1000).toFixed(1)} s`).join(', ')||'none',r.errors.length].join(' | ')+' |')
}
