export function startSky(motion:MediaQueryList){
 const canvas=document.querySelector<HTMLCanvasElement>('#universe')!;
 const ctx=canvas.getContext('2d',{alpha:false});
 if(!ctx)return{jump(){}};
 const c=ctx;let w=0,h=0,ratio=1,raf=0,at=-10000,previous=0;
 let seed=9324;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const stars=Array.from({length:280},()=>({x:random(),y:random(),size:.35+random()*.65,alpha:.12+random()*.24,depth:.3+random()*.7}));
 function resize(){w=innerWidth;h=innerHeight;ratio=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);c.setTransform(ratio,0,0,ratio,0,0);draw(performance.now());}
 function draw(now:number){c.fillStyle='#050505';c.fillRect(0,0,w,h);const phase=(now-at)/850,jump=!motion.matches&&phase>=0&&phase<=1?Math.sin(phase*Math.PI):0;const offset=motion.matches?0:scrollY*.018;
 for(const star of stars.slice(0,Math.max(75,Math.min(280,Math.floor(w*h/4800))))){const x=star.x*w,y=((star.y*h-offset*star.depth)%h+h)%h;const dx=x-w/2,dy=y-h/2;c.globalAlpha=star.alpha*(.55+.45*(1-Math.min(1,Math.hypot(dx/w,dy/h))));c.fillStyle='#dedede';c.strokeStyle='#dedede';if(jump>.01){c.beginPath();c.moveTo(x,y);c.lineTo(x+dx*jump*.5,y+dy*jump*.5);c.lineWidth=star.size;c.stroke();}else{c.beginPath();c.arc(x,y,star.size,0,Math.PI*2);c.fill();}}
 c.globalAlpha=1;const vignette=c.createRadialGradient(w/2,h/2,Math.min(w,h)*.15,w/2,h/2,Math.hypot(w,h)*.52);vignette.addColorStop(0,'rgba(0,0,0,0)');vignette.addColorStop(1,'rgba(0,0,0,.65)');c.fillStyle=vignette;c.fillRect(0,0,w,h);canvas.dataset.rendered='true';
 }
 function frame(now:number){if(!document.hidden&&(now-previous>65||now-at<850)){draw(now);previous=now;}raf=requestAnimationFrame(frame);}
 resize();raf=requestAnimationFrame(frame);addEventListener('resize',resize,{passive:true});addEventListener('pagehide',()=>cancelAnimationFrame(raf),{once:true});
 return{jump(){if(!motion.matches){at=performance.now();canvas.dataset.jumps=String(Number(canvas.dataset.jumps??0)+1);}}};
}