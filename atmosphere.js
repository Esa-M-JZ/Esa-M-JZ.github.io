/* Suspended light: two depth planes and a short-lived current from gestures. */
(() => {
  'use strict';
  const hero = document.querySelector('.hero');
  const rear = document.getElementById('aura')?.getContext('2d');
  const fore = document.getElementById('motes')?.getContext('2d');
  if (!hero || !rear || !fore) return;

  const tau = Math.PI*2, sin = Math.sin, cos = Math.cos;
  const clamp = n => Math.max(0,Math.min(1,n));
  const smooth = n => { n=clamp(n); return n*n*(3-2*n); };
  const ratio = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  function preference() {
    if (document.documentElement.classList.contains('still')) return false;
    try { if (localStorage.getItem('mjz.motion')==='on') return true; } catch {}
    return !ratio?.matches;
  }
  let playing=preference(), inView=true, awake=true, frame=0, last=0, time=0;
  let w=0,h=0,dpr=0,portrait=false,unit,fx,fy,rx,ry,area,grains=[];
  const dust=[], pulses=[];
  const finger={x:0,y:0,dx:0,dy:0,px:0,py:0,last:-4,amount:0,active:false};

  // Each kernel has a small bright core and a translucent falloff. Painting
  // cached sprites avoids applying a blur filter to either large canvas.
  function kernel(tint,focus) {
    const tile=document.createElement('canvas');
    tile.width=tile.height=64;
    const g=tile.getContext('2d');
    const a=g.createRadialGradient(32,32,0,32,32,32);
    a.addColorStop(0,'#ffffff');
    a.addColorStop(focus ? .14 : .25,'rgba('+tint+','+(focus ? .99 : .75)+')');
    a.addColorStop(focus ? .24 : .46,'rgba('+tint+','+(focus ? .47 : .32)+')');
    a.addColorStop(.67,'rgba('+tint+',.065)');
    a.addColorStop(1,'rgba('+tint+',0)');
    g.fillStyle=a;g.fillRect(0,0,64,64);
    return tile;
  }
  const sprites=[kernel('223,240,255',true),kernel('141,223,255',true),
                 kernel('179,216,255',false),kernel('221,237,255',false)];
  function clearInput() {
    finger.active=false;
    finger.last=-4;finger.amount=finger.px=finger.py=finger.dx=finger.dy=0;
    dust.length=pulses.length=0;
  }
  function setup(){
    const W=hero.clientWidth,H=hero.clientHeight;
    if (!W||!H) return;
    const density=Math.min(2,window.devicePixelRatio||1,Math.sqrt(1900000/(W*H)));
    if (W===w&&H===h&&density===dpr) return;
    w=W;h=H;dpr=density;
    portrait=w/h<=1.08 || (w<700&&h>535);
    unit=Math.max(.77,Math.min(1.46,Math.sqrt(w*h/1050000)));
    fx=(portrait ? .5 : .743)*w;fy=(portrait ? .4 : .49)*h;
    rx=portrait?Math.min(.36*w,.193*h):Math.min(.245*w,.30*h);
    ry=(portrait ? .206 : .35)*h;
    area=unit*(portrait?156:198);
    for(const ctx of [rear,fore]){
      ctx.canvas.width=Math.round(w*dpr);
      ctx.canvas.height=Math.round(h*dpr);
      ctx.setTransform(dpr,0,0,dpr,0,0);
      ctx.globalCompositeOperation='lighter';
    }
    clearInput();
    let seed=1399821;
    const rand=()=> (seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
    const count=Math.min(490,Math.round(89+w*h/3250));
    grains=Array.from({length:count},(_,i)=>{
      const depth=rand()**1.4;
      const near=depth>.72, soft=rand()<(near ? .32 : .075);
      let x=rand(), y=rand();
      if (portrait&&i%3===0) x=x<.5?x*.38:1-.38*(1-x);
      return {
        depth,x,y,near,soft,
        kind:(soft?2:0)+(rand()<.42?1:0),
        r:(soft?3.5+rand()**2*9:2.3+depth*2.45+rand()**3*4.4),
        alpha:soft ? .13+rand()*.28:.37+rand()*.54,
        phase:tau*rand(),phase2:tau*rand(),speed:.12+.2*rand()+depth*.2,
        flutter:.51+rand()*1.4, side:rand()-.5, shimmer:!soft&&rand()<.25
      };
    });
    render(0);
  }
  // This applies equally to transient flecks and the permanent field. Soft
  // feathered margins let the type remain readable through changes in scale.
  function opacity(x,y,r){
    const u=x/w,v=y/h;
    const a=(x-fx)/(rx+r), b=(y-fy)/(ry+r);
    const face=smooth((a*a+b*b-1)*2.9);
    if (!face) return 0;
    const text=portrait?
      smooth((v-.51)/.075)*smooth((.5-Math.abs(u-.5))/.135)*smooth((.98-v)/.09):
      smooth((u-.085)/.085)*smooth((.57-u)/.07)*smooth((v-.265)/.085)*smooth((.85-v)/.08);
    return face*(1-.79*text)*(.58+.42*smooth((v-.035)/.09));
  }
  function draw(ctx,kind,x,y,r,alpha){
    if (x < -r || x > w+r || y < -r || y > h+r) return;
    alpha*=opacity(x,y,r);
    if (alpha<.018) return;
    ctx.globalAlpha=Math.min(alpha,1);
    ctx.drawImage(sprites[kind],x-r,y-r,2*r,2*r);
  }
  function render(dt){
    if (!w) return;
    const a=1-Math.exp(-dt*4.9);
    finger.amount+=((finger.active?1:0)-finger.amount)*a;
    finger.px+=((finger.x/w-.5)*2*finger.amount-finger.px)*a;
    finger.py+=((finger.y/h-.5)*2*finger.amount-finger.py)*a;
    finger.dx*=1-a; finger.dy*=1-a;
    rear.clearRect(0,0,w,h); fore.clearRect(0,0,w,h);
    while(pulses.length&&time-pulses[0].t>1.45) pulses.shift();
    const foreground = hero.classList?.contains("closeup") ? rear : fore;
    const wind=sin(.21*time)+.6*cos(.11*time);
    for(const p of grains){
      // The same smooth field is sampled at different depths. Tiny motion in
      // the far layer contrasts with drifting, softer foreground dust.
      const z=p.depth, k=p.phase+time*p.speed, s=unit*(.36+1.32*z);
      let x=p.x*w+s*(18*sin(k)+9*sin(5*p.y+.32*time)+11*wind*p.side+21*finger.px);
      let y=p.y*h+s*(16*cos(.76*k+p.phase2)+11*sin(p.x*7-.18*time)+14*finger.py);
      const dx=x-finger.x,dy=y-finger.y;
      const pull=clamp(1-(dx*dx+dy*dy)/(area*area))**2*finger.amount;
      x+=pull*(dx*.39+finger.dx*1.65);
      y+=pull*(dy*.39+finger.dy*1.65);
      let light=pull*.55;
      for (const q of pulses){
        const u=(time-q.t)/1.45;
        const displace=(1-Math.exp(-u*10))*(1-u)**2;
        const dx=x-q.x,dy=y-q.y,dist=(dx*dx+dy*dy)/(area*area);
        const force=clamp(1-dist*.53)**3*displace*q.energy;
        x+=force*(dx*1.13+24*p.side);
        y+=force*(dy*1.03-17*z);
        light+=force*2.45;
      }
      const sparkle=p.shimmer ? smooth((cos(p.phase2+time*p.flutter*.79)-.84)/.16) : 0;
      const glow=.72+.21*sin(time*p.flutter+p.phase2)+.11*cos(k*2.4)+.51*sparkle+light;
      const r=p.r*unit*(.95+.20*glow+.22*sparkle);
      draw(p.near?foreground:rear,p.kind,x,y,r,p.alpha*glow);
    }

    for(let i=dust.length-1;i>=0;i--){
      const p=dust[i],u=(time-p.t)/p.life;
      if (u>=1){dust.splice(i,1);continue}
      const f=(1-Math.exp(-u*3.3))*p.life;
      const x=p.x+f*p.vx+p.shear*u*u;
      const y=p.y+f*p.vy-19*u*u;
      draw(foreground,p.kind,x,y,p.r*(1-.52*u),(.62+.38*smooth(u*7))*(1-u)**1.36);
    }
  }
  function emit(x,y,kind,dx=0,dy=0){
    const swipe=kind===0, focus=kind===2;
    finger.last=time;
    if(!swipe){
      if(pulses.length===4)pulses.shift();
      pulses.push({x,y,t:time,energy:focus?1.35:1});
    }
    const random=Math.random;
    const n=swipe ? Math.min(4,Math.floor(Math.hypot(dx,dy)*.17+random())) : focus?26:18;
    // A tap on the face displaces the light just beyond the silhouette.
    // No generated path or highlight ever crosses the eyes.
    const onFace=((x-fx)/rx)**2+((y-fy)/ry)**2 < 1;
    for(let i=0;i<n;i++){
      const t=swipe?random():0, side=random()<.5?1:-1;
      let a=x-dx*t,b=y-dy*t;
      if(onFace){
        a=fx+side*(rx*(1.16+random()*.21));
        b=fy+ry*(random()-.52)*1.22;
      }
      const angle=random()*tau, mag=unit*(swipe?24:focus?130:94)*Math.sqrt(random());
      const jitter=unit*(swipe?24:focus?72:40);
      if(dust.length>=(portrait?44:76))dust.shift();
      dust.push({
        x:a+jitter*(random()-.5),y:b+jitter*(random()-.5),t:time,
        kind:random()<.4?1:0,r:(2.9+random()**2*5.7)*unit, life:(swipe ? .42 : .72)+random()*.67,
        vx:cos(angle)*mag+(swipe?Math.max(-30,Math.min(30,dx)):0),
        vy:sin(angle)*mag-8+(swipe?Math.max(-30,Math.min(30,dy)):0),
        shear:unit*(random()-.5)*40
      });
    }
  }
  function pointer(e){
    if(!playing||!inView||!w||e.isPrimary===false||e.button>0)return;
    const bounds=hero.getBoundingClientRect();
    const x=e.clientX-bounds.left, y=e.clientY-bounds.top;
    if(x<0||y<0||x>w||y>h){finger.active=false;return}
    const dx=x-finger.x,dy=y-finger.y;
    if(e.type==='pointerdown') emit(x,y,1);
    else if(finger.active&&dx*dx+dy*dy<65000){
      finger.dx=Math.max(-23,Math.min(23,dx));
      finger.dy=Math.max(-23,Math.min(23,dy));
      emit(x,y,0,dx,dy);
    }
    finger.active=true;finger.x=x;finger.y=y;
  }
  function tick(now){
    frame=requestAnimationFrame(tick);
    const step=time-finger.last<1.25?1000/60:1000/30;
    if(last&&now-last<step-1)return;
    const dt=last?Math.min(.067,(now-last)/1000):0;
    last=now;time+=dt;render(dt);
  }
  function sync(){
    cancelAnimationFrame(frame);frame=last=0;
    if(awake&&inView&&playing&&!document.hidden)frame=requestAnimationFrame(tick);
    else {clearInput();if(awake&&inView&&!document.hidden)render(0)}
  }
  const away=()=>{finger.active=false};
  const passive={passive:true,capture:true};
  hero.addEventListener('pointerdown',pointer,passive);
  hero.addEventListener('pointermove',pointer,passive);
  hero.addEventListener('pointercancel',away,passive);
  hero.addEventListener('pointerleave',away,{passive:true});
  hero.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')away()},passive);
  window.addEventListener('blur',away);
  window.addEventListener('mjz-motion',e=>{playing=!!e.detail;sync()});
  document.addEventListener('mjz:focus',e=>{
    if(!playing||!inView||!e.detail||!w||document.hidden)return;
    const b=hero.getBoundingClientRect(),x=e.detail.x-b.left,y=e.detail.y-b.top;
    if(x>=0&&y>=0&&x<=w&&y<=h)emit(x,y,2);
  });
  ratio?.addEventListener?.('change',()=>{playing=preference();sync()});
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('pagehide',()=>{awake=false;sync()});
  window.addEventListener('pageshow',()=>{awake=true;setup();sync()});
  if('IntersectionObserver' in window)new IntersectionObserver(([e])=>{inView=e.isIntersecting;sync()}).observe(hero);
  if('ResizeObserver' in window)new ResizeObserver(setup).observe(hero);
  window.addEventListener('resize',setup,{passive:true});
  setup();sync();
})();
