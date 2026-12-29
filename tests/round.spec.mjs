// One full round in real time with real keys and mouse, for `npm run check`.
import {expect,test} from '@playwright/test'
test('full round with real keys',async({browser,baseURL})=>{
 test.setTimeout(240_000)
 process.env.SKYWREN_URL=baseURL
 const {createPlayer}=await import('../scripts/player.mjs')
 const p=await createPlayer(browser,'?seed=123');await p.k.press('Enter')
 const s=await p.round()
 expect([s.state,s.saved,s.won]).toEqual(['result',5,true]);expect(p.errors).toEqual([])
 expect((await p.gaps()).filter(g=>g[0]>200)).toEqual([])
 // Play Again is ready at once, without a page load.
 const t=Date.now();await p.k.press('Enter');await p.until(s=>s.state==='workshop');expect(Date.now()-t).toBeLessThan(2000)
 await p.page.close()
})
