import * as T from 'three'
import {C,L} from './config'
// One place for city light: haze that matches the sky, sun shadows for the whole map and darker street corners.
const {degToRad}=T.MathUtils
export const toSun=new T.Vector3(Math.cos(L.azimuth),Math.tan(degToRad(L.elevation)),Math.sin(L.azimuth)).normalize()
const f=(n:number)=>n.toFixed(5),v3=(v:number[])=>`vec3(${v.map(f).join()})`
const N=1024,SPAN=C.size+2*L.margin
const map=new T.DataTexture(new Uint16Array(N*N*2),N,N,T.RGFormat,T.HalfFloatType)
map.minFilter=map.magFilter=T.LinearFilter;map.internalFormat='RG16F'
export const town={townMap:{value:map},townBrick:{value:null as T.Texture|null},townStone:{value:null as T.Texture|null},townTime:{value:0},townNoise:{value:noise()}}

/** Soft tiled noise in four sizes, for water, stains and leaves. Made here, so nothing has to be downloaded. */
function noise(){
 const n=256,data=new Uint8Array(n*n*4),rnd=(x:number,y:number,m:number,s:number)=>{const v=Math.sin((x%m)*127.1+(y%m)*311.7+s*74.7)*43758.5453;return v-Math.floor(v)}
 for(let y=0;y<n;y++)for(let x=0;x<n;x++)for(let c=0;c<4;c++){
  let v=0,a=.5
  for(let m=4<<c;m<=n/2&&a>.05;m*=2,a*=.5){const u=x/n*m,w=y/n*m,i=Math.floor(u),j=Math.floor(w),p=u-i,q=w-j,s=p*p*(3-2*p),t=q*q*(3-2*q);v+=a*T.MathUtils.lerp(T.MathUtils.lerp(rnd(i,j,m,c),rnd(i+1,j,m,c),s),T.MathUtils.lerp(rnd(i,j+1,m,c),rnd(i+1,j+1,m,c),s),t)}
  data[(y*n+x)*4+c]=v*255
 }
 const t=new T.DataTexture(data,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t
}

/** Works out, for every square metre, how high the shadow reaches (red) and how tall the surroundings are (green). */
export function bakeShade(boxes:{x:number,z:number,w:number,d:number,h:number}[]){
 const tall=new Float32Array(N*N),shade=new Float32Array(N*N),at=(m:number)=>Math.round((m+L.margin)/SPAN*N)
 for(const {x,z,w,d,h} of boxes)for(let j=Math.max(0,at(z-d));j<Math.min(N,at(z+d));j++)for(let i=Math.max(0,at(x-w));i<Math.min(N,at(x+w));i++)tall[j*N+i]=Math.max(tall[j*N+i],h)
 // March away from the sun one row at a time. Reading between two columns also softens far shadow edges.
 const side=toSun.x/toSun.z,drop=toSun.y/toSun.z*SPAN/N
 for(let j=N-2;j>=0;j--)for(let i=0;i<N;i++){
  const u=Math.min(N-1.001,Math.max(0,i+side)),a=Math.floor(u),k=u-a,r=(j+1)*N+a,top=(n:number)=>Math.max(tall[n],shade[n])
  shade[j*N+i]=Math.max(0,top(r)*(1-k)+top(r+1)*k-drop)
 }
 // Two box blurs give a smooth height of the neighbourhood.
 const R=Math.round(L.around/SPAN*N);let from=tall
 for(let pass=0;pass<4;pass++){
  const to=new Float32Array(N*N),step=pass%2?N:1,line=pass%2?1:N
  for(let q=0;q<N;q++){let sum=0;const g=(n:number)=>from[q*line+Math.min(N-1,Math.max(0,n))*step];for(let n=-R;n<=R;n++)sum+=g(n);for(let n=0;n<N;n++){to[q*line+n*step]=sum/(2*R+1);sum+=g(n+R+1)-g(n-R)}}
  from=to
 }
 const out=map.image.data as unknown as Uint16Array
 for(let n=0;n<N*N;n++){out[n*2]=T.DataUtils.toHalfFloat(shade[n]);out[n*2+1]=T.DataUtils.toHalfFloat(from[n])}
 map.needsUpdate=true
}

/** Reads four colours from the sky picture and rewrites the haze so far buildings melt into the same sky. Call before any shader compiles. */
export function matchSky(sky:T.DataTexture){
 const {data,width,height}=sky.image as unknown as {data:Uint16Array,width:number,height:number},sunU=((Math.atan2(toSun.z,toSun.x)+L.skyTurn)/(2*Math.PI)+.5)*width
 const mean=(low:number,high:number,near:number,wide:number)=>{
  const c=[0,0,0];let n=0
  for(let y=Math.floor((.5-high/180)*height);y<=(.5-low/180)*height;y++)for(let x=0;x<width;x+=4){
   let d=Math.abs(x-sunU);d=Math.min(d,width-d)/width*360;if(d<near||d>wide)continue
   const i=(y*width+x)*4;for(let k=0;k<3;k++)c[k]+=Math.min(6,T.DataUtils.fromHalfFloat(data[i+k]));n++
  }
  return v3(c.map(v=>v/Math.max(1,n)))
 }
 const ch=T.ShaderChunk as Record<string,string>
 ch.fog_pars_vertex='#ifdef USE_FOG\nvarying vec3 vFogDir;\n#endif'
 ch.fog_vertex='#ifdef USE_FOG\nvFogDir=(vec4(mvPosition.xyz,0.)*viewMatrix).xyz;\n#endif'
 ch.fog_pars_fragment=`#ifdef USE_FOG
varying vec3 vFogDir;
uniform vec3 fogColor;uniform float fogDensity;
#endif`
 ch.common+=`
const vec3 SUN=${v3(toSun.toArray())};
vec3 townSky(vec3 d){
 float s=dot(normalize(d.xz+vec2(1e-5)),normalize(SUN.xz))*.5+.5,up=max(0.,d.y);
 vec3 low=mix(${mean(1,6,110,180)},${mean(1,6,14,50)},s*s*s);
 return mix(mix(low,${mean(16,30,60,180)},smoothstep(0.,.32,up)),${mean(55,85,0,180)},smoothstep(.3,.95,up));
}`
 // Mixed in before tone mapping, the same as the sky itself.
 ch.opaque_fragment+=`
#ifdef USE_FOG
{float far=length(vFogDir),high=max(0.,cameraPosition.y+vFogDir.y*.5);
 float thin=fogDensity*far*exp(-high*${f(1/L.fogHigh)});
 gl_FragColor.rgb=mix(gl_FragColor.rgb,townSky(vec3(vFogDir.x,0.,vFogDir.z)/far)*${f(L.fogLight)},1.-exp(-thin*thin));}
#endif`
 ch.fog_fragment=''
}

export const TOWN_GLSL=`
uniform sampler2D townMap,townBrick,townStone,townNoise;uniform float townTime;
varying vec3 vTown;
vec2 townHeights(vec2 p){return texture2D(townMap,(p+${f(L.margin)})/${f(SPAN)}).rg;}
/** 1 in the sun, 0 in the shadow of a building. */
float townSun(vec3 p,vec3 n){float s=townHeights(p.xz+n.xz*1.3).r;return smoothstep(-.2,1.1,p.y+.45-s);}
/** How much sky a spot sees between the buildings. */
float townOpen(vec3 p,vec3 n){float h=townHeights(p.xz+n.xz*5.).g;return mix(${f(L.corner)},1.,exp(-max(0.,h-p.y)*${f(1/L.open)}));}
float pick(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
/** A line that keeps its brightness but never flickers when it is thinner than a pixel. */
float line(float d,float t,float gap,float px){return mix(1.-smoothstep(t*.5-px*.6,t*.5+px*.6,abs(d)),min(1.,t/gap),smoothstep(.25,.7,px/gap));}
float bars(float x,float gap,float t,float px){return line((fract(x/gap+.5)-.5)*gap,t,gap,px);}
`
type Shader={uniforms:Record<string,{value:unknown}>,vertexShader:string,fragmentShader:string}
/** Adds the city light to any built-in material. `more` changes the shader further; give it a different `key`. */
export function lit<M extends T.Material>(m:M,key='',more?:(s:Shader)=>void):M{
 const old=m.onBeforeCompile
 m.onBeforeCompile=(s,r)=>{
  old.call(m,s,r);Object.assign(s.uniforms,town)
  s.vertexShader='varying vec3 vTown;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
  {vec4 w=vec4(transformed,1.);
  #ifdef USE_INSTANCING
  w=instanceMatrix*w;
  #endif
  vTown=(modelMatrix*w).xyz;}`)
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+TOWN_GLSL)
   .replace('#include <lights_fragment_begin>','vec3 townN=inverseTransformDirection(normal,viewMatrix);\n'+T.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );','getDirectionalLightInfo( directionalLight, directLight );directLight.color*=townSun(vTown,townN);'))
   .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
   {float o=townOpen(vTown,townN)${m instanceof T.MeshLambertMaterial?'*'+f(L.plain):''};reflectedLight.indirectDiffuse*=o;reflectedLight.indirectSpecular*=mix(o,1.,.35);}`)
  more?.(s)
 }
 m.customProgramCacheKey=()=>'town'+key+m.type
 return m
}
