const $=q=>document.querySelector(q), all=q=>[...document.querySelectorAll(q)];
const icon=k=>'<svg aria-hidden="true" class="icon"><use href="#'+k+'"/></svg>';
const repo='https://github.com/Esa-M-JZ/', pages='https://esa-m-jz.github.io/';
const fresh='target="_blank" rel="noopener"';
const categories={games:'网页游戏',cards:'抖音兴趣卡',media:'内容创作'};
const domImg=i=>'img/p'+String(i).padStart(2,'0')+'.webp';
const channels={2:'https://v.douyin.com/9ybnyvJCFcI/',3:'https://v.douyin.com/MxZMH6SwmaY/'};
const works=[
 {id:'corn',name:'玉米啵啵',cat:'cards',short:'戳一颗糯玉米，看它爆浆。',slug:'waxy-corn-squish/?v=yumibobo-final',device:'手机优先',text:['做这张兴趣卡时，我给自己定了个限制。玩家只需要点一下，就该知道玉米是糯的。','点在中间，玉米粒会向外爆浆。试着再点一下边缘，看看挤出来的淀粉往哪边跑。为了让这两个动作看起来不一样，我把受力位置、喷溅方向和粒形拆开来调。']},
 {id:'grapes',name:'冰壳葡萄',cat:'cards',short:'沿着裂纹，敲开一层层冰壳。',slug:'ice-shell-grapes/',device:'手机优先',text:['第一版点一下，整颗葡萄就炸开了。玩起来更像戳气球。','我把冰壳和果肉分开处理。先点出裂纹，再敲落碎冰，最后才挤出果汁。你可以试着只敲一边，看看冰壳还剩多少。']},
 {id:'pot',name:'奶了个锅',cat:'games',short:'火锅里的物理堆叠与三消。',slug:'nailegeguo/',device:'手机与电脑',text:['左右拖动食材，松手让它掉进锅里。三个同类食材碰到一起就会消掉。如果堆顶越过红线 8 秒，或累计掉出去 20 个，游戏就结束了。','我用 Matter.js 做碰撞和重力。最花时间的地方是锅沿，既要让食材滚回去，又得给玩家留出把锅堆翻的可能。']},
 {id:'timer',name:'CS 网页版',cat:'games',short:'5 对 5 爆破模式，电脑键鼠试玩。',slug:'cs-web/',device:'仅电脑键鼠',text:['我在公开的 WebGL 示例上做了二次开发，把移动、购买装备、机器人寻路和爆破回合接到了一起。','用 WASD 移动，鼠标控制视角。手机上可以复制链接，到电脑浏览器里打开。']},
 {id:'travel',name:'Esa_M · 城市影像',cat:'media',short:'11 条文旅作品，累计播放 1,399 万。',device:'独立运营',cover:[7,5,6],qr:2,text:['我一个人做选题、拍摄、剪辑和发布。这里选了 11 条作品中的 8 张画面。'],gallery:[
 [4,'又见平遥 · 选妻','867.6 万','39.4 万','在侧幕拍了三遍，最后把演员转身的瞬间对准了锣鼓的重拍。'],
 [5,'烟台 · 养马岛','278.9 万','25.6 万','为了拍到海水底下的沙纹，我在岛上等了两天，等到正午水最透的时候。'],
 [6,'青岛 · 城市美学','128.2 万','7.2 万','沿海边找机位，等下午四点的逆光落在玻璃幕墙上。'],
 [7,'甘南 · 高原雪山','77.5 万','','“这里不是瑞士，是中国甘肃。” 先让观众猜，再揭晓家乡的名字。'],
 [8,'北京 · 深夜国贸','24.1 万','','写字楼里的灯还亮着。我把文案留给一个问题，在国贸上班的都是什么人？'],
 [9,'成都 · 城市质感','12.8 万','','我把镜头留给傍晚的蓝调时刻，等楼里的灯一盏盏亮起来。'],
 [10,'北京 · 故宫角楼','6.4 万','','十月的银杏和红墙只需要一个日期。“10 月 20 日，北平的秋。”'],
 [11,'成都 · 麓湖','3.3 万','','把我心中成都必去的地方留给正在做旅行攻略的人。']]},
 {id:'again',name:'Again · AI 视觉',cat:'media',short:'43 条 AI 图文，累计播放 710 万。',device:'双人协作',cover:[19,17,16],qr:3,text:['我负责提示词设计、筛选和排版，搭档负责发布与评论互动。这里选了 6 组头像。'],gallery:[
 [16,'双子 · 军官','120 万','11.9 万','我用制服、帽檐和眼神连起两张画面，再让不同的发色拉开距离。'],
 [17,'银发','95.7 万','10.2 万','白发、白裙和白色背景挨在一起。选图时，我先看发丝轮廓能不能从背景里分出来。'],
 [18,'白纱','93.3 万','9.9 万','我把白纱留在半透明的位置，让人物的眼神穿过来。'],
 [19,'紫瞳','约 18 万','3,447','统一灰白色调，只让瞳孔留一点紫。'],
 [20,'黑羽','约 14 万','2,582','用侧光把深色羽毛从黑色背景里勾出来。'],
 [21,'双生','约 12 万','2,797','相似的服装和构图里，一黑一白的头发是区分两个人的线索。']]}
];
const cover=w=>w.cover?'<div class="pile">'+w.cover.map(i=>'<img loading="lazy" alt="" src="'+domImg(i)+'">').join('')+'</div>':'<img loading="lazy" src="assets/'+w.id+'.webp" alt="">';
function card(w){
 const tag=categories[w.cat];
 const quick=w.slug?'<a class="quick" aria-label="试玩'+w.name+'" '+fresh+' href="'+pages+w.slug+'">'+icon('play')+'试玩</a>':'<button class="quick" data-open="'+w.id+'">看图集</button>';
 return '<article class="card" data-category="'+w.cat+'"><div class="art '+w.id+'"><span class="flag">'+tag+'</span>'+cover(w)+'</div><div class="row"><div><h3><button data-open="'+w.id+'">'+w.name+'</button></h3><p>'+w.short+'</p></div>'+quick+'</div></article>';
}
$('#projects').innerHTML=works.map(card).join('');
all('[data-cat]').forEach(btn=>btn.onclick=()=>{
 all('[data-cat]').forEach(b=>b.setAttribute('aria-pressed',b===btn));
 all('.card').forEach(el=>el.hidden=btn.dataset.cat!=='all'&&el.dataset.category!==btn.dataset.cat);
});
const dialog=$('#detail');
function detail(id){
 const w=works.find(x=>x.id===id);
 const gallery=w.gallery, thumbs=gallery?gallery.map(([i,n],j)=>'<button aria-label="'+n+'" data-photo="'+j+'"><img alt="" src="'+domImg(i)+'"></button>').join(''):'';
 let art=gallery?'<div class="gallery"><img id="photo" alt=""><div class="thumbs">'+thumbs+'</div></div>':'<div class="art '+w.id+'">'+cover(w).replace('loading="lazy"','loading="eager"')+'</div>';
 let action=gallery?'<div id="caption" aria-live="polite"></div><a class="qrcode" href="'+channels[w.qr]+'" '+fresh+'><img src="'+domImg(w.qr)+'" alt="抖音账号二维码">打开抖音看原作<br>@'+w.name.split(' ')[0]+'</a>':'<a class="btn dark" '+fresh+' href="'+pages+w.slug+'">'+icon('play')+(w.id==='timer'?'电脑端试玩':'打开网页版试玩')+'</a>'+(w.id==='timer'?'<button style="margin-top:18px" id="copyGame">复制试玩链接</button>':'');
 $('#inside').innerHTML=art+'<div class="detailcopy"><small>'+categories[w.cat]+' · '+w.device+'</small><h2 id="detailTitle">'+w.name+'</h2>'+w.text.map(t=>'<p>'+t+'</p>').join('')+action+'</div>';
 dialog.onkeydown=null;
 if(gallery){
  let pos=0,x=0;
  function show(j){
    pos=(j+gallery.length)%gallery.length;
    const [i,n,p,l,d]=gallery[pos];
    $('#photo').src=domImg(i);$('#photo').alt=n;
    $('#caption').innerHTML='<div class="caption">'+n+'</div><p>'+p+' 播放'+(l?' · '+l+' 赞':'')+'</p><p>'+d+'</p>';
    all('[data-photo]').forEach((el,j)=>el.setAttribute('aria-pressed',j===pos));
  }
  all('[data-photo]').forEach((btn,j)=>btn.onclick=()=>show(j));
  dialog.onkeydown=e=>{if(e.key==='ArrowRight')show(pos+1);if(e.key==='ArrowLeft')show(pos-1)};
  $('#photo').ontouchstart=e=>{x=e.touches[0].clientX};
  $('#photo').ontouchend=e=>{let dx=e.changedTouches[0].clientX-x;if(Math.abs(dx)>40)show(pos-Math.sign(dx))};
  show(0);
 }
 if($('#copyGame'))$('#copyGame').onclick=e=>copyText(pages+w.slug,e.currentTarget,'复制试玩链接');
 dialog.showModal();dialog.scrollTop=0;
}
all('[data-open]').forEach(b=>b.onclick=()=>detail(b.dataset.open));
$('.close').onclick=()=>dialog.close();
dialog.onclick=e=>{if(e.target===dialog){let r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}};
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
 let id='home';for(const node of all('main section[id]'))if(node.getBoundingClientRect().top<=window.innerHeight*.32)id=node.id;
 if(scrollY+innerHeight>=document.documentElement.scrollHeight-3)id='about';
 all('nav a').forEach(a=>{const on=a.hash==='#'+id;a.classList.toggle('current',on);if(on)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')});
}
addEventListener('scroll',highlight,{passive:true});highlight();
async function copyText(str,el,reset=''){
 try{await navigator.clipboard.writeText(str);el.textContent='已复制'}catch{el.textContent='请长按复制 '+str}
 setTimeout(()=>el.textContent=reset,3000)
}
$('#copy').onclick=()=>copyText('528602496@qq.com',$('#notice'));

