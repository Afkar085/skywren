import * as T from 'three'
import {C} from './config'
import {lit} from './light'
// Roads, kerbs, paving, squares and the park are one surface. Nothing lies on top of it, so nothing can flicker.
const f=(n:number)=>n.toFixed(2)
/** Ground height of the river's middle line, as shader code. */
const riverCode=()=>{
 const r=C.river;let s=`float riverAt(float x){`
 for(let i=1;i<r.length;i++)s+=`${i<r.length-1?`if(x<${f(r[i][0])})`:''}return mix(${f(r[i-1][1])},${f(r[i][1])},(x-${f(r[i-1][0])})/${f(r[i][0]-r[i-1][0])});`
 return s+'}'
}
/** One value per 60 metre cell: 0 buildings, 1 open square. */
export function groundMaterial(isBuilt:(x:number,z:number)=>boolean){
 const n=48,cells=new Uint8Array(n*n)
 for(let j=0;j<n;j++)for(let i=0;i<n;i++)cells[j*n+i]=isBuilt((i-16)*60+30,(j-16)*60+30)?0:255
 const plan=new T.DataTexture(cells,n,n,T.RedFormat);plan.minFilter=plan.magFilter=T.NearestFilter;plan.needsUpdate=true
 const road={value:null as T.Texture|null}
 const m=lit(new T.MeshLambertMaterial(),'ground',s=>{
  Object.assign(s.uniforms,{plan:{value:plan},road})
  s.fragmentShader=s.fragmentShader.replace('void main() {',`uniform sampler2D plan,road;
  ${riverCode()}
  float stain(vec2 m){return texture2D(townStone,m).g*2.6;}
  float band(float d,float half_,float px){return 1.-smoothstep(half_-px*.6,half_+px*.6,abs(d));}
  void main() {`).replace('#include <color_fragment>',`
  vec2 w=vTown.xz;float px=max(fwidth(w.x),fwidth(w.y));
  float bank=abs(w.y-riverAt(w.x));
  if(bank<29.8)discard;
  vec2 cell=floor(w/60.),q=w-cell*60.-30.,a=abs(q);float m=max(a.x,a.y);     // q: from the middle of the block
  float open_=texture2D(plan,(cell+16.5)/48.).r;
  float park=length((w-vec2(390.,540.))/vec2(1.)),big=stain(w/19.),fine=stain(w/2.);
  vec3 asphalt=vec3(.092,.088,.084)*(.62+.38*texture2D(road,w/3.).g*4.)*(.75+.25*big);
  asphalt*=1.-.30*step(.93,pick(floor(w/vec2(3.1,4.3))))*step(m,34.);           // repairs
  vec2 lane=30.-a;                                                               // metres to the middle of each road
  float along=lane.x<lane.y?q.y:q.x,across=min(lane.x,lane.y),cross_=max(lane.x,lane.y);
  asphalt*=.90+.10*smoothstep(.2,1.1,abs(across-3.6));                          // worn wheel tracks
  vec3 c=asphalt;vec3 paint=vec3(.62,.60,.55)*(.55+.45*fine),yellow=vec3(.62,.40,.07)*(.6+.4*fine);
  if(cross_>9.5){
   float dash=step(.5,fract(along/6.));if(px>1.5)dash=.5;
   c=mix(c,paint,band(across,.07,px)*dash*min(1.,.14/max(px,.14)*1.4));
   float zebra=step(abs(cross_-11.6),1.4);
   if(zebra>.5)c=mix(c,paint,mix(step(.5,fract(across/1.1+.25)),.5,smoothstep(.2,.7,px)));
   c=mix(c,paint,band(cross_-14.2,.12,px)*min(1.,.24/max(px,.24)));
   for(int k=0;k<2;k++)c=mix(c,yellow,band(across-7.35-float(k)*.22,.045,px)*step(15.,cross_)*min(1.,.09/max(px,.09)));
  }
  vec2 hole=abs(w-floor(w/17.)*17.-8.5);c=mix(c,vec3(.045),step(max(hole.x,hole.y),.38)*step(.5,pick(floor(w/17.)))*(.6+.4*step(.5,fract(w.x*9.))));
  float kerb=22.;
  if(m<kerb){
   vec2 slab=vec2(w.x/.9+.5*mod(floor(w.y/.6),2.),w.y/.6);
   float gaps=max(bars((slab.x+.5)*.9,.9,.018,px),bars((slab.y+.5)*.6,.6,.018,px));
   vec3 stone=vec3(.30,.285,.26)*(.78+.30*mix(pick(floor(slab)),.5,smoothstep(.15,.5,px)))*(.62+.38*big)*(.85+.15*fine);
   c=stone*(1.-.45*gaps);
   if(m>kerb-.32)c=vec3(.36,.345,.32)*(.7+.3*big);
   if(m>kerb-.05)c*=.4;
   // Buildings meet the paving in a soft dark line.
   if(open_<.5)c*=.45+.55*smoothstep(18.,19.6,m);
   else if(m<16.){ // a garden square with crossing paths
    float path=min(min(a.x,a.y),abs(length(q)-5.5));
    vec3 grass=mix(vec3(.075,.115,.032),vec3(.13,.14,.045),stain(w/7.)*.5)*(.6+.4*texture2D(road,w/1.3).g*4.);
    grass*=.93+.07*step(.5,fract(q.x/3.));
    vec3 gravel=vec3(.40,.33,.24)*(.7+.3*fine);
    c=mix(gravel,grass,smoothstep(1.1-px,1.1+px,path));
    if(length(q)<1.6)c=vec3(.33,.31,.28);
    if(m>15.65)c=vec3(.05,.055,.055);
   }
  }else if(m<kerb+.5)c*=.72;                                                     // gutter
  if(max(abs(w.x-390.),abs(w.y-540.)*.88)<55.){
   vec2 k=w-vec2(390.,540.);float path=min(abs(abs(k.x)-32.),min(abs(k.x),abs(length(k)-20.)));
   vec3 grass=mix(vec3(.065,.105,.028),vec3(.14,.145,.05),stain(w/13.)*.5)*(.6+.4*texture2D(road,w/1.3).g*4.);
   c=mix(vec3(.40,.33,.24)*(.7+.3*fine),grass,smoothstep(1.5-px,1.5+px,path));
  }
  if(bank<44.&&w.x>-40.&&w.x<820.){ // embankment walk
   vec2 slab=w/vec2(1.2,1.2);float gaps=max(bars(w.x,1.2,.02,px),bars(w.y,1.2,.02,px));
   c=vec3(.33,.31,.275)*(.8+.25*mix(pick(floor(slab+.5)),.5,smoothstep(.2,.6,px)))*(.65+.35*big)*(1.-.4*gaps);
   if(bank>43.6)c=vec3(.36,.34,.31)*.8;
  }
  diffuseColor.rgb=c;`)
 })
 return {material:m,setRoad(t:T.Texture){road.value=t}}
}
