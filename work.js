const $=q=>document.querySelector(q), all=q=>[...document.querySelectorAll(q)];
const icon=k=>'<svg aria-hidden="true" class="icon"><use href="#'+k+'"/></svg>';
const repo='https://github.com/Esa-M-JZ/';
const fresh='target="_blank" rel="noopener"';
const domImg=i=>'img/p'+String(i).padStart(2,'0')+'.webp';
const channels={2:'https://v.douyin.com/9ybnyvJCFcI/',3:'https://v.douyin.com/MxZMH6SwmaY/'};

const exhibits={
 travel:{title:'Esa_M · 文旅短视频',qr:2,notes:fieldNotes,items:fieldNotes.map((w,i)=>[i+4,w.title,w.play+" 万",w.like,w.why,w.cmt,w.share])},
 again:{title:'Again · AI 头像',qr:3,items:[[16,"双子 · 军官","120 万","11.9 万","十组素材里只挑了这一组。制服和帽檐能让人一眼认出两个人是一对，发色和光线又各有区别。","2,593","3.9 万"],
[17,"银发","95.7 万","10.2 万","白发、白裙和浅色背景挨在一起。选图时，我先看发丝轮廓能不能从背景里分出来。","2,179","3 万"],
[18,"白纱","93.3 万","9.9 万","这组图收到了 4,201 条评论。文案只留了一句“时间会让所有事锐利”，让大家自己理解这对双子。","4,201","3.9 万"],
[19,"紫瞳","约 18 万","3,447","统一灰白色调，只让瞳孔留一点紫。","约 210","约 6,800"],
[20,"黑羽","约 14 万","2,582","用侧光把深色羽毛从黑色背景里勾出来。","约 160","约 5,200"],
[21,"双生","约 12 万","2,797","相似的服装和镜像构图把两个人连在一起，眼睛的颜色成了区分她们的线索。","约 180","约 5,600"]]},
 fog:{title:'雾港：禁止降落',tap:1249909,wide:true,items:[2,3,4,5,6,7].map(i=>['media/tap'+i+'.jpg'])},
 pot:{title:'奶了个锅',tap:1246768,items:[2,3,4,5,6].map(i=>['media/pot'+i+'.jpg'])}
};

const modal=$('#viewer'),zoom=$('#zoom'),deck=$('.deck'),slides=$('#slides'),subtitle=$('#caption'),auto=$('#auto');
const reduce={get matches(){return document.documentElement.classList.contains('still')}};
let active, total, target, phase, frame, autoTimer, clock=0, pointer, panels, dots, playing=false;
const wrapIndex=x=>(x%total+total)%total;
const two=n=>String(n).padStart(2,'0');
// Each poster orbits the front one. The hidden poster crosses behind the stage.
function render(){
 const W=deck.clientWidth, H=deck.clientHeight;
 const width=Math.min(W*(active.wide ? .79 : .57),H*(active.wide?1.78:.715));
 const step=active.wide?width*.79:Math.min(width*.97,W*.30);
 const depth=Math.min(W*.22,H*.57);
 panels.forEach((el,i)=>{
  const a=wrapIndex(i-phase+total/2)-total/2;
  const d=Math.abs(a),k=Math.min(1,d);
  const x=step*(k+.69*Math.max(0,d-1))*Math.sign(a);
  const z=-(k+.9*Math.max(0,d-1))*depth;
  el.style.width=width+'px';
  el.style.transform='translate3d('+x+'px,0,'+z+'px) rotateY('+(-Math.sign(a)*(k*28+Math.max(0,d-1)*7))+'deg) scale('+(1-k*.12)+')';
  el.style.zIndex=String(100-Math.round(d*20));
  el.style.filter='brightness('+(1-.31*k-.14*Math.max(0,d-1))+')';
  el.style.opacity=String(Math.max(0,Math.min(1,total/2-d,3-d)));
  el.style.pointerEvents=d<2.45?'auto':'none';
 });
}
function glide(time){
 const delta=clock?Math.min(48,time-clock):16;clock=time;
 phase+=(target-phase)*(1-Math.exp(-delta/93));
 if(reduce.matches||Math.abs(target-phase)<.001){phase=target;frame=0;clock=0}
 else frame=requestAnimationFrame(glide);
 render();
}
function schedule(){
 clearTimeout(autoTimer);
 if(playing&&modal.open&&!document.hidden&&!zoom.open)autoTimer=setTimeout(()=>go(target+1,true),7200);
}
function autoplay(value){
 playing=value;
 auto.innerHTML=icon(value?'pause':'play');
 auto.setAttribute('aria-label',value?'暂停轮播':'自动轮播');
 subtitle.setAttribute('aria-live',value?'off':'polite');schedule();
}
function storyHTML(w){
 const counts=[[w.play+' 万','播放'],[w.like,'点赞'],[w.cmt,'评论'],[w.share,'分享']];
 return '<div class="where">'+w.city+'</div><h3>'+w.title+'</h3><div class="original">“'+w.quote+'”</div>'+
 '<div class="measures">'+counts.map(([value,k])=>'<div><b>'+value+'</b><small>'+k+'</small></div>').join('')+'</div>'+
 '<h4>创作复盘</h4><p>'+w.why+'</p>'+
 (w.cmts.length?'<h4>评论区摘录</h4><ul class="replies">'+w.cmts.map(c=>'<li><span>'+c.g+(c.n==='—'?'':' · '+c.n+' 赞')+'</span><p>'+c.t+'</p></li>').join('')+'</ul>':'')+
 '<small class="provenance">数据来自抖音创作者中心。标有 ≈ 的数字按同账号公开比例推算，非后台原始值。</small>';
}
function go(next,keep=false){
 if(!keep)autoplay(false);
 target=next;
 const p=wrapIndex(next),[,name,views,likes,why,comments,shares]=active.items[p];
 $('#count').textContent=two(p+1)+' / '+two(total);
 panels.forEach((el,i)=>{el.tabIndex=i===p?0:-1;el.classList.toggle('front',i===p);el.setAttribute('aria-label',(i===p?'放大':'查看')+el.firstChild.alt)});
 dots.forEach((el,i)=>el.setAttribute('aria-pressed',i===p));
 subtitle.innerHTML=active.notes?storyHTML(active.notes[p]):active.qr?'<h3>'+name+'</h3><div class="measures">'+[[views,'播放'],[likes,'点赞'],[comments,'评论'],[shares,'分享']].map(([value,k])=>'<div><b>'+value+'</b><small>'+k+'</small></div>').join('')+'</div><p>'+why+'</p>':'';
 if(active.notes){subtitle.scrollTop=0;if(!keep)modal.scrollTop=0}
 if(!frame)frame=requestAnimationFrame(glide);
 schedule();
}
function pick(i){
 const d=wrapIndex(i-target);
 go(target+(d>total/2?d-total:d));
}
function enlarge(){
 autoplay(false);
 const photo=panels[wrapIndex(target)].firstChild;
 $('#zoom img').src=photo.src;$('#zoom img').alt=photo.alt;
 zoom.showModal();
}
function openWork(key){
 active=exhibits[key];total=active.items.length;target=phase=0;pointer=null;
 modal.classList.toggle('fieldbook',!!active.notes);
 if(active.notes){subtitle.tabIndex=0;subtitle.setAttribute('aria-label','作品数据、创作复盘与评论')}else{subtitle.removeAttribute('tabindex');subtitle.removeAttribute('aria-label')}
 modal.classList.toggle('game',!!active.tap);
 slides.classList.toggle('landscape',!!active.wide);
 $('#viewerTitle').textContent=active.title;
 slides.innerHTML=active.items.map(([src,name],i)=>'<button class="poster"><img alt="'+(name||active.title+' 游戏画面 '+(i+1))+'" draggable="false" src="'+(active.qr?domImg(src):src)+'"></button>').join('');
 $('#steps').innerHTML=active.items.map((x,i)=>'<button aria-label="转到第 '+(i+1)+' 张"></button>').join('');
 panels=all('.poster');dots=all('#steps button');
 panels.forEach((el,i)=>el.onclick=()=>i===wrapIndex(target)?enlarge():pick(i));
 dots.forEach((el,i)=>el.onclick=()=>pick(i));
 if(active.qr)$('#related').innerHTML='<a '+fresh+' href="'+channels[active.qr]+'"><img src="'+domImg(active.qr)+'" alt="抖音主页码">在抖音查看 @'+active.title.split(' ')[0]+' '+icon('ne')+'</a>';
 if(active.tap)$('#related').innerHTML=document.querySelector('#games [data-play="'+(key==='fog'?'fog':'pot')+'"]').parentElement.outerHTML;
 modal.showModal();modal.scrollTop=0;subtitle.scrollTop=0;
 autoplay(!reduce.matches&&!active.notes);go(0,true);render();
}
all('[data-open]').forEach(b=>b.onclick=()=>openWork(b.dataset.open));
$('#close').onclick=()=>modal.close();
$('#prev').onclick=()=>go(target-1);
$('#nextPic').onclick=()=>go(target+1);
auto.onclick=()=>autoplay(!playing);
zoom.onclick=()=>zoom.close();
modal.onclose=()=>{autoplay(false);cancelAnimationFrame(frame);frame=0;clock=0;pointer=null;slides.innerHTML=''};
modal.onkeydown=e=>{
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();go(target+(e.key==='ArrowLeft'?-1:1))}
};
document.addEventListener('visibilitychange',schedule);
window.addEventListener('resize',()=>{if(modal.open)render()});
let suppress=false;
slides.addEventListener('click',e=>{if(suppress&&e.detail){e.stopPropagation();suppress=false}},true);
slides.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0)return;
 suppress=false;pointer={x:e.clientX,y:e.clientY,start:phase,id:e.pointerId};
 autoplay(false);
};
slides.onpointermove=e=>{
 if(!pointer||e.pointerId!==pointer.id)return;
 const diff=e.clientX-pointer.x;
 if(!suppress){
  if(Math.abs(diff)<7||Math.abs(diff)<Math.abs(e.clientY-pointer.y))return;
  suppress=true;slides.setPointerCapture(e.pointerId);
  cancelAnimationFrame(frame);frame=clock=0;
 }
 phase=pointer.start-diff/Math.max(120,Math.min(320,deck.clientWidth*.42));render();
};
slides.onpointerup=slides.onpointercancel=slides.onlostpointercapture=e=>{
 if(!pointer||pointer.id!==e.pointerId)return;
 if(suppress){
  const delta=phase-pointer.start;
  go(Math.abs(delta)>.16&&Math.abs(delta)<.5?Math.round(pointer.start)+Math.sign(delta):Math.round(phase));
 }
 pointer=null;
};
let lastWheel=0;
slides.addEventListener('wheel',e=>{
 if(e.ctrlKey||modal.scrollHeight>modal.clientHeight+4&&Math.abs(e.deltaY)>Math.abs(e.deltaX))return;
 const d=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;
 if(Math.abs(d)<6)return;
 e.preventDefault();
 if(Date.now()-lastWheel>460){lastWheel=Date.now();go(target+Math.sign(d))}
},{passive:false});
const cases=[
 ['点空也加分','FAIL  EMPTY_TAP','没有命中任何对象，进度却增加了。'],
 ['重复点击又触发','FAIL  REPEAT_TAP','同一个目标已经点亮，又播放了一次特效。'],
 ['重开后还有旧特效','FAIL  RESET_RESIDUE','重新开始后，上一局还有两个表现任务没清除。'],
 ['正常重开','PASS  TRACE_CONTRACT','轨迹检查通过，操作手感仍需在真机上确认。']];
let demoTick;
function demo(k){
 clearInterval(demoTick);
 const t=$('#terminal');
 all('[data-tool]').forEach(b=>b.setAttribute('aria-pressed',k===b.dataset.tool));
 const pkg={router:'agent-skill-router',gate:'game-quality-gate',eta:'dsh-task-eta'}[k];
 const title='<div class="termhd"><i></i>'+pkg+'</div>';
 const links='<div class="linkrow"><a '+fresh+' href="'+repo+pkg+'">'+icon('gh')+'查看源码</a>'+(k==='gate'?'<a '+fresh+' href="'+repo+pkg+'/blob/main/SKILL.md">查看 Skill</a>':'<a '+fresh+' href="https://www.npmjs.com/package/'+pkg+'">npm 包</a>')+'</div>';
 const output='<div class="result" role="status"></div>';
 if(k==='router'){
  t.innerHTML=title+'<p>给 AI 装了很多 Skill，它却经常想不起来用。我做了个路由器，先在本地读任务，再建议合适的工具。</p><form id="route"><input aria-label="要匹配的任务" maxlength="140" required value="帮我做一个有动效的网站"><button class="run">匹配</button></form>'+output+'<small>使用开源示例规则，不检查本机安装情况。输入只在本页处理。</small>'+links;
  const match=()=>{
   const q=$('#route input').value.trim();
   const test=x=>x.match.some(p=>new RegExp(p,'i').test(q));
   const r=rules.find(test);
   const list=r?[...new Set([...r.skills,...(r.also||[]).filter(test).flatMap(a=>a.skills)])]:[];
   $('.result').textContent=r?'命中 '+r.id+'\n建议 '+list.join(' · '):'没有命中规则，跳过推荐。';
  };
  $('#route').onsubmit=e=>{e.preventDefault();match()};match();
 }else if(k==='gate'){
  t.innerHTML=title+'<p>游戏能跑起来，还得经得住乱点。我把常见故障整理成输入记录，交给验收脚本逐项核对。</p><select aria-label="选择验收用例">'+cases.map(c=>'<option>'+c[0]+'</option>').join('')+'</select>'+output+'<small>仓库测试用例的结果示例，可切换查看。</small>'+links;
  const sample=()=>{let c=cases[$('.terminal select').selectedIndex];$('.result').textContent=c[1]+'\n'+c[2]};
  $('.terminal select').onchange=sample;sample();
 }else{
  t.innerHTML=title+'<p>任务开始时，用历史任务的耗时中位数做估算。可以设置回看提醒，完成后会收到通知。</p><div class="barline"><div style="width:0"></div></div><div class="result" role="status">演示任务 · 预计 5 秒</div><button class="run">开始演示</button><small>加速演示。实际插件运行在 DeepSeek Harness 桌面端。</small>'+links;
  $('.terminal .run').onclick=e=>{
    let btn=e.currentTarget;btn.disabled=true;btn.textContent='进行中';
    const start=Date.now();$('.barline div').style.width='0%';$('.result').textContent='任务开始';
    demoTick=setInterval(()=>{let n=Math.min(5,(Date.now()-start)/1000);
     $('.barline div').style.width=(n*20)+'%';$('.result').textContent='预计还需 '+Math.ceil(5-n)+' 秒';
     if(n===5){clearInterval(demoTick);$('.result').textContent='任务已完成，可以回来查看结果了。';btn.textContent='再看一次';btn.disabled=false}
    },200);
  };
 }
}
all('[data-tool]').forEach(el=>el.onclick=()=>demo(el.dataset.tool));demo('router');
const menu=$('.hamburger'),nav=$('nav');
function openMenu(show){nav.classList.toggle('show',show);menu.setAttribute('aria-expanded',show)}
menu.onclick=()=>openMenu(!nav.classList.contains('show'));
document.addEventListener('click',e=>{if(!menu.contains(e.target))openMenu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('show')){openMenu(false);menu.focus()}});
function highlight(){
 $('header').classList.toggle('solid',scrollY>40);
 let id='home';for(const node of all('main section[id]'))if(node.getBoundingClientRect().top<=window.innerHeight*.32)id=node.id;
 if(scrollY+innerHeight>=document.documentElement.scrollHeight-3)id='about';
 if(scrollY<window.innerHeight*.45 && document.querySelector('.hero').dataset.stop)id=document.querySelector('.hero').dataset.stop;
 all('nav a').forEach(a=>{const on=a.hash==='#'+id;a.classList.toggle('current',on);if(on)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')});
}
addEventListener('scroll',highlight,{passive:true});highlight();
async function copyText(str,el,reset=''){
 try{await navigator.clipboard.writeText(str);el.textContent='已复制'}catch{el.textContent='请长按复制 '+str}
 setTimeout(()=>el.textContent=reset,3000)
}
$('#copy').onclick=()=>copyText('528602496@qq.com',$('#notice'));

addEventListener('resize',highlight);addEventListener('pageshow',highlight);
