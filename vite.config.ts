import {rmSync} from 'node:fs'
import {defineConfig,type Plugin} from 'vite'
// `npm run build` makes the game only. `npm run build -- --mode corner` also adds The Mews, the detailed street corner used as a reference.
const gameOnly=():Plugin=>({name:'game-only',apply:'build',closeBundle(){for(const f of ['corner','london/plaster.ktx2'])rmSync('dist/'+f,{recursive:true,force:true})}})
export default defineConfig(({mode})=>({
 base:'./',
 server:{host:'127.0.0.1'},
 plugins:mode==='corner'?[]:[gameOnly()],
 build:{target:'es2022',outDir:mode==='corner'?'dist-corner':'dist',chunkSizeWarningLimit:900,
  rollupOptions:{input:mode==='corner'?['index.html','corner.html']:['index.html'],output:{manualChunks:(id:string)=>id.includes('node_modules/three')?'three':undefined}}}
}))
