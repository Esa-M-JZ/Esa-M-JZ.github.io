// Real-time character, skinned in the vertex stage. Atlas is the neutral material,
// with dynamic eyelids, glints, gaze and blue/amber illumination on top.
(function(){
'use strict';
const scene=document.querySelector('.hero'),actor=document.getElementById('actor');
const atlas=actor.querySelector('img'),sky=document.getElementById('harbor');
let canvas=actor.querySelector('canvas');
const vertex=`
 precision highp float;
 attribute vec3 position;
 attribute vec3 normal;
 attribute vec2 uv;
 attribute vec2 bone;
 varying vec2 point;
 varying vec3 N;
 varying float shade;
 uniform vec4 pose;
 vec3 spin(vec3 p,vec3 r){
  vec3 c=cos(r),s=sin(r);
  vec3 a=vec3(p.x*c.x+p.z*s.x,p.y,p.z*c.x-p.x*s.x);
  vec3 b=vec3(a.x,a.y*c.y+a.z*s.y,a.z*c.y-a.y*s.y);
  return vec3(b.x*c.z-b.y*s.z,b.y*c.z+b.x*s.z,b.z);
 }
 void main(){
   vec3 center=vec3(636.,523.,25.);
   vec3 angles=pose.xyz*bone.x;
   vec3 q=spin(position-center,angles)+center;
   q.y+=pose.w*mix(.72,1.,step(.8,bone.x));
   gl_Position=vec4(q.x/627.-1.,1.-q.y/627.,-q.z/555.,1.);
   point=uv; N=spin(normal,angles);
   shade=bone.y*(1.+.25*sin(angles.x)*normal.x+.27*sin(angles.y)*normal.y);
 }`;
const frag=`
 precision highp float;
 uniform sampler2D paint;
 uniform vec4 pose;
 uniform vec3 eyes;
 uniform vec2 light;
 varying vec2 point;
 varying vec3 N;
 varying float shade;
 void main(){
   vec2 t=point;
   vec3 n=normalize(N);
   float f=shade;
   float gloss=0.;
   if(t.y>396. && t.y<446. && t.x>490. && t.x<790.){
    float q=t.x<641.?(t.x-498.)/102.:(781.-t.x)/97.;
    if(q>0. && q<1.){
     float arc=4.*q*(1.-q),axis=415.+24.*q;
     float top=axis-(21.+7.*q)*arc, bottom=axis+(15.-10.*q)*arc;
     float fold=mix(top,bottom,eyes.z);
     if(t.y>top-4. && t.y<bottom+2.){
      if(eyes.z>.015 && t.y<fold-1.){
        float d=fold-t.y;
        t.y=bottom+8.+d*.1;
        f*=.95-.19*d/38.;
      }else if(eyes.z>.015 && t.y<fold+2.){
        t.y=top-2.;
        f*=.28;
      }else if(t.y>top+1.){
        float k=smoothstep(0.,5.,min(t.y-top-1.,bottom-t.y))*arc;
        t-=eyes.xy*k;
        vec2 glint=t-vec2(t.x<640.?567.:722.,413.)-light*1.5;
        gloss=.23*exp(-dot(glint,glint)*.085);
      }
     }
    }
   }
   vec4 base=texture2D(paint,t/1254.);
   if(base.a<.065)discard;
   vec3 key=normalize(vec3(light.x*.73-.17,light.y*.53-.33,.85));
   float rim=pow(1.-abs(n.z),3.);
   vec3 edge=mix(vec3(1.,.60,.20),vec3(.15,.54,1.),smoothstep(-.6,.55,n.x));
   float spec=pow(max(0.,dot(reflect(-key,n),vec3(0.,0.,1.))),22.);
   float shine=point.y<365.?.095:.031;
   vec3 col=base.rgb*f*(.979+.036*max(0.,dot(n,key))) + gloss + shine*spec*vec3(.86,.92,1.);
   col+=edge*rim*max(.0,.105+.066*dot(n,key))*shade;
   gl_FragColor=vec4(col*base.a,base.a);
 }`;
function hardware(gl){
 const {vertices,indices}=window.studioMesh(false);
 const p=gl.createProgram();
 for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,frag]]){
  const shader=gl.createShader(type);gl.shaderSource(shader,src);gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(shader));
  gl.attachShader(p,shader);
 }
 gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
 gl.useProgram(p);
 const upload=(t,data)=>{gl.bindBuffer(t,gl.createBuffer());gl.bufferData(t,data,gl.STATIC_DRAW)};
 upload(gl.ARRAY_BUFFER,vertices);upload(gl.ELEMENT_ARRAY_BUFFER,indices);
 for(const [name,n,off] of [['position',3,0],['uv',2,3],['bone',2,5],['normal',3,7]]){
  const loc=gl.getAttribLocation(p,name);gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc,n,gl.FLOAT,false,40,off*4);
 }
 const uniform=x=>gl.getUniformLocation(p,x);
 const pose=uniform('pose'),eyes=uniform('eyes'),lit=uniform('light');
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
 gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 gl.uniform1i(uniform('paint'),0);
 gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
 gl.clearColor(0,0,0,0);
 return function(a,b,c,d,e,f,g,lx,ly){
  gl.viewport(0,0,canvas.width,canvas.height);
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.uniform4f(pose,a,b,c,d);gl.uniform3f(eyes,e,f,g);gl.uniform2f(lit,lx,ly);
  gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
 };
}
function portable(){
 const pad=document.createElement('canvas');pad.width=pad.height=1254;
 const read=pad.getContext('2d',{willReadFrequently:true});
 read.drawImage(atlas,0,0);
 const px=read.getImageData(0,0,1254,1254).data;
 pad.width=pad.height=1;
 const g=canvas.getContext('2d'),mesh=window.studioMesh(true);
 let n,draw,img;
 return function(...args){
  if(n!==canvas.width){
   n=canvas.width;draw=window.studioCPU(mesh,px,n);
   img=new ImageData(draw(...args),n,n);
  }else draw(...args);
  g.putImageData(img,0,0);
 };
}
let render,soft=false,enabled=!document.documentElement.classList.contains('still');
let overlay=false,visible=true,raf=0,then=0,nowT=0,x=0,y=0,dx=0,dy=0,gx=0,gy=0,release=0,down=false,blinkAt=2.6,nod=-5,seen=false;
let width=0,height=0,scroll=scrollY;
const {min,max,abs,sin,cos,exp}=Math;
const fit=a=>max(-1,min(1,a));
function resize(){
 width=scene.clientWidth;height=scene.clientHeight;
 if(!render)return;
 const size=soft?min(700,max(512,Math.round(actor.clientHeight*.88))):min(1600,max(640,Math.round(actor.clientHeight*min(devicePixelRatio||1,2))));
 if(canvas.width!==size)canvas.width=canvas.height=size;
 update(performance.now(),true);
}
function cancel(){cancelAnimationFrame(raf);raf=0;then=0}
function tick(ms){
 raf=0;if(!render||!visible||overlay||document.hidden||!enabled)return;
 update(ms,false);raf=requestAnimationFrame(tick);
}
function start(){cancel();if(enabled&&visible&&render&&!document.hidden)raf=requestAnimationFrame(tick)}
function update(ms,force){
 const duration=then?ms-then:16.67;
 if(!force&&then&&duration<(soft?(down||ms<release?32:47):15))return;
 const dt=min(.08,max(0,duration*.001));then=ms;nowT+=dt;
 const t=nowT;
 const following=down||release>ms;
 const ax=following?dx:.135*sin(t*1.26+.31)+.051*sin(t*2.13);
 const ay=following?dy:.104*cos(t*1.68)-.035;
 const k=1-exp(-dt*(following?8.6:3.7));
 x+=(ax-x)*k;y+=(ay-y)*k;
 gx+=(ax-gx)*(1-exp(-dt*17));gy+=(ay-gy)*(1-exp(-dt*17));
 const offset=t-nod;
 const bow=offset<.68?sin(offset*11.4)*exp(-offset*4.2)*.13:0;
 const elapsed=t-blinkAt;
 const close=elapsed>0&&elapsed<.17?sin(PI*elapsed/.17):0;
 if(elapsed>.2)blinkAt=t+3.45+Math.random()*3.2;
 const yaw=.216*x;
 const pitch=.089*y+bow+.0035*sin(2.25*t);
 const tilt=.026*x+.0055*sin(t*1.36);
 const breath=-3.1*sin(1.88*t);
 if(enabled){
  render(yaw,pitch,tilt,breath,4.7*gx+2.8*(gx-x),2.8*gy,close,gx,gy);
  sky.style.transform='translate3d('+(-12*x)+'px,'+(-7*y)+'px,0)';
 }else{render(0,0,0,0,0,0,0,0,0);sky.style.removeProperty('transform')}
 if(!seen){actor.classList.add('live');seen=true}
}
const PI=Math.PI;
function fallback(){
 const next=document.createElement('canvas');next.setAttribute('aria-hidden','true');
 canvas.replaceWith(next);canvas=next;soft=true;render=portable();
 actor.dataset.renderer='software-3d';resize();start();
}
function create(){
 const gl=canvas.getContext('webgl',{antialias:true,alpha:true,depth:true,premultipliedAlpha:true,powerPreference:'low-power'});
 try{
  if(!gl)return fallback();
  render=hardware(gl);
  actor.dataset.renderer='webgl';
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();cancel();fallback()},{once:true});
  resize();start();
 }catch(e){console.warn('Character rendering switched to software',e);fallback()}
}
function input(e){
 if(!e.isPrimary||!enabled)return;
 if(e.target.closest('a,button:not(#actor)')&&e.pointerType!=='mouse')return;
 dx=fit((e.clientX/width-.5)*2.28);dy=fit((e.clientY+scroll-height*.39)/(.5*height));
 release=performance.now()+2300;
 if(e.type==='pointerdown'){down=true;if(e.pointerType!=='mouse')release+=900}
}
const passive={passive:true};
scene.addEventListener('pointermove',input,passive);
scene.addEventListener('pointerdown',input,passive);
function out(e){down=false;release=performance.now()+(e.type==='pointerup'?1350:380)}
for(const ev of ['pointerup','pointercancel','pointerleave'])scene.addEventListener(ev,out,passive);
window.addEventListener('blur',out);
actor.addEventListener('click',()=>{if(enabled){nod=nowT;blinkAt=nowT+.065}});
actor.addEventListener('keydown',e=>{
 if(!enabled||!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','Home'].includes(e.key))return;
 e.preventDefault();release=performance.now()+2300;
 dx=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;
 dy=e.key==='ArrowDown' ? .86 : e.key==='ArrowUp' ? -.86 : 0;
});
window.addEventListener('mjz-motion',e=>{enabled=e.detail;if(!render)return;cancel();dx=dy=x=y=gx=gy=0;release=0;down=false;resize();start()});
if('IntersectionObserver' in window)new IntersectionObserver(([v])=>{visible=v.isIntersecting;start()}).observe(scene);
document.addEventListener('visibilitychange',start);
new MutationObserver(()=>{overlay=!!document.querySelector('dialog[open]');start()}).observe(document.getElementById('viewer'),{attributes:true,attributeFilter:['open']});
window.addEventListener('resize',resize,{passive:true});
window.addEventListener('scroll',()=>{scroll=scrollY},{passive:true});
if('ResizeObserver' in window)new ResizeObserver(resize).observe(actor);
if(atlas.complete&&atlas.naturalWidth)create();else atlas.addEventListener('load',create,{once:true});
})();
