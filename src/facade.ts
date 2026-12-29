import * as T from 'three'
import {lit} from './light'
// Walls, windows, doors, shops and roofs of the city. Every pattern fades to its average before it gets thinner than a pixel,
// so nothing flickers in flight and all three model levels look alike.
export const FACADE_GLSL=`
const vec3 BRICK_MEAN=vec3(.30,.245,.215);
vec3 brickwork(vec3 c,vec2 m){c=mix(vec3(dot(c,vec3(.35,.55,.1))),c,.74)*1.06;return c*mix(vec3(1.),clamp(texture2D(townBrick,m/vec2(1.125,1.05)).rgb/BRICK_MEAN,.35,1.9),.85);}
float stain(vec2 m){return texture2D(townStone,m).g*2.6;}
/** A pane at p (0 to 1) in a window of \`size\` metres. rgb of \`glow\` is light from the glass, a is how much frame covers it. */
vec4 pane(int kind,vec2 p,vec2 size,float r,float r2,vec3 n,out vec3 frame){
 vec3 look=normalize(vTown-cameraPosition),along=vec3(n.z,0.,-n.x);
 vec2 m=p*size;float px=max(fwidth(m.x),fwidth(m.y)),cover=0.;frame=vec3(.045,.05,.055);
 vec2 edge=min(m,size-m);
 if(kind==2){ // iron mill window under a flat arch
  cover=max(bars(m.x,size.x/max(3.,floor(size.x/.55+.5)),.045,px),bars(m.y,size.y/4.,.045,px));
  float curve=size.y-.30*(2.*p.x-1.)*(2.*p.x-1.);
  cover=max(cover,1.-smoothstep(.05-px,.05+px,min(edge.x,min(m.y,curve-m.y))));
  frame=mix(frame,vec3(.24,.105,.07),smoothstep(-px*.5,px*.5,m.y-curve));
 }else if(kind==3){ // painted sash
  frame=vec3(.80,.77,.70);
  cover=max(bars(m.x,size.x/3.,.028,px),bars(m.y,size.y/4.,.028,px));
  cover=max(cover,line(m.y-size.y*.5,.07,size.y,px));
  cover=max(cover,1.-smoothstep(.075-px,.075+px,min(edge.x,edge.y)));
 }else if(kind==4){
  frame=vec3(.10,.115,.125);
  cover=max(line(m.x-size.x*.5,.06,size.x*.5,px),1.-smoothstep(.05-px,.05+px,min(edge.x,edge.y)));
  if(p.y<.2){cover=1.;frame=mix(vec3(.11,.15,.17),vec3(.17,.19,.19),r2);} // spandrel
 }else{
  frame=vec3(.07,.06,.055);
  cover=max(bars(m.x,size.x/3.,.06,px),line(m.y-size.y*.78,.07,size.y,px));
  cover=max(cover,1.-smoothstep(.07-px,.07+px,min(edge.x,edge.y)));
 }
 // A room with depth behind the glass.
 float into=max(.09,-dot(look,n));vec3 d=vec3(dot(look,along),look.y,into);
 vec3 q=vec3(m.x+.5,m.y+.45,0.),room=vec3(size.x+1.,size.y+.9,kind==7?5.:3.2);
 vec3 t3=(step(0.,d)*room-q)/(d+vec3(1e-4)*(step(0.,d)*2.-1.));float t=min(t3.x,min(t3.y,t3.z));vec3 hit=q+d*t;
 float on=kind==7?.85:step(.74,r)*(.55+.45*r2);
 vec3 wall=mix(vec3(.50,.42,.33),vec3(.34,.38,.40),step(.5,fract(r*7.)));
 if(t==t3.y)wall=d.y<0.?vec3(.20,.13,.08):vec3(.62);
 if(t==t3.z&&hit.y<1.25+.7*fract(r*31.)&&abs(hit.x-room.x*fract(r*17.))<.8)wall*=.35;
 if(kind==7&&t==t3.z)wall*=.5+.9*step(.35,fract(hit.x*1.7))*step(.3,fract(hit.y*1.9));
 vec3 lamp=hit-vec3(room.x*.5,room.y-.35,1.5);
 vec3 inside=wall*(vec3(.035,.045,.058)+vec3(1.,.60,.27)*on*1.9/(1.+1.1*dot(lamp,lamp)));
 if(kind==3){ // curtains
  float w=.10+.20*fract(r*13.),s=min(p.x,1.-p.x);
  inside=mix(inside,mix(vec3(.46,.41,.34),vec3(.25,.29,.33),step(.6,fract(r*5.)))*(.10+on*.42)*(.85+.15*sin(m.x*60.)*(1.-smoothstep(.01,.05,px))),smoothstep(w+px,w-px,s));
 }
 if(kind==4||kind==2){float drop=fract(r*9.7);if(drop>.55&&p.y>1.35-drop)inside=mix(inside,vec3(.42,.40,.36)*(.13+on*.5),.85);} // blinds
 // Sky in the glass, or the dark street opposite.
 vec3 b=reflect(look,n);b.xz+=(vec2(r,r2)-.5)*.035;
 float rise=vTown.y+34.*b.y/max(.12,length(b.xz))-townHeights(vTown.xz+normalize(b.xz+1e-4)*30.).g;
 vec3 mirror=mix(vec3(.12,.105,.095),townSky(b),smoothstep(-9.,5.,rise));
 float shine=(kind==4?.20:.055)+(kind==4?.75:.9)*pow(1.-into,5.);
 vec3 glow=inside*(1.-shine)+mirror*shine;
 float sun=max(0.,dot(b,SUN));
 glow+=vec3(1.,.62,.30)*(60.*pow(sun,900.)+1.6*pow(sun,40.))*shine*townSun(vTown,n);
 // Shade under the head of the opening.
 glow*=.55+.45*smoothstep(0.,.35,size.y-m.y);
 return vec4(glow,cover);
}`
const SURFACE=`
 vec3 faceN=inverseTransformDirection(normalize(vNormal),viewMatrix);
 int kind=int(vKind.x*16.);vec3 tone=vColor.rgb;vec2 m=vMetres*64.;
 if(kind>=2&&kind<=4||kind==7){
  vec3 frame;vec4 g=pane(kind,vMetres,vColor.rg*8.,fract(vKind.y+vSeed*7.31),fract(vColor.b+vSeed*3.17),faceN,frame);
  diffuseColor.rgb=frame*g.a;totalEmissiveRadiance+=g.rgb*(1.-g.a);
 }else if(kind==5){
  vec2 size=vColor.rg*8.,p=vMetres,e=p*size;float px=fwidth(e.y)+1e-4,r=fract(vKind.y+vSeed*5.7);
  vec3 paint=r<.25?vec3(.012,.013,.015):r<.45?vec3(.018,.05,.035):r<.6?vec3(.13,.018,.015):r<.8?vec3(.016,.03,.07):vec3(.16,.12,.07);
  vec2 c=abs(fract(vec2(p.x*2.,p.y*3.7))-.5);float inset=smoothstep(.36-px,.36+px,max(c.x,c.y));
  diffuseColor.rgb=paint*(.65+.45*inset);
  if(p.y>.82){diffuseColor.rgb=vec3(.7,.66,.58)*bars(e.x,size.x/5.,.03,px);totalEmissiveRadiance+=vec3(.55,.36,.18)*(1.-bars(e.x,size.x/5.,.03,px))*.6;}
  if(length(e-vec2(size.x*.78,1.05))<.045)diffuseColor.rgb=vec3(.7,.5,.2);
 }else if(kind==6){
  vec2 q=vMetres*36.;float px=max(fwidth(q.x),fwidth(q.y));
  float cloudy=stain(q/11.+vSeed),fine=stain(q/2.3);
  vec2 sheet=vec2(floor(q.x/1.2),floor(q.y/6.+fract(sin(floor(q.x/1.2)*12.9)*43.)));
  float seam=max(bars(q.x+.6,1.2,.05,px),line((fract(q.y/6.+fract(sin(floor(q.x/1.2)*12.9)*43.))-.5)*6.,.05,6.,px));
  vec3 felt=tone*(.72+.16*pick(sheet+vSeed))*(.55+.45*cloudy)*(.8+.2*fine);
  felt=mix(felt,tone*1.45,step(.965,pick(floor(q/vec2(2.1,1.7))+vSeed*3.))*.55);
  felt*=1.-.38*seam;
  vec2 rim=min(vMetres,1.-vMetres)*36.;felt*=.62+.38*smoothstep(0.,1.6,min(rim.x,rim.y));
  // Shallow puddles mirror the evening sky.
  float wet=smoothstep(.60,.66,stain(q/23.+vSeed*.7)*.55+cloudy*.12+.12*sin(q.x*.31+vSeed*9.)*sin(q.y*.27))*step(1.2,min(rim.x,rim.y));
  vec3 look=normalize(vTown-cameraPosition);
  felt*=1.-.55*wet;totalEmissiveRadiance+=wet*townSky(reflect(look,vec3(0.,1.,0.)))*(.03+.8*pow(1.-max(0.,-look.y),5.));
  diffuseColor.rgb=felt;
 }else if(kind==8){
  float px=max(fwidth(m.x),fwidth(m.y)),row=floor(m.y/.24),far=smoothstep(.05,.2,px);
  vec2 id=vec2(floor(m.x/.3+.5*mod(row,2.)),row);
  diffuseColor.rgb=tone*(.72+.5*mix(pick(id+vSeed),.5,far))*(1.-.45*bars(m.y,.24,.03,px))*(.75+.25*stain(m/3.));
 }else if(kind==9){
  vec2 p=vMetres;diffuseColor.rgb=tone;
  if(vKind.y>.985)diffuseColor.rgb=mix(tone,vec3(.72,.68,.58),smoothstep(-.1,.1,sin(p.x*69.)/max(1.,fwidth(p.x)*60.)));
  else{ // gold lettering, only a suggestion of words
   float px=fwidth(p.x)*30.,n=floor(p.x*30.),ink=step(.22,pick(vec2(n,vKind.y+vSeed)))*step(.18,p.x)*step(p.x,.82)*step(.3,p.y)*step(p.y,.72);
   float stroke=max(step(fract(p.x*30.),.35),step(.5,pick(vec2(n,floor(p.y*7.)+vSeed)))*step(fract(p.x*30.),.75));
   diffuseColor.rgb=mix(tone,vec3(.75,.58,.28),ink*mix(stroke,.45,smoothstep(.2,.8,px)));
  }
 }else{
  bool masonry=kind==0;
  vec3 c=tone*(.94+.12*fract(vSeed*5.3));
  float broad=stain(m/9.+vSeed),fine=stain(m/1.7);
  if(masonry&&vPlaster<.5)c=brickwork(c,m);
  else c*=.90+.10*fine;
  if(masonry||kind==10){
   c*=.80+.20*broad;
   c*=mix(.62,1.,smoothstep(0.,2.2,vTown.y+broad*.6));                     // splashed base
   float drip=stain(vec2(m.x/1.3,m.y/14.));c*=1.-.16*smoothstep(.95,1.35,drip); // rain streaks
  }else c*=.82+.18*fine;
  diffuseColor.rgb=c;
 }
`
/** plaster: 0 brick, 1 smooth. */
export function facadeMaterial(plaster:number,shadow=false){
 return lit(new T.MeshLambertMaterial({vertexColors:true}),'facade'+plaster+shadow,s=>{
  s.vertexShader='attribute vec2 kindAt;varying vec2 vKind,vMetres;varying float vSeed,vPlaster;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  vKind=kindAt;vMetres=uv;vPlaster=${plaster.toFixed(1)};
  #ifdef USE_INSTANCING
  vSeed=fract(sin(dot(instanceMatrix[3].xz,vec2(12.9898,78.233)))*437.585);
  #else
  vSeed=.37;
  #endif`)
  s.fragmentShader=s.fragmentShader.replace('void main() {','varying vec2 vKind,vMetres;varying float vSeed,vPlaster;\n'+FACADE_GLSL+'\nvoid main() {').replace('#include <color_fragment>',SURFACE)
 })
}
/** Plain boxes for the skyline: the same windows, laid out by the shader on a grid. */
export function skylineMaterial(){
 return lit(new T.MeshLambertMaterial({color:0xffffff}),'skyline',s=>{
  s.vertexShader='varying vec3 vBox,vSize;varying float vSeed;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  vSize=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vBox=(position+vec3(.5))*vSize;
  vSeed=fract(sin(dot(instanceMatrix[3].xz,vec2(12.9898,78.233)))*437.585);`)
  s.fragmentShader=s.fragmentShader.replace('void main() {','varying vec3 vBox,vSize;varying float vSeed;\n'+FACADE_GLSL+'\nvoid main() {').replace('#include <color_fragment>',`
   vec3 faceN=inverseTransformDirection(normalize(vNormal),viewMatrix);
   vec3 tone=vSeed<.3?vec3(.36,.15,.09):vSeed<.55?vec3(.42,.27,.15):vSeed<.8?vec3(.74,.69,.58):vec3(.22,.26,.29);
   if(faceN.y>.5)diffuseColor.rgb=vec3(.16,.155,.15)*(.6+.4*stain(vBox.xz/11.));
   else{
    vec2 m=vec2(abs(faceN.x)>.5?vBox.z:vBox.x,vBox.y);int kind=vSeed<.55?2:vSeed<.8?3:4;
    vec2 cell=vec2(kind==4?3.:3.6,3.2),id=floor(m/cell),q=fract(m/cell)*cell,size=kind==3?vec2(1.24,1.9):kind==2?vec2(2.5,2.05):vec2(2.85,2.6),o=(cell-size)*.5;
    vec2 p=(q-o)/size;float far=smoothstep(.5,1.6,max(fwidth(m.x),fwidth(m.y)));
    vec3 wall=(vSeed<.55?brickwork(tone,m):tone)*(.8+.2*stain(m/9.));
    if(all(greaterThan(p,vec2(0.)))&&all(lessThan(p,vec2(1.)))&&m.y<vSize.y-.7){
     vec3 frame;vec4 g=pane(kind,p,size,pick(id+vSeed*31.),pick(id.yx+vSeed*17.),faceN,frame);
     diffuseColor.rgb=mix(frame*g.a,wall*.55,far*.5);totalEmissiveRadiance+=g.rgb*(1.-g.a)*(1.-far*.5);
    }else diffuseColor.rgb=wall*mix(1.,.78,far*.5);
   }`)
 })
}
