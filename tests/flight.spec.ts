import {test,expect} from '@playwright/test'
test('fly, roll, boost, brake',async({page:p})=>{
 await p.goto('/?scene=flight')
 await p.waitForFunction(()=> (window as any).__game?.frames>3)
 await p.keyboard.down('KeyW');await p.keyboard.down('Shift')
 await p.waitForFunction(()=> (window as any).__game.speed>70)
 await p.keyboard.press('q')
 await p.waitForFunction(()=> (window as any).__game.roll>0)
 await p.keyboard.up('KeyW')
 await p.waitForFunction(()=> (window as any).__game.speed===0)
 expect(await p.evaluate(()=> (window as any).__game.energy)).toBeLessThan(100)
})
