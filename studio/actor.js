// Real-time character, skinned in the vertex stage. Atlas is the neutral material,
// with dynamic eyelids, glints, gaze and blue/amber illumination on top.
(function(){
'use strict';
const scene=document.querySelector('.hero'),actor=document.getElementById('actor');
const atlas=actor.querySelector('img'),sky=document.getElementById('harbor');
let canvas=actor.querySelector('canvas');
// Uniform film response for both renderers. No extra texture, no per-frame readback.
let sourcePixels,original,graded,studioMode=true;
function colorStock(px){
 const soft=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)};
 const out=new Uint8ClampedArray(px);
 for(let y=0,i=0;y<1254;y++){
  const hair=1-soft((y-450)/67);
  const coat=soft((y-695)/155);
  const high=(y-282)/561;
  for(let x=0;x<1254;x++,i+=4){
   if(px[i+3]<4)continue;
   let r=px[i],g=px[i+1],b=px[i+2];
   const l=.226*r+.681*g+.093*b;
   const cyan=soft((g-r-17)/59)*soft((b-r-39)/84);
   const spill=cyan*(.84*hair+.38*coat);
   const gray=l*(1-.18*spill);
   r+=(gray*.87-r)*spill;g+=(gray*.94-g)*spill;b+=(gray*1.11-b)*spill;
   const q=x-628,side=soft((x-470)/501);
   const d=y-(765-.0011*q*q);
   const occ=.14*soft((d+3)/11)*(1-soft((d-8)/34))*(1-soft((Math.abs(q)-159)/109));
   const key=Math.max(0,1-((x-427)/586)**2-high*high);
   const gain=1.005+.042*key*key-.057*side-.023*coat-occ;
   const bounce=.045*soft((y-470)/180)*soft((x-600)/320);
   out[i]=r*(gain-.016-bounce)+.75;
   out[i+1]=g*(gain-.004)+1.2;
   out[i+2]=b*(gain+.018+bounce)+2.15+side*1.8;
  }
 }
 return out;
}
function prepare(){
 if(original)return;
 const pad=document.createElement('canvas');pad.width=pad.height=1254;
 const g=pad.getContext('2d',{willReadFrequently:true});
 g.drawImage(atlas,0,0);
 original=g.getImageData(0,0,1254,1254).data;
 pad.width=pad.height=1;
 graded=colorStock(original);
 sourcePixels=studioMode?graded:original;
}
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
 uniform float wink;
 uniform float studio;
 uniform vec2 light;
 varying vec2 point;
 varying vec3 N;
 varying float shade;
 void main(){
   vec2 t=point;
   vec3 n=normalize(N);
   float f=shade;
   float gloss=0.;


   vec4 base=texture2D(paint,t/1254.);
   // Two separate inset hemispheres. The lids and moving corneal glints stay in head space.
   if(t.y>497. && t.y<562.){
    float lid=max(eyes.z,t.x<624.?-wink:wink);
    float along=(t.x-(t.x<624.?483.:765.))/(t.x<624.?81.:73.);
    if(lid>.01 && abs(along)<1.){
     float easeOut=smoothstep(.02,.38,lid)*(1.-smoothstep(.91,1.,abs(along)));
     float fall=smoothstep(496.,505.,t.y)*(1.-smoothstep(552.,562.,t.y));
     float ht=mix(515.,512.,step(624.,t.x))+lid*(3.+33.*(1.-along*along));
     vec3 flesh=texture2D(paint,vec2(t.x,561.5)/1254.).rgb*(.985-.09*smoothstep(0.,22.,ht-t.y));
     vec3 crease=mix(flesh,vec3(.145,.064,.024),1.-smoothstep(1.4,3.7,abs(ht-t.y)));
     base.rgb=mix(base.rgb,crease,fall*easeOut*smoothstep(0.,7.,t.y-498.));
    }
    bool left=t.x<624.;
    float q=left?(t.x-426.)/131.:(t.x-702.)/115.;
    if(q>0. && q<1. && lid<.895){
     float arc=sqrt(sin(q*3.14159265));
     float top=left?515.+9.*q-4.3*arc*arc:524.-12.*q-4.*arc*arc;
     float bottom=(left?516.+6.*q:522.-10.*q)+34.*arc;
     float l=top+(bottom-top)*max(eyes.z,(left?-wink:wink));
     float a=min(t.y-top,bottom-t.y);
     if(a>0.){
      vec2 pupil=(t-vec2(left?499.:755.,left?521.:518.)-eyes.xy)/(left?37.:35.);
      float r=length(pupil);
      float v=clamp((t.y-top)/(bottom-top),0.,1.);
      vec3 sclera=vec3(1.,.941,.897)*(.75+.23*sin(v*2.66)+.03*arc);
      vec3 iris=mix(vec3(.101,.05,.046),vec3(.38,.171,.076),smoothstep(-.45,.93,pupil.y));
      iris=mix(vec3(.077,.047,.047),iris,smoothstep(.42,.67,r))*(1.-.55*smoothstep(.81,1.,r));
      vec2 refl=pupil-vec2(.176+light.x*.062,.089+light.y*.106);
      iris+=vec3(.99,.99,1.)*(1.-smoothstep(.071,.113,length(refl)));
      iris+=vec3(.68,.82,1.)*(1.-smoothstep(.031,.069,length(refl+vec2(.175,-.016))));
      vec3 eye=mix(iris,sclera,smoothstep(.965,1.01,r));
      eye*=.77+.23*smoothstep(0.,9.,t.y-l);
      vec3 skin=texture2D(paint,vec2(t.x,561.5)/1254.).rgb*(.985-.09*smoothstep(0.,22.,l-t.y));
      eye=mix(skin,eye,smoothstep(-.7,.7,t.y-l));
      eye=mix(eye,vec3(.124,.064,.047),1.-smoothstep(2.,4.,abs(t.y-l)));
      base.rgb=mix(base.rgb,eye,smoothstep(0.,2.,a));
     }
    }
   }
   if(base.a<.065)discard;
   vec3 col;
   if(studio>.5){
   vec3 key=normalize(vec3(-.47+.076*light.x,-.51+.043*light.y,.93));
   float diffuse=max(0.,dot(n,key));
   float side=smoothstep(-.10,.76,n.x);
   float edge=pow(max(0.,1.-abs(n.z)),2.65);
   vec3 halfV=normalize(key+vec3(0.,0.,1.));
   float nylon=smoothstep(690.,895.,t.y);
   float hair=1.-smoothstep(360.,505.,t.y);
   float spec=pow(max(0.,dot(halfV,n)),mix(19.,39.,hair));
   float broad=.949+.067*diffuse;
   col=base.rgb*f*broad;
   col+=mix(.019,.041,hair)*(1.-nylon*.61)*spec*vec3(.94,.96,1.);
   col+=edge*mix(.012,.032,side)*vec3(.75,.82,1.)*shade;
   }else{
   vec3 key=normalize(vec3(light.x*.73-.17,light.y*.53-.33,.85));
   float rim=pow(1.-abs(n.z),3.);
   vec3 edge=mix(vec3(.76,.81,1.),vec3(.15,.54,1.),smoothstep(-.6,.55,n.x));
   float spec=pow(max(0.,dot(reflect(-key,n),vec3(0.,0.,1.))),22.);
   float shine=point.y<365.?.035:.019;
   col=base.rgb*f*(.979+.036*max(0.,dot(n,key))) + gloss + shine*spec*vec3(.86,.92,1.);
   col+=edge*rim*max(.0,.066+.044*dot(n,key))*shade;
   }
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
 const winkU=uniform('wink'),pose=uniform('pose'),eyes=uniform('eyes'),lit=uniform('light');
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
 gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
 function uploadStock(){
  gl.uniform1f(uniform('studio'),studioMode?1:0);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1254,1254,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(sourcePixels.buffer,sourcePixels.byteOffset,sourcePixels.byteLength));
 }
 uploadStock(); refreshStock=uploadStock;
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 gl.uniform1i(uniform('paint'),0);
 gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
 gl.clearColor(0,0,0,0);
 return function(a,b,c,d,e,f,g,lx,ly,oneEye=0){
  gl.viewport(0,0,canvas.width,canvas.height);
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.uniform1f(winkU,oneEye);gl.uniform4f(pose,a,b,c,d);gl.uniform3f(eyes,e,f,g);gl.uniform2f(lit,lx,ly);
  gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
 };
}
let refreshStock;
function portable(){
 const g=canvas.getContext('2d'),mesh=window.studioMesh(true);
 let n,draw,img; refreshStock=()=>{n=0};
 return function(...args){
  if(n!==canvas.width){
   n=canvas.width;draw=window.studioCPU(mesh,sourcePixels,n,studioMode);
   img=new ImageData(draw(...args),n,n);
  }else draw(...args);
  g.putImageData(img,0,0);
 };
}


const glass=document.querySelector('.pins');
function project(yaw,pitch,roll,lift){
 glass.style.setProperty('--driftX',(yaw*35).toFixed(2)+'px');
 glass.style.setProperty('--driftY',(pitch*50+lift).toFixed(2)+'px');
}
let wink=0, winkAt=-3;
let aim='',focusX=0,focusY=0;
document.addEventListener('mjz:pose',e=>{
 aim=e.detail;
 if(aim&&enabled){nod=nowT;blinkAt=nowT+.08}
});
let render,soft=false,enabled=!document.documentElement.classList.contains('still');
let overlay=false,visible=true,raf=0,then=0,nowT=0,x=0,y=0,dx=0,dy=0,gx=0,gy=0,release=0,down=false,blinkAt=2.6,nod=-5,seen=false;
let width=0,height=0,scroll=scrollY;
let sample=0,busy=0,cap=884;
const {min,max,abs,sin,cos,exp}=Math;
const fit=a=>max(-1,min(1,a));
function resize(){
 width=scene.clientWidth;height=scene.clientHeight;
 if(!render)return;
 const size=soft?min(cap,max(504,Math.round(actor.clientHeight*1.02))):min(1600,max(640,Math.round(actor.clientHeight*min(devicePixelRatio||1,2))));
 if(canvas.width!==size)canvas.width=canvas.height=size;
 update(performance.now(),true);
}
function cancel(){cancelAnimationFrame(raf);raf=0;then=0}
function tick(ms){
 raf=0;if(!render||!visible||overlay||document.hidden||!enabled)return;
 update(ms,false);raf=requestAnimationFrame(tick);
}
function start(){cancel();if(enabled&&visible&&render&&!overlay&&!document.hidden)raf=requestAnimationFrame(tick)}
function update(ms,force){
 const duration=then?ms-then:16.67;
 if(!force&&then&&duration<(soft?(down||ms<release?32:47):15))return;
 const dt=min(.08,max(0,duration*.001));then=ms;nowT+=dt;
 const t=nowT;
 const following=down||release>ms;
 const ax=following?dx:.135*sin(t*1.26+.31)+.051*sin(t*2.13);
 const ay=following?dy:.104*cos(t*1.68)-.035;
 const k=1-exp(-dt*(following?6.3:3.7));
 x+=(ax-x)*k;y+=(ay-y)*k;
 gx+=(ax-gx)*(1-exp(-dt*23));gy+=(ay-gy)*(1-exp(-dt*23));
 const offset=t-nod;
 const bow=offset<.68?sin(offset*11.4)*exp(-offset*4.2)*.13:0;
 const elapsed=t-blinkAt;
 let close=elapsed>0&&elapsed<.17?sin(PI*elapsed/.17):0;
 if(elapsed>.2)blinkAt=t+3.45+Math.random()*3.2;

 const dest={works:[.11,-.024],games:[-.125,.013],cards:[.158,.054],skills:[-.092,.052],about:[.04,-.015]}[aim];
 const spring=1-exp(-dt*5.8);
 focusX+=((dest?dest[0]:0)-focusX)*spring;
 focusY+=((dest?dest[1]:0)-focusY)*spring;
 const yaw=fit((focusX+(aim?.083:(studioMode?.164:.21))*x)/.243)*.243;
 const pitch=focusY+(aim?.034:(studioMode?.068:.077))*y+bow+.0035*sin(2.25*t);
 const tilt=.023*x+focusX*.084+.0055*sin(t*1.36);
 const breath=-3.1*sin(1.88*t);
 const winkTime=t-winkAt;
 const oneEye=winkTime<.32 ? wink*Math.pow(sin(PI*winkTime/.32),.64):0;
 if(enabled){
  const before=soft?performance.now():0;
  render(yaw,pitch,tilt,breath,17.5*gx+3*(gx-x),8.7*gy,close,gx,gy,oneEye);project(yaw,pitch,tilt,breath);
  if(soft&&!force&&cap>500){
    busy+=performance.now()-before;
    if(++sample===14){
      // Scale only the CPU framebuffer when rendering time exceeds budget.
      // Keep the same mesh, eye coordinates and skin. No change for WebGL.
      if(busy/sample>37){
        cap=Math.max(500,Math.round(canvas.width*Math.max(.79,Math.sqrt(31*sample/busy))));
        if(cap<canvas.width){canvas.width=canvas.height=cap;render(yaw,pitch,tilt,breath,17.5*gx+3*(gx-x),8.7*gy,close,gx,gy,oneEye)}
      }
      sample=busy=0;
    }
  }
  sky.style.transform='translate3d('+(-12*x)+'px,'+(-7*y)+'px,0)';
 }else{project(0,0,0,0);render(0,0,0,0,0,0,0,0,0);sky.style.removeProperty('transform')}
 if(!seen){actor.classList.add('live');seen=true}
}
const PI=Math.PI;
function fallback(){
 const next=document.createElement('canvas');next.setAttribute('aria-hidden','true');
 canvas.replaceWith(next);canvas=next;soft=true;actor.classList.remove('live');seen=false;
 try{render=portable()}catch{actor.dataset.renderer='poster';return}
 actor.dataset.renderer='software-3d';resize();start();
}
function create(){
 try{prepare()}catch(err){console.warn('Texture unavailable',err);actor.dataset.renderer='poster';return}
 const gl=canvas.getContext('webgl',{antialias:true,alpha:true,depth:true,premultipliedAlpha:true,powerPreference:'low-power'});
 try{
  if(!gl)throw Error('No WebGL context');
  render=hardware(gl);
  actor.dataset.renderer='webgl';
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();cancel();fallback()},{once:true});
  resize();start();
 }catch(e){console.warn('Character rendering switched to software',e);fallback()}
}
function input(e){
 if(!e.isPrimary||!enabled||overlay)return;
 if(e.target.closest('a,button:not(#actor)')&&e.pointerType!=='mouse')return;
 const b=actor.getBoundingClientRect();
 const localX=(e.clientX-b.left)/b.width-.498;
 const localY=(e.clientY-b.top)/b.height-.42;
 dx=fit(localX*3.45);dy=fit(localY*3.6);
 release=e.pointerType==='mouse'?Infinity:performance.now()+2300;
 if(e.type==='pointerdown'){down=true;if(e.pointerType!=='mouse')release+=900}
}
const passive={passive:true};
window.addEventListener('pointermove',e=>{if(visible)input(e)},passive);
scene.addEventListener('pointerdown',input,passive);
function out(e){down=false;release=performance.now()+(e.type==='pointerup'?1350:380)}
for(const ev of ['pointerup','pointercancel','pointerleave'])scene.addEventListener(ev,out,passive);
window.addEventListener('blur',out);document.documentElement.addEventListener('pointerleave',out,passive);
let press;
actor.addEventListener('pointerdown',e=>{press=[e.clientX,e.clientY]},passive);
actor.addEventListener('click',e=>{
 if(!enabled)return;
 if(e.detail&&press&&Math.hypot(e.clientX-press[0],e.clientY-press[1])>14)return;
 const b=actor.getBoundingClientRect(),u=(e.clientX-b.left)/b.width-.5,v=(e.clientY-b.top)/b.height;
 if(e.detail&&v>.315&&v<.605&&abs(u)>.056&&abs(u)<.33){
  winkAt=nowT;wink=u<0?-1:1;blinkAt=nowT+2.7;dx=wink*.63;dy=-.07;
 }else{nod=nowT;blinkAt=nowT+.066}
});
actor.addEventListener('keydown',e=>{
 if(aim||!enabled||!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','Home'].includes(e.key))return;
 e.preventDefault();release=performance.now()+2300;
 dx=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;
 dy=e.key==='ArrowDown' ? .86 : e.key==='ArrowUp' ? -.86 : 0;
});
window.addEventListener('mjz-motion',e=>{enabled=e.detail;if(!render)return;cancel();dx=dy=x=y=gx=gy=0;release=0;down=false;resize();start()});
if('IntersectionObserver' in window)new IntersectionObserver(([v])=>{visible=v.isIntersecting;start()}).observe(scene);
document.addEventListener('visibilitychange',start);
new MutationObserver(()=>{overlay=!!document.querySelector('dialog[open]');start()}).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});
window.addEventListener('resize',resize,{passive:true});
window.addEventListener('scroll',()=>{scroll=scrollY},{passive:true});
if('ResizeObserver' in window)new ResizeObserver(resize).observe(actor);
document.addEventListener('mjz:compare',e=>{
 studioMode=!!e.detail;
 if(!original)return;
 sourcePixels=studioMode?graded:original;
 refreshStock?.();resize();
});
if(atlas.complete&&atlas.naturalWidth)create();else atlas.addEventListener('load',create,{once:true});
})();
