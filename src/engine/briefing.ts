import { PLANETS } from '../data/planets';
import { createCanvasFallback } from './fallback';

const vertex = `#version 300 es
void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.-1.,0.,1.);}`;
const starFragment = `#version 300 es
precision highp float;
uniform vec2 res; uniform float jump; uniform float time;
out vec4 colour;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){
 vec2 uv=gl_FragCoord.xy/res;vec2 p=(gl_FragCoord.xy-.5*res)/res.y;
 float fov=tan(radians(mix(27.,41.,jump)))/tan(radians(27.));
 vec2 q=p*fov;
 float star=0.;
 for(int i=0;i<3;i++){float scale=105.+float(i)*43.;vec2 xy=q*scale+vec2(float(i)*29.3,17.);vec2 cell=floor(xy);vec2 seed=vec2(hash(cell),hash(cell+19.));vec2 d=fract(xy)-seed*.72-.14;
 float radius=.04+hash(cell+7.)*.14;
 float hit=1.-smoothstep(radius*.2,radius,length(d));
 star+=hit*step(.978,hash(cell+vec2(9.,3.)))*(.18+.64*hash(cell+4.));}
 float a=atan(p.y,p.x);float rad=length(p);float n=hash(vec2(floor(a*95.),0.));
 float streak=pow(max(0.,cos(a*95.+n*6.28)),60.)*smoothstep(.06,.23,rad)*step(.73,n)*smoothstep(.08,.38,fract(rad*2.-time*2.+n))*jump;
 vec3 bg=vec3(.0196,.0235,.0392);
 colour=vec4(bg+vec3(.72,.79,.87)*star+vec3(.42,.58,.75)*streak,1.);
}`;
const planetFragment = `#version 300 es
precision highp float;
uniform vec2 res;uniform float kind;uniform float spin;uniform float jump;
out vec4 colour;
float hash(vec3 p){p=fract(p*.3183099+vec3(.13,.41,.71));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*noise(p);p=p*2.03+vec3(13.4,5.7,9.3);a*=.5;}return s;}
void main(){
 vec2 uv=(gl_FragCoord.xy-.5*res)/min(res.x,res.y);
 vec3 bg=vec3(.0196,.0235,.0392);
 float r=.425;float d=length(uv)/r;
 float star=step(.9992,hash(vec3(floor(gl_FragCoord.xy/2.),9.)))*.16;
 vec3 result=bg+star;
 if(d<1.){
  vec3 n=vec3(uv/r,sqrt(max(0.,1.-d*d)));
  float angle=spin+kind*.71;mat3 rot=mat3(cos(angle),0.,-sin(angle),0.,1.,0.,sin(angle),0.,cos(angle));
  vec3 p=rot*n+kind*3.1;
  float large=fbm(p*5.);float fine=fbm(p*29.);float ridge=1.-abs(2.*fbm(p*11.)-1.);
  float terrain=smoothstep(.22,.76,large*.72+fine*.28);
  if(kind<1.5){float duneNoise=fbm(p*vec3(3.,16.,7.));float dunes=.5+.5*sin(p.y*47.+large*14.+duneNoise*5.);float basins=smoothstep(.35,.68,large);terrain=.25+.26*basins+.14*dunes+.11*ridge+.18*fine;}
  if(kind>1.5&&kind<2.5)terrain=.58+.38*terrain;
  if(kind>2.5&&kind<4.5)terrain=smoothstep(.40,.56,large+fine*.1)*.52+.19;
  if(kind>4.5&&kind<5.5)terrain=.26+fine*.32+step(.965,noise(p*84.))*.38;
  if(kind>5.5)terrain=.16+.64*smoothstep(.78,.97,ridge);
  vec3 albedo=mix(vec3(.20,.22,.25),vec3(.67,.70,.73),clamp(terrain,0.,1.));
  vec3 light=normalize(vec3(-.72,.44,.53));
  float ndl=dot(n,light);float day=smoothstep(-.05,.08,ndl);
  float relief=(noise(p*96.)-.5)*.035+(.5-fine)*.035;
  float lighting=.04+day*(.09+.88*max(ndl,0.));
  float fresnel=pow(1.-n.z,4.)*smoothstep(-.22,.65,ndl);
  result=albedo*(lighting+relief*day)+vec3(.30,.43,.57)*fresnel*.42;
 }
 float atmosphere=exp(-max(0.,d-1.)*175.)*smoothstep(.984,1.005,d)*(1.-smoothstep(1.015,1.045,d));
 result+=vec3(.34,.48,.62)*atmosphere*.26*clamp(.65-uv.x+.4*uv.y,0.,1.);
 result=mix(result,bg,jump*.55);
 colour=vec4(result,1.);
}`;
function makeRenderer(canvas: HTMLCanvasElement, fragment: string) {
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:true});
 if(!gl) return null;
 const compile=(type:number,source:string)=>{const s=gl.createShader(type);if(!s)throw Error('Shader allocation');gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s)??'Shader compilation');return s;};
 const program=gl.createProgram();if(!program)throw Error('Program allocation');
 const vs=compile(gl.VERTEX_SHADER,vertex),fs=compile(gl.FRAGMENT_SHADER,fragment);
 gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
 gl.deleteShader(vs);gl.deleteShader(fs);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program)??'Program link');
 const vao=gl.createVertexArray();gl.bindVertexArray(vao);
 const uniforms=new Map<string,WebGLUniformLocation|null>();
 const loc=(name:string)=>{if(!uniforms.has(name))uniforms.set(name,gl.getUniformLocation(program,name));return uniforms.get(name)??null;};
 return {draw(values:Record<string,number>,ratio:number){
   const w=Math.max(1,Math.round(canvas.clientWidth*ratio)),h=Math.max(1,Math.round(canvas.clientHeight*ratio));
   if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
   gl.viewport(0,0,w,h);gl.useProgram(program);gl.bindVertexArray(vao);gl.uniform2f(loc('res'),w,h);
   for(const [name,value] of Object.entries(values))gl.uniform1f(loc(name),value);
   gl.drawArrays(gl.TRIANGLES,0,3);canvas.dataset.rendered='true';
 },dispose(){gl.deleteVertexArray(vao);gl.deleteProgram(program);}};
}
export function createBriefing():void{
 const root=document.documentElement;
 const stars=document.querySelector<HTMLCanvasElement>('#universe');
 const planet=document.querySelector<HTMLCanvasElement>('#planet-canvas');
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 if(!stars||motion.matches||new URLSearchParams(location.search).has('lite')){createCanvasFallback();return;}
 const sky=makeRenderer(stars,starFragment);if(!sky){createCanvasFallback();return;}
 let sphere:ReturnType<typeof makeRenderer>=null;
 let kind=PLANETS.find(p=>p.id===document.querySelector<HTMLElement>('.planet-card.is-selected')?.dataset.planet)?.kind??1;
 let jumpAt=-10000,raf=0,stopped=false,planetVisible=false,last=0;
 const observer=new IntersectionObserver(([entry])=>{planetVisible=entry.isIntersecting;},{threshold:.03});
 if(planet)observer.observe(planet);
 const onJump=()=>{jumpAt=performance.now();};
 const onPlanet=(event:Event)=>{kind=PLANETS.find(p=>p.id===(event as CustomEvent<string>).detail)?.kind??1;};
 const stop=()=>{if(stopped)return;stopped=true;cancelAnimationFrame(raf);observer.disconnect();sky.dispose();sphere?.dispose();document.removeEventListener('navigator-hyperspace',onJump);document.removeEventListener('navigator-planet-change',onPlanet);};
 const fallback=()=>{stop();createCanvasFallback();};
 stars.addEventListener('webglcontextlost',event=>{event.preventDefault();fallback();},{once:true});
 planet?.addEventListener('webglcontextlost',event=>{event.preventDefault();planet.dataset.rendered='false';sphere=null;},{once:true});
 motion.addEventListener('change',()=>{if(motion.matches)fallback();});
 document.addEventListener('navigator-hyperspace',onJump);document.addEventListener('navigator-planet-change',onPlanet);
 root.dataset.renderMode='webgl';
 function render(now:number){
  if(stopped)return;
  const phase=(now-jumpAt)/1050;
  const jump=phase>=0&&phase<=1?Math.sin(phase*Math.PI):0;
  const ratio=Math.min(devicePixelRatio||1,root.dataset.quality==='low'?.75:1.25);
  if(now-last>32||jump>0){
   sky!.draw({jump,time:now/1000},ratio);last=now;
   if(planet&&planetVisible){if(!sphere&&planet.dataset.rendered!=='false')sphere=makeRenderer(planet,planetFragment);sphere?.draw({kind,spin:now*.000012,jump},ratio);}
  }
  raf=requestAnimationFrame(render);
 }
 raf=requestAnimationFrame(render);window.addEventListener('pagehide',stop,{once:true});
}
