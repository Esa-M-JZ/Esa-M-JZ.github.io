/* Magnet motion is adapted for the static build from React Bits by David Haz.
   See react-bits-LICENSE.md. No framework or external requests at runtime. */
(()=>{
 'use strict';
 const doc=document.documentElement,button=document.querySelector('#motion'),hero=document.querySelector('.hero');
 const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
 const $all=q=>Array.from(document.querySelectorAll(q));
 const allowed=()=>!doc.classList.contains('still');
 let context=null;
 function label(){
  const active=allowed();
  button.title=active?'暂停动效':'开启动效';button.setAttribute('aria-label',button.title);
  button.firstElementChild.firstElementChild.setAttribute('href',active?'#pause':'#play');
 }
 function animate(entrance=false){
  if(context)context.revert();
  if(!allowed()||!window.gsap||!window.ScrollTrigger)return;
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ignoreMobileResize:true});
  context=gsap.context(()=>{
   const ease='power3.out';
   if(entrance&&scrollY<10&&(!location.hash||location.hash==='#home')){
    const tl=gsap.timeline({defaults:{ease,duration:.88}});
    tl.from('.sky',{autoAlpha:.44,scale:1.05,duration:1.35,clearProps:'transform,opacity,visibility'},0)
      .from('#actor',{opacity:.55,scale:.97,y:10,clearProps:'transform,opacity'},0)
      .from('.identity h1 span',{opacity:.01,y:21,rotateX:-30,stagger:.095,clearProps:'transform,opacity'},.06)
      .from('.role',{autoAlpha:0,y:12,clearProps:'all'},.26)
      .from('.figures > *',{opacity:0,y:15,stagger:.08,clearProps:'transform,opacity'},.36)
      .from('.satellites .orb',{scale:.45,opacity:0,duration:.96,ease:'back.out(1.45)',stagger:.08,clearProps:'transform,opacity'},.18);
   }
   const scroll=gsap.timeline({scrollTrigger:{trigger:hero,start:'top top',end:'bottom top',scrub:.42},defaults:{ease:'none'}});
   scroll.to('.sky',{yPercent:21,scale:1.13},0)
    .to('.avatarScene',{yPercent:10,scale:1.085},0)
    .to('.satellites',{yPercent:-13,opacity:0,scale:1.16},0)
    .to('.identity',{yPercent:-22,opacity:.15},0)
    .to('.figures',{yPercent:-33,opacity:.26},0);
   const reveal=(target,opts={})=>{
    gsap.from(target,{scrollTrigger:{trigger:target,start:'top 94%',once:true},
     y:28,opacity:0,duration:.93,ease,clearProps:'transform,opacity,visibility',...opts});
   };
   $all('.sectiontitle, .case, #games article, #about .bio > *, .foot').forEach(el=>reveal(el));
   $all('.fan').forEach((fan,i)=>{
    reveal(fan,{y:12,xPercent:i?5:-5,rotation:i?4:-4,scale:.92});
    gsap.to(fan,{yPercent:-4,ease:'none',scrollTrigger:{trigger:fan,start:'top 80%',end:'bottom 18%',scrub:.65}});
   });
   reveal('#cards .duo',{y:32});reveal('#skills .lab',{y:16});
   $all('.sectiontitle h2, .bio h2').forEach(h=>{
    gsap.from(h,{clipPath:'inset(0 100% 0 0)',duration:1.12,ease,clearProps:'clipPath',scrollTrigger:{trigger:h,start:'top 96%',once:true}});
   });
   $all('.results b').forEach(b=>{
    const original=b.textContent,m=original.match(/^([\d,.]+)(.*)$/); if(!m)return;
    const n=Number(m[1].replaceAll(',','')),places=(m[1].split('.')[1]||'').length;
    const count={n:0};
    gsap.to(count,{n,duration:1.17,ease:'power2.out',scrollTrigger:{trigger:b,start:'top 92%',once:true},onUpdate(){
     b.textContent=count.n.toLocaleString('en-US',{minimumFractionDigits:places,maximumFractionDigits:places})+m[2];
    },onComplete:()=>b.textContent=original});
    return;
   });
   $all('.gameart').forEach(el=>{
    gsap.fromTo(el,{rotateX:6,scale:.966,transformPerspective:900},{rotateX:0,scale:1,ease:'none',scrollTrigger:{trigger:el,start:'top bottom',end:'center 60%',scrub:.5}});
   });
  });
 }
 const totals=$all('.results b').map(el=>[el,el.textContent]);
 function toggle(on,remember=false){
  doc.classList.toggle('still',!on);
  if(remember)try{localStorage.setItem('mjz.motion',on?'on':'off')}catch{}
  label();animate(false);
  if(!on){totals.forEach(([el,s])=>el.textContent=s);reset()}
  dispatchEvent(new CustomEvent('mjz-motion',{detail:on}));
 }
 button.addEventListener('click',()=>toggle(!allowed(),true));
 reduceMotion.addEventListener?.('change',e=>toggle(!e.matches));
 const lenses=$all('.lens'), Magnets=lenses.map(el=>({el,x:0,y:0,vx:0,vy:0,tx:0,ty:0}));
 const clamp=x=>Math.max(0,Math.min(1,x));
 let loop=0,previous=0;
 function move(t){
   const dt=Math.min(.034,(t-(previous||t-16.7))/1000);
   previous=t;
   let awake=false;
   for(const item of Magnets){
    const m=item;
    m.vx+=(185*(m.tx-m.x)-19*m.vx)*dt;
    m.vy+=(185*(m.ty-m.y)-19*m.vy)*dt;
    m.x+=m.vx*dt;m.y+=m.vy*dt;
    if(Math.abs(m.x-m.tx)+Math.abs(m.y-m.ty)+Math.abs(m.vx)+Math.abs(m.vy)<.045){
     m.x=m.tx;m.y=m.ty;m.vx=m.vy=0;
    }else awake=true;
    m.el.style.translate=(m.x||m.y)?m.x.toFixed(3)+'px '+m.y.toFixed(3)+'px':'';
   }
   loop=awake?requestAnimationFrame(move):0;
 }
 function wake(){if(!loop){previous=0;loop=requestAnimationFrame(move)}}
 function reset(){
  for(const m of Magnets){
    m.tx=m.ty=0;m.el.style.removeProperty('--u');m.el.style.removeProperty('--v');
    if(!allowed()){m.x=m.y=m.vx=m.vy=0;m.el.style.translate=''}
  }
  if(allowed())wake();
 }
 function point(e){
   if(!allowed()||document.querySelector('dialog[open]'))return;
   const positions=Magnets.map(m=>m.el.getBoundingClientRect());
   Magnets.forEach((m,i)=>{
    const r=positions[i];
    const x=e.clientX-r.left-r.width/2+m.x,y=e.clientY-r.top-r.height/2+m.y;
    const d=Math.hypot(Math.max(0,Math.abs(x)-r.width/2),Math.max(0,Math.abs(y)-r.height/2));
    const orb=m.el.classList.contains('orb');
    const k=clamp(1-d/(orb?125:52));
    const strength=k*k*(3-2*k)*(orb ? .16 : .085);
    m.tx=x*strength;m.ty=y*strength;
    if(k){
      m.el.style.setProperty('--u',clamp(.5+x/r.width)*100+'%');
      m.el.style.setProperty('--v',clamp(.5+y/r.height)*100+'%');
    }else{
      m.el.style.removeProperty('--u');m.el.style.removeProperty('--v');
    }
   });wake();
 }
 window.addEventListener('pointermove',point,{passive:true});
 window.addEventListener('pointerdown',point,{passive:true});
 window.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')reset()},{passive:true});
 window.addEventListener('pointercancel',reset,{passive:true});
 doc.addEventListener('pointerleave',reset,{passive:true});
 window.addEventListener('blur',reset);
 label();animate(true);
 document.fonts?.ready.then(()=>window.ScrollTrigger?.refresh());
})();
