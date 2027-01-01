// The meshes and seven studio light projections share the same camera (see design/).
// Vertices are stored in three signed delta streams followed by zigzag triangle indices.
(() => {
  const surface=document.querySelector('.model'), poster=surface.querySelector('img'), canvas=surface.querySelector('canvas');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const frames=[0,1,2,3,4,5,6].map(n=>'models/view'+n+'.webp');
  let draw, angle=0, target=0, raf=0, last=0, active=null, timer, stepped=15;
  const clamp=x=>Math.max(-.615,Math.min(.615,x));
  async function decodeMesh(){
    const r=await fetch('models/character.mjz');
    if(!r.ok) throw Error('Mesh unavailable');
    const raw=await r.arrayBuffer();
    const buffer=new Uint8Array(raw)[0]===31?
      await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():raw;
    const [n,ic]=new Uint32Array(buffer,0,2);
    if(n!==107669||ic!==634899) throw Error('Edition mismatch');
    const pos=new Int16Array(3*n),delta=new Int16Array(buffer,8,3*n);
    for(let k=0;k<3;k++){
      let x=0;
      for(let j=0;j<n;++j) pos[j*3+k]=x+=delta[k*n+j];
    }
    const stream=new Uint8Array(buffer,8+6*n),ids=new Uint32Array(ic);
    for(let i=0,t=0,id=0;i<ic;i++){
      let v=0,shift=0,c;
      do { c=stream[t++];v|=(c&127)<<shift;shift+=7; }while(c&128);
      ids[i]=id+=(v>>>1)^-(v&1);
    }
    return {pos,ids};
  }
  const project=`
    vec4 project(vec3 p,float yaw){
      float c=cos(yaw), s=sin(yaw);
      vec3 q=vec3(c*p.x+s*p.z,p.y-.135,-s*p.x+c*p.z);
      float y=q.y-.00066667*q.z;
      float z=q.z+.00066667*q.y;
      return vec4(vec2(q.x,y)*(2./4.97),-z*.32,1.-z/15.);
    }`;
  function setup(gl,mesh,images) {
    function program(vs,fs){
      const p=gl.createProgram();
      for(const [type,source] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
        const sh=gl.createShader(type); gl.shaderSource(sh,'#version 300 es\nprecision highp float;\n'+source);
        gl.compileShader(sh);
        if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
        gl.attachShader(p,sh);
      }
      gl.linkProgram(p);
      if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
      return p;
    }
    const vs=`layout(location=0) in vec3 pos; uniform float angle;out vec3 world;
       ${project}
       void main(){world=pos/9000.;gl_Position=project(world,angle);}`;
    const depth=program(vs,'void main(){}');
    const view=program(vs,`
      in vec3 world;out vec4 outputColor;
      uniform highp sampler2D texA,texB,depthA,depthB;
      uniform float a,b,weight;
      ${project}
      vec4 sampleView(float yaw,highp sampler2D t,highp sampler2D z){
        vec4 p=project(world,yaw);vec3 q=p.xyz/p.w*.5+.5;
        // Occluded fragments must use the adjacent projection near hair and the nose.
        float block=q.z-texture(z,q.xy).r;
        vec4 color=texture(t,q.xy);
        color.a*=1.-smoothstep(.0015,.007,block);
        return color;
      }
      void main(){
        vec4 l=sampleView(a,texA,depthA),r=sampleView(b,texB,depthB);
        float mixB=(r.a+.00015)*weight, mixA=(l.a+.00015)*(1.-weight);
        vec3 color=(mixA*l.rgb+mixB*r.rgb)/(mixA+mixB);
        outputColor=vec4(color,1.);
      }`);
    gl.enable(gl.DEPTH_TEST);
    function upload(mode,data){gl.bindBuffer(mode,gl.createBuffer());gl.bufferData(mode,data,gl.STATIC_DRAW)}
    upload(gl.ARRAY_BUFFER,mesh.pos);upload(gl.ELEMENT_ARRAY_BUFFER,mesh.ids);
    gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.SHORT,false,0,0);
    function texture(filter){
      const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
      for(const par of [gl.TEXTURE_MAG_FILTER,gl.TEXTURE_MIN_FILTER])gl.texParameteri(gl.TEXTURE_2D,par,filter);
      for(const par of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,par,gl.CLAMP_TO_EDGE);
      return t;
    }
    const geom=()=>gl.drawElements(gl.TRIANGLES,mesh.ids.length,gl.UNSIGNED_INT,0);
    const uniform=(p,k)=>gl.getUniformLocation(p,k);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
    const tex=images.map(im=>{
      const t=texture(gl.LINEAR);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);return t;
    });
    const zs=new Map(),size=864;
    const fb=gl.createFramebuffer();
    function zmap(i){
      if(zs.has(i))return zs.get(i);
      gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
      const t=texture(gl.NEAREST);gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,size,size,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,t,0);
      gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
      if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Depth not supported');
      gl.viewport(0,0,size,size);gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(depth);gl.uniform1f(uniform(depth,'angle'),(i-3)*.21);geom();
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);zs.set(i,t);return t;
    }
    const names=['texA','texB','depthA','depthB'];
    return (yaw)=>{
      const m=yaw/.21+3,i=Math.floor(m),j=i+1;
      const textures=[tex[i],tex[j],zmap(i),zmap(j)];
      const dim=Math.min(1152,Math.round(surface.clientWidth*Math.min(2,devicePixelRatio)));
      if(dim!==canvas.width){canvas.width=canvas.height=dim}
      gl.viewport(0,0,dim,dim);gl.clear(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT);gl.useProgram(view);
      textures.forEach((t,u)=>{
        gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(uniform(view,names[u]),u);
      });
      gl.uniform1f(uniform(view,'angle'),yaw);gl.uniform1f(uniform(view,'a'),(i-3)*.21);
      gl.uniform1f(uniform(view,'b'),(j-3)*.21);gl.uniform1f(uniform(view,'weight'),m-i);geom();
    };
  }
  // Devices without WebGL 2 can rotate a sequence rendered from the same geometry.
  const pictures=Array.from({length:31},(_,i)=>frames[Math.round(i/5)]);
  let enriched=false;
  async function turntable(){
    if(enriched||navigator.connection?.saveData)return;
    enriched=true;
    const preload=frames.filter((_,i)=>i!==3).map(async url=>{
      let im=new Image();im.src=url;await im.decode();
    });
    try{
      await Promise.all(preload);
      await Promise.all([0,1].map(async k=>{
        const r=await fetch('models/turn'+k+'.pack');
        if(!r.ok)throw Error('Turntable file unavailable');
        const data=await r.arrayBuffer(),v=new DataView(data);let offset=0;
        for(let i=k?16:1;i<(k?30:15);i++)if(i%5){
          const length=v.getUint32(offset,true);offset+=4;
          const blob=new Blob([data.slice(offset,offset+length)],{type:'image/webp'});offset+=length;
          const im=new Image();im.src=URL.createObjectURL(blob);await im.decode();pictures[i]=im.src;
        }
      }));
      surface.dataset.mode='turntable-31';
      if(!reduced.matches&&active===null&&scrollY<120&&!target&&!document.hidden)wave();
    }catch{ /* Keep the seven main camera views. */ }
  }
  function fallback(){
    draw=null;surface.classList.remove('live');surface.dataset.mode='turntable';turntable();
  }
  let loading=false;
  async function start(){
    if(loading)return;loading=true;
    try{
      if(!window.DecompressionStream) return fallback();
      const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power',preserveDrawingBuffer:true});
      if(!gl)return fallback();
      canvas.addEventListener('webglcontextlost',fallback);
      const [mesh,images]=await Promise.all([decodeMesh(),Promise.all(frames.map(async src=>{
        let im=new Image();im.src=src;await im.decode();return im
      }))]);
      draw=setup(gl,mesh,images);draw(0);
      surface.dataset.mode='webgl';
      if(!reduced.matches&&active===null&&scrollY<120&&!target)wave();
    }catch(e){console.warn('Using studio views',e);fallback()}
  }
  function paint(t){
    raf=0;const delta=Math.min(48,t-last||16);last=t;
    angle+= (target-angle)*(reduced.matches?1:1-Math.exp(-delta/(active?56:119)));
    if(Math.abs(target-angle)<.0015) angle=target;
    if(draw && angle!==0){
      try{draw(angle);surface.classList.add('live')}catch(e){fallback()}
    }else{
      surface.classList.remove('live');
      let i=Math.round(angle/.042)+15;
      if(i!==stepped){poster.src=pictures[i];stepped=i;}
    }
    if(angle===0)surface.setAttribute('aria-valuenow','0');
    if(angle!==target)raf=requestAnimationFrame(paint);
  }
  function turn(v){
    target=clamp(v);surface.setAttribute('aria-valuenow',Math.round(target*180/Math.PI));
    if(!raf)raf=requestAnimationFrame(paint);
  }
  function wave(){
    clearTimeout(timer);turn(.37);
    timer=setTimeout(()=>{turn(-.17);timer=setTimeout(()=>turn(0),430)},490);
  }
  surface.addEventListener('pointerdown',e=>{
    if(active||e.button!==0)return;
    start();clearTimeout(timer);active={id:e.pointerId,x:e.clientX,angle,moved:false};
    surface.setPointerCapture(e.pointerId);
  });
  surface.addEventListener('pointermove',e=>{
    if(!active||active.id!==e.pointerId)return;
    let dx=e.clientX-active.x;if(Math.abs(dx)>3)active.moved=true;
    turn(active.angle+dx*2.6/surface.offsetWidth);
  });
  function release(e){
    if(!active||active.id!==e.pointerId)return;
    const tap=!active.moved&&e.type==='pointerup';active=null;
    if(tap&&!reduced.matches)wave();else if(tap)turn(target>.2?-.4:.4);else timer=setTimeout(()=>turn(0),reduced.matches?1600:850);
  }
  ['pointerup','pointercancel','lostpointercapture'].forEach(k=>surface.addEventListener(k,release));
  surface.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight','Home','End','Enter',' '].includes(e.key))return;
    e.preventDefault();start();clearTimeout(timer);
    if(e.key==='ArrowLeft'||e.key==='ArrowRight')turn(target+(e.key==='ArrowLeft'?-.21:.21));
    else turn(e.key==='Home'?-.615:e.key==='End'?.615:0);
  });
  surface.addEventListener('blur',()=>{if(!active)turn(0)});
  if(!navigator.connection?.saveData&&!reduced.matches)window.addEventListener('load',()=>setTimeout(start,180),{once:true});
})();
