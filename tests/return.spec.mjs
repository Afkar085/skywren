import {test,expect} from '@playwright/test'
test('F brings 24 plates back in under three quarters of a second',async({page})=>{
 await page.goto('/?scene=roam&manual')
 await page.waitForFunction(()=>window.__game?.frames>4)
 const count=()=>page.evaluate(()=>suit.plates.filter(p=>p.group>=0&&!p.parent&&p.on).length)
 for(const [ticks,n] of [[136,0],[45,24]]){
  await page.keyboard.press('f')
  await page.evaluate(n=>advance(n),ticks)
  await expect.poll(count).toBe(n)
 }
})