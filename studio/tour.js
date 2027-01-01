/* The side index, glass controls and close-up strip all share one scene state. */
(()=>{
 const hero=document.querySelector('.hero'),rig=document.querySelector('#rig'),panel=document.querySelector('.focusPane'),
       title=document.getElementById('topic'),more=panel.querySelector('.explore'),story=panel.querySelector('.spotlight');
 const pins=[...document.querySelectorAll('.pin')],triggers=[...document.querySelectorAll('[data-stop]')];
 const topics={
  works:['SOCIAL MEDIA','账号运营','54 条作品，2,109 万次播放。我独立运营文旅账号 Esa_M，也和搭档一起为 Again 创作 AI 头像。','看两个账号的作品',[['travel','Esa_M','img/p04.webp'],['again','Again','img/p16.webp']]],
  games:['INDIE GAMES','独立游戏','从火锅里的物理三消，到雾中机场的 5 对 5 战术对抗。两款独立游戏都能在 TapTap 试玩。','去看游戏与试玩入口',[['fog','雾港：禁止降落','media/tap0.jpg'],['pot','奶了个锅','media/pot0.jpg']]],
  cards:['DOUYIN','抖音兴趣卡','同样点一下，玉米粒挤出软糯的淀粉，葡萄外面的冰壳却会裂开。这两种手感都可以试试。','看看交互设计',[['.corn .fruit','菠菠玉米','assets/corn.webp'],['.grapes .fruit','冰壳葡萄','assets/grapes.webp']]],
  skills:['OPEN SOURCE','Skill 与工具','给任务挑选合适的 Skill，检查游戏误触，估算开发耗时。我把常用的三个步骤写成了开源工具。','试用三个工具',[]],
  about:['MIN JIANZHE','关于我','我是敏建哲，学播音与主持艺术，辅修 AI 产品设计与研发。我喜欢拍下城市里的瞬间，也喜欢观察玩家第一局会点哪里。','读我的故事',[]]
 };
 function remember(mode,hash){try{history[mode](null,'',hash)}catch{}}
 let current='',last=null;
 const reduced=()=>document.documentElement.classList.contains('still');
 function camera(){
  if(!current){rig.style.transform='';return}
  const W=hero.clientWidth,H=hero.clientHeight,E=rig.offsetWidth;
  const mobile=W/H<=1.08||W<700&&H>535;
  // Each category has a distinct eye line and camera distance.
  const [deskX,deskY,distance,handX,handY,portrait]={
   works:[.35,.48,1.32,.44,.31,1.30],
   games:[.366,.49,1.53,.56,.32,1.41],
   cards:[.37,.34,1.18,.46,.242,1.10],
   skills:[.339,.345,1.28,.535,.267,1.24],
   about:[.365,.42,1.06,.50,.305,1.06]
  }[current];
  const zoom=mobile?Math.min(portrait,H*.875/E):Math.min(distance,W*.771/E);
  const x=mobile?handX:deskX,y=mobile?handY:deskY;
  const dx=W*x-(rig.offsetLeft+.5*E);
  const dy=H*y-(rig.offsetTop+.5*E)+.083*E*zoom;
  rig.style.transform='translate3d('+dx+'px,'+dy+'px,0) scale('+zoom+')';
 }
 function paint(key,immediate=false){
  current=key;
  hero.dataset.stop=key;
  hero.classList.toggle('closeup',!!key);
  triggers.forEach(t=>{
   const active=key===t.dataset.stop;
   t.classList.toggle('selected',active);
   if(t.tagName==='BUTTON')t.setAttribute('aria-pressed',active);
  });
  pins.forEach(p=>p.tabIndex=key?-1:0);
  hero.querySelectorAll('.figures,.scroll,.identity').forEach(t=>{t.inert=!!key});
  panel.hidden=!key;
  highlight();
  if(key){
   const [type,name,body,action,links]=topics[key];
   panel.querySelector('small').textContent=type;title.textContent=name;
   panel.querySelector('p').textContent=body;
   more.href='#'+key;more.textContent=action;
   const previews=panel.querySelector('.samples');
   previews.replaceChildren();
   for(const [target,text,image] of links){
    const trial=target.startsWith('.');
    const item=document.createElement(trial?'a':'button');
    if(trial){item.dataset.play=document.querySelector(target).dataset.play;item.href=document.querySelector(target).href;item.target='_blank';item.rel='noopener';item.setAttribute('aria-label','试玩'+text)}
    else if(key==='games')item.onclick=()=>launchGame(target);else item.onclick=()=>openWork(target);
    const thumb=new Image();thumb.alt='';thumb.src=image;
    item.append(thumb,document.createTextNode(text));previews.append(item)
   }
   if(!immediate&&!reduced()&&story.animate){
    story.getAnimations().forEach(a=>a.cancel());
    story.animate([{opacity:0,transform:'translateY(20px)'},{opacity:1,transform:'none'}],{duration:480,delay:140,fill:'backwards',easing:'cubic-bezier(.16,.7,.14,1)'});
   }
  }
  camera();
  document.dispatchEvent(new CustomEvent('mjz:pose',{detail:key}));
 }
 function focus(key,origin){
  if(!current)last=origin;
  if(scrollY>0)window.scrollTo({top:0,behavior:'instant'});
  const pin=pins.find(p=>p.dataset.stop===key);
  const rect=(pin.offsetWidth?pin:origin).getBoundingClientRect();
  document.dispatchEvent(new CustomEvent('mjz:focus',{detail:{x:rect.width?rect.left+rect.width/2:hero.clientWidth*.48,y:rect.width?rect.top+rect.height/2:hero.clientHeight*.4}}));
  paint(key);
  if(location.hash!=='#pin-'+key)remember('pushState','#pin-'+key);
  if(origin.closest('nav')||origin.classList.contains('pin'))title.focus({preventScroll:true});
 }
 function back(restore=true){
  paint('');
  if(restore){remember('pushState','#home');(last?.offsetWidth?last:document.querySelector('#actor')).focus({preventScroll:true})}
 }
 function route(){
  const key=location.hash.slice(5);
  if(location.hash.startsWith('#pin-')&&Object.hasOwn(topics,key)){
   if(current!==key){window.scrollTo({top:0,behavior:'instant'});paint(key,true)}
  }else if(current)back(false);
 }
 triggers.forEach(t=>{
  t.addEventListener('click',e=>{
   if(e.ctrlKey||e.shiftKey||e.metaKey||e.altKey)return;
   e.preventDefault();focus(t.dataset.stop,t)
  });
  const hint=on=>triggers.forEach(other=>{if(other.dataset.stop===t.dataset.stop)other.classList.toggle('lit',on)});
  t.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')hint(true)});
  t.addEventListener('pointerleave',()=>hint(false));
  t.addEventListener('focus',()=>hint(true));t.addEventListener('blur',()=>hint(false));
 });
 panel.querySelector('.return').onclick=()=>back();
 document.querySelectorAll('a[href="#home"]').forEach(a=>a.addEventListener('click',()=>{if(current)back(false)}));
 more.addEventListener('click',e=>{
  if(e.metaKey||e.ctrlKey)return;
  const target=document.getElementById(current);
  e.preventDefault();remember('pushState','#'+current);
  target.setAttribute('tabindex','-1');target.focus({preventScroll:true});
  target.scrollIntoView({behavior:reduced()?'instant':'smooth'});
 });
 window.addEventListener('scroll',()=>{
  if(current&&scrollY>hero.clientHeight*.85){
   if(location.hash.startsWith('#pin-'))remember('replaceState','#home');
   back(false);
  }
 },{passive:true});
 document.addEventListener('keydown',e=>{
  if(!current||document.querySelector('dialog[open]')||document.querySelector('nav.show')||e.target.closest('.hamburger')||scrollY>hero.clientHeight*.5)return;
  if(e.key==='Escape')back();
  if(['ArrowLeft','ArrowRight'].includes(e.key)&&!e.defaultPrevented){
   const keys=Object.keys(topics);
   const key=keys[(keys.indexOf(current)+(e.key==='ArrowRight'?1:4))%5];
   e.preventDefault();focus(key,e.target);
  }
 });
 window.addEventListener('hashchange',route);
 window.addEventListener('popstate',route);
 window.addEventListener('resize',camera,{passive:true});
 if(window.ResizeObserver)new ResizeObserver(camera).observe(rig);
 route();
})();
