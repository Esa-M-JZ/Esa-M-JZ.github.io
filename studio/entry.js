/* A game opens inside the page. The public URL also works without scripting or when opening in a new tab. */
(()=>{
 'use strict';
 const entries={
   fog:{name:'雾港：禁止降落',tap:1249909},
   potapp:{name:'奶了个锅',tap:1246768},
   pot:{name:'奶了个锅 · 网页原型',file:'nailegeguo'},
   corn:{name:'菠菠玉米 · 网页版',file:'waxy-corn-squish'},
   grapes:{name:'冰壳葡萄',file:'ice-shell-grapes'}
 };
 const room=document.getElementById('playroom'),space=document.getElementById('playspace'),
       close=document.getElementById('playclose'),outside=document.getElementById('outside');
 let last=null,compatURL;
 function directLite(){
   // Keep the external window playable on devices without a WebGL context as well.
   if(!window.embeddedGames){outside.href='play/grapes-lite.html';return}
   if(!compatURL){
     const bytes=Uint8Array.from(atob(window.embeddedGames['grapes-lite']),c=>c.charCodeAt(0));
     compatURL=URL.createObjectURL(new Blob([bytes],{type:'text/html;charset=utf-8'}));
   }
   outside.href=compatURL;
 }
 window.addEventListener('pagehide',e=>{if(!e.persisted&&compatURL)URL.revokeObjectURL(compatURL)});

 function leave(){
   if(room.open)room.close();
 }
 close.onclick=leave;
 room.addEventListener('close',()=>{
   space.replaceChildren();
   if(last?.isConnected)last.focus({preventScroll:true});
 });
 const webURL=k=>document.querySelector('main section:not(.hero) a[data-play="'+k+'"]').href;
 function official(g,url){
   const wrap=document.createElement('div');wrap.className='tapLaunch';
   wrap.innerHTML='<div class="tapCopy"><small>TAPTAP  /  小游戏</small><h3>'+g.name+'</h3>'+
    '<p>在手机上打开游戏详情，选择「打开 APP 试玩」。也可以扫描二维码，进入 TapTap 官方详情页。</p>'+
    '<a class="appLink" href="taptap://taptap.com/app?app_id='+g.tap+'">用 TapTap 打开</a>'+
    '<a class="webLink" target="_blank" rel="noopener" href="'+url+'">打开官方详情页 ↗</a>'+
    '<div class="shareUrl"><input aria-label="官方游戏网址" readonly value="'+url+'"><button type="button">复制链接</button></div>'+
    (g.tap===1249909?'<a class="prototype" href="https://esa-m-jz.github.io/cs-web/" target="_blank" rel="noopener">另看早期射击原型（电脑端，非《雾港》）↗</a>':'')+
    '</div><figure><img alt="'+g.name+'的 TapTap 官方详情页二维码" src="media/tap'+g.tap+'.svg"><figcaption>手机扫码打开官方详情</figcaption></figure>';
   const b=wrap.querySelector('button'),input=wrap.querySelector('input');
   input.onclick=()=>input.select();
   b.onclick=async()=>{try{await navigator.clipboard.writeText(url);b.textContent='已复制'}catch{input.focus();input.select();b.textContent='请手动复制'}};
   if(g.tap===1246768){
     const fallback=document.createElement('a');
     fallback.textContent='也可以在这里试玩网页原型 →';fallback.dataset.play='pot';fallback.href=webURL('pot');fallback.className='prototype';
     wrap.querySelector('.tapCopy').append(fallback);
   }
   space.append(wrap);
   const mobile=window.matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
   const app=wrap.querySelector('.appLink');
   if(!mobile){
     app.textContent='前往 TapTap 官方页 ↗';app.href=url;app.target='_blank';app.rel='noopener';wrap.querySelector('.webLink').remove();
   }else{
     app.addEventListener('click',()=>{
       setTimeout(()=>{if(room.open&&wrap.isConnected&&!document.hidden){
         wrap.querySelector('p').textContent='如果 App 没有打开，请点下方「打开官方详情页」，再选择「打开 APP 试玩」。';
       }},1500);
     });
   }

 }
 window.launchGame=function(key){
  const item=entries[key];if(!item)return;
  const url=webURL(key);
  if(!room.open)last=document.activeElement;
  space.replaceChildren();
  document.getElementById('playtitle').textContent=item.name;
  room.classList.toggle('isTap',!!item.tap);
  outside.href=url;
  if(!room.open)room.showModal();
  if(item.tap){official(item,url);return}
  const frame=document.createElement('iframe');
  frame.title=item.name;frame.allow='fullscreen; autoplay';
  let file=item.file;
  if(key==='grapes'){
    let ok=false;
    try{
      const gl=document.createElement('canvas').getContext('webgl2');
      ok=!!gl;
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
    }catch{}
    if(!ok){
      file='grapes-lite';directLite();
      document.getElementById('playtitle').textContent='冰壳葡萄 · 兼容版';
    }
  }
  const code=window.embeddedGames?.[file];
  if(code){const bytes=Uint8Array.from(atob(code),c=>c.charCodeAt(0));frame.srcdoc=new TextDecoder().decode(bytes)}
  else frame.src='play/'+file+'.html';
  frame.onload=()=>{
   try{
    const doc=frame.contentDocument;
    if(!doc)return;
    doc.addEventListener('keydown',e=>{if(e.key==='Escape'&&!doc.querySelector('dialog[open]'))leave()});
    if(file==='ice-shell-grapes'){
      const retry=doc.getElementById('retry');
      if(retry){
        const check=()=>{
          if(!retry.hidden&&frame.isConnected){
            obs.disconnect();
            const alt=window.embeddedGames?.['grapes-lite'];
            document.getElementById('playtitle').textContent='冰壳葡萄 · 兼容版';
            file='grapes-lite';directLite();
            if(alt)frame.srcdoc=new TextDecoder().decode(Uint8Array.from(atob(alt),c=>c.charCodeAt(0)));
            else frame.src='play/grapes-lite.html';
          }
        };
        const obs=new MutationObserver(check);obs.observe(retry,{attributes:true,attributeFilter:['hidden']});check();
      }
    }
    const cross=doc.querySelector('#grapes, #cross-game');
    if(cross)cross.addEventListener('click',e=>{e.preventDefault();window.launchGame(key==='corn'?'grapes':'corn')});
   }catch{}
  };
  space.append(frame);
 };
 document.addEventListener('click',e=>{
   const a=e.target.closest('a[data-play]');
   if(!a||!entries[a.dataset.play]||e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||e.button!==0||!room.showModal)return;
   e.preventDefault();
   if(document.querySelector('#viewer[open]')&&typeof autoplay==='function')autoplay(false);
   window.launchGame(a.dataset.play);
 });
})();
