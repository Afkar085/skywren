// Loads the game many times in a row and reports page crashes with the browser's own reason.
import {createPlayer,launchBrowser} from './player.mjs'
const n=Number(process.argv[2]||40),b=await launchBrowser();let ok=0,bad=0
try{for(let i=0;i<n;i++){
 try{const p=await createPlayer(b,'?scene=rescue&seed='+i);await p.k.down('Space');await p.page.waitForTimeout(250);if(p.errors.length)console.log(p.errors);ok++;await p.page.close()}
 catch(e){bad++;console.log('load',i,e.message.split('\n')[0])}
}}finally{console.log({ok,bad});await b.close()}
