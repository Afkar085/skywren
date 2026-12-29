// All future gameplay constants belong here. No gameplay has been implemented yet.
export const CONFIG = {
  setup: { fov: 42, near: 0.1, far: 100, camera: [6, 4, 7] as const,
    target: [0, 1, 0] as const, maxPixelRatio: 1.5, rotationSpeed: 0.2,
    maxDelta: 0.1, exposure: 1.2, background: 0x18232e, ground: 0x25343f,
    sunIntensity: 4, ambientIntensity: 2, shadowSize: 1024 }
} as const;


export const R={ids:[1,2,3,4,5,6],best:[[],[2,3],[2,3],[5,6],[5,6],[4],[1]],turn:[1,1,.8,.8,1,1,1],speed:[1,1,1,1,.7,.85,.85],count:5,engineer:3,anchor:3,start:5,platform:2,amber:0xf0a030,amberGlow:.35,intro:7.8,quick:3.1,launch:18,normal:[50,50,52,54,56],hard:[36,36,36,37,38],final:50,short:45,tower:7,extra:3,save:1000,bonus:500,crown:2000,second:20,gap:2,lock:1.5,slowLock:3,settle:.6,range:6,slow:.2,scan:3,scanBlink:12,travel:1.6,stagger:.2,push:8,penalty:1.5,mouse:.008,forceKeys:1.6,frequency:.8,frequencyY:1.13,amplitude:.55,amplitudeY:.45,tolerance:.26,
 tilt:.2,shake:.05,shakeSpeed:3,crownHigh:4.5,crownLow:2.4,recallArc:18,ledge:5,wheelMouse:.012,wheelPick:.35,lockShot:1.2,placeShot:.5,fall:2.6,fallGravity:50,fallOut:16,pauseGuard:300,low:5,away:1000}
export const C={
 traffic:[8,12,11,14,10,13],farCar:55,train:24,boat:4,size:780, ceiling:260, edge:18, step:1/60, cruise:45,boost:75,dive:.45,zoomNear:.26,zoomFar:1.7,zoomStep:.0011,freeBack:7,acc:30,brake:45,turn:110,minTurn:55,follow:6.3,energy:100,drain:20,fill:12,bob:.15,lag:.15,bank:40,roll:.6,cool:1.5,lean:.16,
 look:.003,pitch:1.48,cam:7,far:10,fov:70,wide:85,eye:1.7,foot:4,narrow:60,sharp:1.5,
 // body pose and follow camera (rates are per second, higher is quicker)
 flat:1,flatMax:.95,leanFirst:.14,bodyFollow:10,bankFollow:8,bobFollow:3,camFollow:4,camOut:4,camGap:.25,camRoll:8,
 settle:6,settleRate:4,
 // gamepad: dead zone, and how many mouse pixels a second a full right stick is worth
 dead:.15,padPixels:700,
 /** ledge she walks up without a jump, and the drop she follows down */ ledge:.42,
 cable:{x:690,from:318,mid:470,to:521,low:[33,38],top:61.4,side:6,trip:120,rest:.16},
 radius:.55,height:1.9,hit:25,stun:.4,rebound:.45,soft:12,gravity:20,jump:1.2,hold:.22,walk:2,run:6,suitWalk:2.5,suitRun:8,
 points:[[300,40,250],[150,30,300],[590,55,250],[120,60,600],[150,35,110],[690,60,470],[390,30,700],[460,170,80]],
 river:[[0,330],[150,300],[300,380],[450,400],[600,340],[780,395]],width:60,cell:40
}


// Rescue marker, edge arrow and smoke flare
export const H={margin:80,behind:.12,smokePuffs:44,smokeColor:0xf0742a,smokeHeight:90,smokeSpeed:9,smokeStart:1.5,smokeEnd:7,smokeDrift:7,touchHeight:.5}

// Suit: 24 plates and ten moving fin blades. Times are the long suit up in seconds (BRIEF section 11).
export const TRAIN={speed:20,boost:60,at:[300,34,384]}
export const S={
 // start of the group, gap between its plates, flight time
 groups:[[.8,.15,.6],[2,.12,.55],[3,.12,.55],[4.3,.25,.8],[5.5,.12,.5],[6.6,.2,.55]],
 open:.84,total:7.8, snap:.85, stand:.13, arc:.55, spin:1.6, blend:.7,
 // four shots of the long version, then the camera swings round to the normal view
 cuts:[2.95,4.25,6.5,7.45], fovShot:38, swingOut:.8, swingUp:1.2, flare:[4.9,5.7,6.6,7.4],
 // each shot moves from one row to the next: degrees around her (0 = in front), distance, camera height, height it looks at
 shots:[[[38,2.0,.38,.34],[18,1.7,.5,.62]],[[-42,2.1,.7,.85],[-22,1.9,1.4,1.28]],[[158,3.7,1.75,1.2],[196,3.2,1.65,1.3]],[[16,1.55,1.66,1.58],[2,1.2,1.62,1.6]]],
 quickShots:[[[34,3.1,.9,.9],[128,3.3,1.9,1.25]]],
 title:{angle:-28,drift:9,rate:.18,away:3.3,height:1.35,look:1.0,side:1.75},
 quiver:.035, quiverRate:30, quiverFade:9, sparks:10, sparkTime:.32, sparkSpeed:2.4, sparkGravity:6, sparkSize:.035,
 // rack stands beside the platform: distance, shelf heights, column spacing, and what sits where (row by row)
 rack:{x:1.72,z:-.25,turn:1.15,shelves:[.32,.72,1.12,1.52,1.98],column:.34,out:.115},
 left:[['boot_l','calf_l',''],['knee_l','thigh_l','belly'],['hip_l','pelvis','chest'],['forearm_l','shoulder_l','visor'],['fin_l','helmet','jaw']],
 right:[['boot_r','calf_r',''],['knee_r','thigh_r','back'],['hip_r','tail',''],['forearm_r','shoulder_r',''],['fin_r','','']],
 // a piece left at a damaged place opens out, so it can be seen holding it
 held:1.9, slab:1.05, leaveStagger:.09, swap:2.2, returnTime:.74, volley:.35, punch:1.5, swapFrom:9,
 // Free Roam: loose plates live on the terrace. Extra seconds for each metre between her and the terrace, coming (with a limit) and going home.
 call:{perMetre:.0016,most:.75,home:.0022}, flap:{hover:.17,climb:.36,cruise:.04,rate:6.4},
 // fin blades in degrees from hanging straight down: lowest blade, then the step to the next one
 fins:{foot:[3,2.2],hover:[58,20],cruise:[50,15.5],boost:[30,8.5],brake:[66,25],roll:[12,4]}, finRate:7,
 // movement
 fade:9, fast:14, walkFull:2.5, runFrom:3.2, runFull:5.5, armsOut:.17, legTrail:.28, legRate:5, brakeFrom:14, landTime:.55, twist:.22,
 detailRange:5,near:25, far:80,
 // light lines and thrusters
 glow:.9, glowFast:3.2, flame:[.16,.95], flameWidth:.052, flameColor:0x8fe9ff,
 // colour, metalness, roughness, clear coat, light. Light -1 marks a worn edge.
 look:{skin:[0xb8704c,0,.58,0,0],ceramic:[0xe6dcc6,0,.35,.6,0],spare:[0xd8d4c8,0,.38,.6,0],edge:[0xcfc4ae,0,.5,.3,-1],marigold:[0xe0921e,0,.38,.6,0],metal:[0xb7c3cb,1,.3,0,0],rubber:[0x15171a,0,.7,0,0],
  light:[0x8fe8dc,0,.4,0,1],ink:[0x20242a,0,.6,0,0],visor:[0x073d41,0,.05,1,0],trim:[0x454a58,0,.85,0,0],canvas:[0x2c363d,0,.9,0,0],lens:[0x123c3c,0,.08,1,0],steel:[0x4c535a,.9,.45,0,0],warm:[0xa9803a,.8,.4,0,0],fabric:[0x2b2f3c,0,.85,0,0]} as Record<string,number[]>,
 weave:420, chips:.62,
 slim:.012,
 // her own head: height where the hood is cut away, where the braid hangs from, how far it lifts per metre a second, lift in flight, how quickly it follows
 head:{cut:1.535,root:[0,1.655,-.108],trail:.09,fly:1.1,rate:7}
}
// Evening light from STYLE.md, scaled for the open grey city
/** Keeping it smooth. Picture sharpness steps, ms per frame that count as slow or fast, how long to watch (ms), how many fast windows before going back up, and at a steady 60 how many windows before trying one step sharper (doubles each time that fails). */
export const D={economy:2,sharp:[1,.92,.84,.76,.68],slow:17.6,verySlow:24,fast:11,window:2000,clip:50,patience:5,steady:17.1,retry:6,settle:12,severe:31}
export const L={floors:[5,7,6,9,3,4,5,4,10,13,16,19],close:75,mid:210,exposure:1.1,env:.54,sun:7.2,sunColor:0xffae62,azimuth:1.38,
 // The sky picture has its sun at 6 degrees. The light comes in at 15, so it still reaches into the streets.
 elevation:15,fog:0xb2becd,haze:.00112,fogHigh:210,fogLight:.92,shadow:1536,reach:26,depth:220,bias:-.0004,normal:.05,skyTurn:-.7572038,
 // city light: map edge, size of the neighbourhood in metres, darkest corner, how fast it opens upward, sky light on plain materials
 margin:60,around:13,corner:.34,open:24,skyLight:0xcad8ec,bounce:0xd9b48c,ambient:1.05,plain:1.95,near:.3,nearClose:.08,far:2600}

export const FX={hit:.1,dust:1.15,dustPuffs:46,trail:26,trailGap:.045,trailLife:.95,tremor:.83,interval:7.5,flock:4,swell:2.4,urgent:9,flutter:2.2,flutterHz:29}

/** Fighting the machines. Speeds in metres a second, times in seconds. */
export const F={most:26,/** metres from the camera where a simple machine is drawn, times its size */ far:38,swarm:150,bolts:60,
 // how many machines break out at each rescue, and how many of them are big
 waves:[5,7,9,11,13],bigs:[0,1,2,2,3],hardExtra:3,practice:3,score:100,bossScore:3000,
 pit:15,rise:22,pace:2.2,wake:150,ring:15,sight:75,speed:26,size:1.35,bigSize:2.3,bigHp:4,
 reload:4.2,slag:46,lead:.75,reach:1.15,shove:9,drain:14,stagger:.3,
 range:130,cone:.2,coneBare:.085,boltSpeed:210,gap:.14,gapOne:.27,gapChest:.42,chest:1,
 kick:52,stomp:16,scanTime:1.1,scanReach:150,
 // the Grinder: body rings, distance between them, how fast it crawls, radius of its loop, seconds to climb the tower
 rings:9,spacing:6.1,crawl:15,loop:27,climb:4.6,vent:10,core:16,volley:2.8,brood:5,bossTime:60,fall:3.2,
 // Free Roam: where the nest is, first wave, growth and pause between waves
 nest:[510,48,650],first:5,more:2,rest:7}

export const AUX={
 backShare:.5,bootShare:.25,accLoss:.34,rock:.046,rate:9.4,
 pilot:.12,hover:.89,thrust:.51,radius:.055,cant:.19,surge:.11
}
