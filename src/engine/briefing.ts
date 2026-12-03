import { PLANETS } from '../data/planets';
import { createCanvasFallback } from './fallback';

const vertex = `#version 300 es
void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.-1.,0.,1.);}`;
// Seeded stars are 3D points. During a jump each point becomes a projected
// line segment along its depth axis. FOV changes the same projection.
const skyVertex = `#version 300 es
precision highp float;
uniform vec2 res; uniform float jump; uniform float mode; uniform float count;
out float brightness;
float rnd(float v){return fract(sin(v*127.1+311.7)*43758.5453);}
void main(){
 float id=mode<.5?float(gl_VertexID):floor(float(gl_VertexID)/2.);
 float end=mode<.5?0.:mod(float(gl_VertexID),2.);
 float depth=.65+3.4*rnd(id+17.);
 float aspect=res.x/res.y;
 float baseFocal=1./tan(radians(27.));
 vec2 xy=(vec2(rnd(id+1.),rnd(id+89.))*2.-1.)*1.12*depth/baseFocal*vec2(aspect,1.);
 float focal=1./tan(radians(mix(27.,41.,jump)));
 float z=max(.12,depth*(1.-jump*.30-end*jump*.64));
 vec2 ndc=xy*focal/z/vec2(aspect,1.);
 gl_Position=vec4(ndc*z,0.,z);
 gl_PointSize=1.+1.9*pow(rnd(id+67.),8.);
 brightness=(.18+.65*pow(rnd(id+9.),2.))*(mode<.5?1.-jump*.35:jump*.8);
}
`;
const skyFragment=`#version 300 es
precision highp float;uniform float mode;in float brightness;out vec4 colour;
void main(){float a=mode<.5?1.-smoothstep(.15,.5,length(gl_PointCoord-.5)):1.;colour=vec4(vec3(.74,.82,.90),a*brightness);}
`;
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
  float large=fbm(p*4.);float fine=fbm(p*32.);float ridge=1.-abs(2.*fbm(p*13.)-1.);
  float terrain=smoothstep(.22,.76,large*.72+fine*.28);
  if(kind<1.5){float flow=fbm(p*vec3(4.,8.,5.));float duneNoise=fbm(p*vec3(4.,19.,8.));float dunes=.5+.5*sin(p.y*68.+flow*20.+duneNoise*3.);float basins=smoothstep(.28,.70,large);terrain=.19+.36*basins+.10*dunes+.13*ridge+.18*fine;}
  if(kind>1.5&&kind<2.5){float cap=smoothstep(.58,.93,abs(n.y));float crack=smoothstep(.91,.995,ridge);terrain=.45+.34*terrain+.16*cap-.10*crack;}
  if(kind>2.5&&kind<4.5)terrain=smoothstep(.40,.56,large+fine*.1)*.52+.19;
  if(kind>4.5&&kind<5.5)terrain=.26+fine*.32+step(.965,noise(p*84.))*.38;
  if(kind>5.5)terrain=.16+.64*smoothstep(.78,.97,ridge);
  vec3 albedo=mix(vec3(.20,.22,.25),vec3(.67,.70,.73),clamp(terrain,0.,1.));
  vec3 light=normalize(vec3(-.72,.44,.53));
  vec3 grad=vec3(noise(p*68.+vec3(.11,0,0)),noise(p*68.+vec3(0,.11,0)),noise(p*68.+vec3(0,0,.11)))-noise(p*68.);
  vec3 normal=normalize(n+grad*.14);float ndl=dot(normal,light);float day=smoothstep(-.055,.065,ndl);
  float relief=(noise(p*96.)-.5)*.035+(.5-fine)*.035;
  float lighting=.04+day*(.09+.88*max(ndl,0.));
  float fresnel=pow(1.-n.z,4.)*smoothstep(-.22,.65,ndl);
  result=albedo*(lighting+relief*day)+vec3(.30,.43,.57)*fresnel*.42;
  result=mix(bg,result,1.-smoothstep(.998-fwidth(d),1.,d));
 }
 float atmosphere=exp(-max(0.,d-1.)*145.)*smoothstep(.985,1.002,d)*(1.-smoothstep(1.012,1.035,d));
 result+=vec3(.34,.48,.62)*atmosphere*.26*clamp(.65-uv.x+.4*uv.y,0.,1.);
 result=mix(result,bg,jump*.55);
 colour=vec4(result,1.);
}`;
function makeRenderer(canvas: HTMLCanvasElement, fragment: string, skyMode = false) {
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:true});
 if(!gl) return null;
 const compile=(type:number,source:string)=>{const s=gl.createShader(type);if(!s)throw Error('Shader allocation');gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s)??'Shader compilation');return s;};
 const program=gl.createProgram();if(!program)throw Error('Program allocation');
 const vs=compile(gl.VERTEX_SHADER,skyMode?skyVertex:vertex),fs=compile(gl.FRAGMENT_SHADER,fragment);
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
   if(skyMode){
    gl.clearColor(5/255,6/255,10/255,1);gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);
    const count=Math.max(180,Math.floor(w*h/2100));
    gl.uniform1f(loc('count'),count);gl.uniform1f(loc('mode'),0);gl.drawArrays(gl.POINTS,0,count);
    if(values.jump>.01){gl.uniform1f(loc('mode'),1);gl.drawArrays(gl.LINES,0,count*2);}
    gl.disable(gl.BLEND);
   }else gl.drawArrays(gl.TRIANGLES,0,3);
   canvas.dataset.rendered='true';
 },dispose(){gl.deleteVertexArray(vao);gl.deleteProgram(program);}};
}
export function createBriefing():void{
 const root=document.documentElement;
 const stars=document.querySelector<HTMLCanvasElement>('#universe');
 const planet=document.querySelector<HTMLCanvasElement>('#planet-canvas');
 const jumpCanvas=document.querySelector<HTMLCanvasElement>('#orbit-jump');
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 if(!stars||motion.matches||new URLSearchParams(location.search).has('lite')){createCanvasFallback();return;}
 const sky=makeRenderer(stars,skyFragment,true);if(!sky){createCanvasFallback();return;}
 let sphere:ReturnType<typeof makeRenderer>=null;
 let orbitSky:ReturnType<typeof makeRenderer>=null;
 let lastSkySize='',wasJump=false;
 let kind=PLANETS.find(p=>p.id===document.querySelector<HTMLElement>('.planet-card.is-selected')?.dataset.planet)?.kind??1;
 let jumpAt=-10000,raf=0,stopped=false,planetVisible=false,last=0;
 const observer=new IntersectionObserver(([entry])=>{planetVisible=entry.isIntersecting;},{threshold:.03});
 if(planet)observer.observe(planet);
 const onJump=()=>{jumpAt=performance.now();root.dataset.jumpCount=String(Number(root.dataset.jumpCount??0)+1);};
 const onPlanet=(event:Event)=>{kind=PLANETS.find(p=>p.id===(event as CustomEvent<string>).detail)?.kind??1;};
 const stop=()=>{if(stopped)return;stopped=true;cancelAnimationFrame(raf);observer.disconnect();sky.dispose();sphere?.dispose();orbitSky?.dispose();document.removeEventListener('navigator-hyperspace',onJump);document.removeEventListener('navigator-planet-change',onPlanet);};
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
   const skySize=stars!.clientWidth+'x'+stars!.clientHeight+'@'+ratio;
   if(skySize!==lastSkySize||jump>0||wasJump){sky!.draw({jump,time:now/1000},ratio);lastSkySize=skySize;}
   wasJump=jump>0;last=now;
   if(planet&&planetVisible){try{if(!sphere&&planet.dataset.rendered!=='false')sphere=makeRenderer(planet,planetFragment);sphere?.draw({kind,spin:now*.000012,jump},ratio);}catch{planet.dataset.rendered='false';}}
   if(jumpCanvas){const active=planetVisible&&jump>.12;if(active){try{orbitSky??=makeRenderer(jumpCanvas,skyFragment,true);orbitSky?.draw({jump,time:now/1000},ratio);jumpCanvas.dataset.active=String(Boolean(orbitSky));}catch{jumpCanvas.dataset.active='false';}}else jumpCanvas.dataset.active='false';}
  }
  raf=requestAnimationFrame(render);
 }
 raf=requestAnimationFrame(render);window.addEventListener('pagehide',stop,{once:true});
}
