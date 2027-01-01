/* Two independent focal planes. The animated character sits between them. */
(() => {
  'use strict';
  const hero = document.querySelector('.hero');
  const back = document.getElementById('aura')?.getContext('2d');
  const front = document.getElementById('motes')?.getContext('2d');
  if (!hero || !back || !front) return;

  const tau = 2 * Math.PI, sin = Math.sin, cos = Math.cos;
  const clamp = x => Math.max(0, Math.min(1, x));
  function ease(x) { x = clamp(x); return x * x * (3 - 2 * x); }
  function randomSequence() {
    let n = 90397;
    return () => (n = Math.imul(n, 16807) >>> 0) / 4294967296;
  }

  // Bake the glow and aperture falloff just once. No runtime blur passes.
  function sprite(cold, soft) {
    const c = document.createElement('canvas');
    c.width = c.height = 80;
    const g = c.getContext('2d'), grad = g.createRadialGradient(40,40,0,40,40,40);
    const tint = cold ? '129,197,255' : '255,179,87';
    if (soft) {
      grad.addColorStop(0, 'rgba('+tint+',.65)');
      grad.addColorStop(.45, 'rgba('+tint+',.55)');
      grad.addColorStop(.57, 'rgba('+tint+',.63)');
      grad.addColorStop(.76, 'rgba('+tint+',.16)');
    } else {
      grad.addColorStop(0, cold ? '#f3fcff' : '#fffde8');
      grad.addColorStop(.11, cold ? '#c4eaff' : '#fff1bc');
      grad.addColorStop(.2, 'rgba('+tint+',.78)');
      grad.addColorStop(.32, 'rgba('+tint+',.32)');
      grad.addColorStop(.57, 'rgba('+tint+',.10)');
    }
    grad.addColorStop(1, 'rgba('+tint+',0)');
    g.fillStyle = grad; g.fillRect(0,0,80,80);
    return c;
  }
  const lights = [sprite(false,false),sprite(true,false),sprite(false,true),sprite(true,true)];
  function spot(ctx,kind,x,y,r,alpha) {
    if (alpha < .009 || x < -r || x > width+r || y < -r || y > height+r) return;
    ctx.globalAlpha = Math.min(alpha,1);
    ctx.drawImage(lights[kind],x-r,y-r,r*2,r*2);
  }

  let width = 0, height = 0, ratio, scale, mobile, safeWidth, cloud;
  let enabled = !document.documentElement.classList.contains('still');
  let visible = true, running = 0, last = 0, time = 0;
  const touch = {x:0, y:0, strength:0, active:false, last:-5, px:0, py:0};
  const sparks = [];
  function resize() {
    const w = hero.clientWidth, h = hero.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(1850000 / (w*h)));
    if (w === width && h === height && ratio === dpr) return;
    width = w; height = h; ratio = dpr;
    mobile = w < 720;
    scale = Math.max(.88, Math.min(1.35, Math.sqrt(w*h/1000000)));
    safeWidth = Math.min(.4*w, .235*h);
    for (const ctx of [back,front]) {
      ctx.canvas.width = Math.round(w*dpr);
      ctx.canvas.height = Math.round(h*dpr);
      ctx.setTransform(dpr,0,0,dpr,0,0);
      ctx.globalCompositeOperation = 'lighter';
    }
    resetInput();
    const rand = randomSequence();
    const count = Math.min(240,Math.round((mobile?72:52)+w*h/7200));
    cloud = Array.from({length:count}, (_,i) => {
      const near = i % (mobile?3:5) === 0, soft = i % (mobile?8:9) === 0;
      const z = near ? 1.2+rand() : .25+rand()*.7;
      const path = !near && !soft && i % (mobile?5:3) === 0;
      let x = rand();
      if (mobile && i % 4) x = x<.5 ? .39*x : 1-.39*(1-x);
      return {
        near, soft, path, z, x, y:rand(), angle:rand()*tau,
        dr:.1+rand()*.39, rate:.65+rand()*1.5,
        kind:(rand()<.24 ? 1 : 0)+(soft ? 2 : 0),
        size:soft ? 4+rand()**2*22 : 3.1+rand()**2*7.3,
        alpha:soft ? .095+rand()*.25 : .46+rand()*.56
      };
    });
    paint(0);
  }

  // Keep the eye line and chest lettering free from high-contrast highlights.
  function visibility(x,y,near) {
    const v = y / height;
    const edge = Math.abs(x - width*.5);
    const center = ease((edge/safeWidth-.58)/.58);
    const stats = ease((v-.74)/.12);
    const outer = ease((edge-Math.min(width*.43,410))/(width*.12));
    const face = near ? .035 + .965*center : .28 + .72*center;
    return face*(1-.89*stats*(1-outer))*(.38+.62*ease((v-.03)/.11));
  }

  // A slow, shallow stream curving through both sides behind the subject.
  function stream(u) {
    return height*(.54-.42*(u-.5)+.095*sin(5.8*u+.32*sin(.16*time))
      +.021*sin(9*u+.35*time)) + touch.py*9;
  }
  function filaments() {
    const px = touch.px*scale*15;
    const glint = .5+.4*sin(.19*time-.88);
    const line = back.createLinearGradient(0,0,width,0);
    line.addColorStop(0,'rgba(255,180,97,.04)');
    line.addColorStop(.16,'rgba(255,205,130,.7)');
    line.addColorStop(.39,'rgba(255,203,120,0)');
    line.addColorStop(.61,'rgba(163,209,255,0)');
    line.addColorStop(.84,'rgba(174,218,255,.68)');
    line.addColorStop(1,'rgba(151,205,255,.05)');
    back.strokeStyle = line;
    for (let j=0;j<2;j++) {
      back.beginPath();
      for (let i=-4;i<=68;i++) {
        const u = i/64;
        back.lineTo(u*width+px,stream(u)+j*scale*(14*sin(10*u+.25*time)-4));
      }
      back.lineWidth = j ? .65 : 1;
      back.globalAlpha = j ? .18 : .35;
      back.stroke();
    }
    const intensity = Math.abs(glint-.5)*2;
    spot(back, glint>.5?1:0, glint*width+px, stream(glint), 10*scale, intensity*.76);
  }

  function paint(dt) {
    if (!cloud) return;
    const a = 1-Math.exp(-dt*5);
    touch.strength += ((touch.active?1:0)-touch.strength)*a;
    touch.px += ((touch.x/width-.5)*2*touch.strength-touch.px)*a;
    touch.py += ((touch.y/height-.5)*2*touch.strength-touch.py)*a;
    back.clearRect(0,0,width,height); front.clearRect(0,0,width,height);
    filaments();
    const range = scale*145;
    for (const p of cloud) {
      const k = p.angle+time*p.dr, f = p.z*scale;
      let x, y;
      if (p.path) {
        const u = (p.x+time*(.009+.013*p.z))%1.16-.08;
        x = u*width+touch.px*scale*15;
        y = stream(u)+scale*((p.y-.5)*86+8*cos(k));
      } else {
        x = p.x*width+f*(21*sin(k)+10*cos(.64*k)+20*touch.px);
        y = p.y*height+f*(14*cos(.85*k)+9*sin(.61*k)+16*touch.py);
      }
      const dx=x-touch.x, dy=y-touch.y;
      const swirl = Math.max(0,1-(dx*dx+dy*dy)/(range*range))**2*touch.strength;
      x += swirl*(dx*.32-dy*.46);
      y += swirl*(dy*.32+dx*.46);
      const flicker = .73+.23*cos(p.angle+time*p.rate)+.09*sin(2.7*k);
      const r = p.size*scale*(.74+.35*p.z)*(.86+.2*flicker+swirl*.5);
      const alpha = p.alpha*(flicker+swirl*.37)*visibility(x,y,p.near);
      spot(p.near?front:back,p.kind,x,y,r,alpha);
    }
    for (let i=sparks.length-1;i>=0;i--) {
      const s = sparks[i];
      s.age += dt;
      const age = s.age/s.life;
      if (age>=1) { sparks.splice(i,1); continue; }
      const travel = (1-Math.exp(-age*2.5))*s.life;
      const turn = s.angle+age*s.curve;
      const x = s.x+travel*(s.vx+cos(turn)*s.speed);
      const y = s.y+travel*(s.vy+sin(turn)*s.speed)-age*age*19;
      const light = (1-age)**1.35 * (.15+.85*visibility(x,y,true));
      spot(front,s.kind,x,y,s.r*(1-.45*age),light);
    }
  }

  function resetInput() {
    touch.active = false; touch.last = -5;
    touch.px = touch.py = touch.strength = 0; sparks.length = 0;
  }
  function pointer(e) {
    if (!enabled || !visible || e.isPrimary===false || e.button>0) return;
    const b = hero.getBoundingClientRect();
    const x = e.clientX-b.left, y = e.clientY-b.top;
    if (x<0 || y<0 || x>width || y>height) { touch.active=false; return; }
    const tap = e.type==='pointerdown';
    const dx=x-touch.x, dy=y-touch.y, travel = Math.hypot(dx,dy);
    const moving = touch.active && travel>1 && travel<Math.max(140,width*.25);
    const n = tap ? (mobile?12:19) : moving ? Math.min(5,Math.floor(travel/7+Math.random())) : 0;
    for (let i=0;i<n;i++) {
      if (sparks.length >= (mobile?48:86)) sparks.shift();
      const r = Math.random, t = tap ? 0 : r();
      sparks.push({
        kind:r()<.23?1:0, age:0, life:(tap ? .72 : .4)+r()*.65, r:(3+7*r())*scale,
        x:x-t*dx+(r()-.5)*22, y:y-t*dy+(r()-.5)*22,
        vx:tap?0:Math.min(35,Math.max(-35,dx*1.25)), vy:tap?-10:Math.min(35,Math.max(-35,dy*1.25)),
        angle:r()*tau, curve:(r()-.5)*2.65, speed:scale*(tap?20+82*r():7+26*r())
      });
    }
    touch.active=true; touch.x=x; touch.y=y; touch.last=time;
  }
  function tick(now) {
    running = requestAnimationFrame(tick);
    const period = time-touch.last<1.15 ? (mobile?1000/40:1000/60) : 1000/30;
    if (last && now-last < period-1) return;
    const dt = last ? Math.min(.065,(now-last)/1000) : 0;
    last=now; time+=dt; paint(dt);
  }
  function sync() {
    cancelAnimationFrame(running); last=0;
    if (visible && enabled && !document.hidden) running=requestAnimationFrame(tick);
    else { resetInput(); if (visible && !document.hidden) paint(0); }
  }
  function away() { touch.active=false; }
  const passive = {passive:true,capture:true};
  hero.addEventListener('pointermove',pointer,passive);
  hero.addEventListener('pointerdown',pointer,passive);
  hero.addEventListener('pointerleave',away,{passive:true});
  hero.addEventListener('pointerup',e=>{if (e.pointerType!=='mouse') away();},passive);
  hero.addEventListener('pointercancel',away,passive);
  window.addEventListener('blur',away);
  window.addEventListener('mjz-motion',e=>{enabled=!!e.detail;sync();});
  document.addEventListener('visibilitychange',sync);
  if ('IntersectionObserver' in window) new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting; sync();
  }).observe(hero);
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(hero);
  window.addEventListener('resize',resize,{passive:true});
  resize();sync();
})();
