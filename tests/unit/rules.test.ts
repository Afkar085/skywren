import {expect,test} from 'vitest'
import {R} from '../../src/config'
import {best,finaleTime,lockTime,losses,order,pushNeeded,rank,recallProgress,recallTime,rescueTime,secondsScore} from '../../src/rules'

test('best piece for every place matches BRIEF section 3',()=>{
 const table=R.ids.map(site=>R.ids.filter(piece=>best(site,piece)))
 expect(table).toEqual([[2,3],[2,3],[5,6],[5,6],[4],[1]])
})
test('losses multiply',()=>{
 expect(losses(R.ids)).toEqual({turn:1,speed:1})
 expect(losses([1,2,4,5,6])).toEqual({turn:.8,speed:1})
 const all=losses([])
 expect(all.turn).toBeCloseTo(.8*.8);expect(all.speed).toBeCloseTo(.7*.85*.85)
 expect(losses([2,3,4,5,6])).toEqual({turn:1,speed:1})
})
test('order: five different places, same for a seed, never the same twice in a row',()=>{
 const seen=new Set<number>()
 let last=''
 for(let seed=0;seed<3000;seed++){
 const o=order(seed*1431655,last)
 expect(o).toHaveLength(5);expect(new Set(o).size).toBe(5)
 expect(o.every(i=>i>=1&&i<=6)).toBe(true);expect(o.join()).not.toBe(last)
 o.forEach(i=>seen.add(i));last=o.join()
 }
 expect(seen.size).toBe(6)
 expect(order(123,'')).toEqual(order(123,''))
 const same=order(123,'').join()
 expect(order(123,same).join()).not.toBe(same)
})
test('timers, bonus and Hard Mode',()=>{
 expect([0,1,2,3,4].map(i=>rescueTime(i,false,0))).toEqual([50,50,52,54,56])
 expect([0,1,2,3,4].map(i=>rescueTime(i,true,0))).toEqual([36,36,36,37,38])
 expect(rescueTime(1,false,R.extra)).toBe(53)
 expect([finaleTime(false,0),finaleTime(true,0)]).toEqual([50,45])
})
test('lock time, seconds score and push time',()=>{
 expect([lockTime(5,4),lockTime(5,1)]).toEqual([1.5,3])
 expect([secondsScore(12.9),secondsScore(.4),secondsScore(-1)]).toEqual([240,0,0])
 expect([5,3,0].map(pushNeeded)).toEqual([8,11,15.5])
})
test('ranks',()=>{
 expect(rank(5,5,true)).toBe('Skywren')
 expect(rank(5,5,false)).toBe('Guardian')
 expect(rank(5,4,true)).toBe('Guardian')
 expect(rank(4,4,true)).toBe('Engineer')
 expect(rank(3,0,false)).toBe('Engineer')
 expect(rank(2,2,true)).toBe('Apprentice')
 expect(rank(0,0,false)).toBe('Apprentice')
})
test('recall: 1.6 s each, 0.2 s apart',()=>{
 expect([0,1,5].map(recallTime)).toEqual([0,1.6,2.4000000000000004])
 expect(recallProgress(1.6,0)).toBe(1);expect(recallProgress(.2,1)).toBe(0);expect(recallProgress(1,1)).toBeCloseTo(.5)
})
