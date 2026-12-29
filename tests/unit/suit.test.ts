import {expect,test} from 'vitest'
import {D,S} from '../../src/config'
import {makeDetail} from '../../src/detail'

test('last plate of every group locks at the time in BRIEF section 11',()=>{
 const plates=[4,4,6,3,4,3],locks=[1.85,2.91,4.15,5.6,6.36,7.55]
 S.groups.forEach(([start,gap,flight],i)=>expect(start+gap*(plates[i]-1)+flight).toBeCloseTo(locks[i],5))
})
const play=(d:ReturnType<typeof makeDetail>,ms:number,seconds:number)=>{for(let t=0;t<seconds*1000;t+=ms)d.frame(ms)}
test('slow play lowers sharpness, and only very slow play loses shadows',()=>{
 const d=makeDetail();play(d,20,60)
 expect(d.sharp).toBe(D.sharp.at(-1));expect(d.shadows).toBe(true)
 play(d,30,5);expect(d.shadows).toBe(false)
})
test('60 fps and a single hitch change nothing, spare time brings sharpness back',()=>{
 const d=makeDetail();play(d,16.7,20);d.frame(300);play(d,16.7,20);expect(d.level).toBe(0)
 play(d,20,3);expect(d.level).toBe(1);play(d,8,14);expect(d.level).toBe(0)
})
test('a steady 60 fps earns sharpness back, and waits longer after a try that failed',()=>{
 const d=makeDetail(),windows=(ms:number,n:number)=>{for(let w=0;w<n;w++)for(let t=0;t<D.window;t+=ms)d.frame(ms)}
 windows(20,1);expect(d.level).toBe(1)
 windows(16.7,D.retry-1);expect(d.level).toBe(1);windows(16.7,1);expect(d.level).toBe(0)
 // That try fails at once, so the next one takes twice as long.
 windows(20,1);expect(d.level).toBe(1)
 windows(16.7,D.retry*2-1);expect(d.level).toBe(1);windows(16.7,1);expect(d.level).toBe(0)
})
