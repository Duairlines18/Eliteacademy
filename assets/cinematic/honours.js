'use strict';
(()=>{
 const path=location.pathname.replace(/\/$/,'')||'/';
 const routes={
 '/':{target:'#home-view #credentials .premium-cred-grid',first:['ncaa','world','worlds']},
 '/index.html':{target:'#home-view #credentials .premium-cred-grid',first:['ncaa','world','worlds']},
 '/private-athlete-development':{target:'.pa-hero-proof',first:['ncaa','worlds','world']},
 '/corporate-partners':{target:'.cp-proof',first:['world','worlds','silver']},
 '/school-services/headmasters':{target:'.speaker-proof',first:['worlds','silver','africau20']},
 '/school-services/directors':{target:'#knowledge-behind-system .scope-feature-grid',first:['worlds','ncaa','silver'],insert:true},
 '/school-services/coaches':{target:'#knowledge-behind-system .scope-feature-grid',first:['ncaa','world','worlds'],insert:true}
 };
 const route=routes[path];if(!route||document.querySelector('.du-honours'))return;
 const target=document.querySelector(route.target);if(!target)return;
 const data=[["ncaa","2×","NCAA Division I champion","2019 · 2022"],["world","7th","World Indoor Championships","Nanjing · 2025"],["worlds","5×","World Championship appearances","2019–2026"],["silver","Silver","African senior championships","2024"],["africau20","Gold","African U20 champion & championship record setter","16.30m · 2017"],["pb","17.26m","Triple jump personal best","2022"],["national","Record","Zimbabwe senior indoor triple jump record setter","National recognition"],["allamerican","9×","NCAA All-American","Collegiate honours"],["big12","5×","Big 12 champion","Conference honours"],["medallist","Medallist","NCAA indoor & outdoor championships","Collegiate honours"],["sportsman","3×","Zimbabwe Sportsman of the Year runner-up","Junior & senior"],["tcu","TCU","Co-Male Athlete of the Year","2018–19"],["bowerman","Bowerman","Preseason Watch List","2020"],["tcurecord","Record","TCU indoor & outdoor triple jump record setter","University records"]];
 const motifs={globe:['M12 2a10 10 0 1 0 0 20a10 10 0 0 0 0-20','M2 12h20','M12 2c-6 5-6 15 0 20M12 2c6 5 6 15 0 20'],medal:['M7 2h4l3 7M17 2h-4l-3 7','M12 9a6 6 0 1 0 0 12a6 6 0 0 0 0-12','m12 12 1 2 2 .3-1.5 1.5.4 2.2-1.9-1-1.9 1 .4-2.2L9 14.3l2-.3Z'],trophy:['M8 3h8v6a4 4 0 0 1-8 0Z','M8 5H4v2a4 4 0 0 0 4 4M16 5h4v2a4 4 0 0 1-4 4M12 13v5M8 21h8M9 18h6'],university:['m2 8 10-5 10 5-10 5Z','M6 10v6c3 3 9 3 12 0v-6M22 8v8'],record:['M4 20V4M4 20h16','m7 15 5-5 3 3 6-7M16 6h5v5']};
 function motif(kind){const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','1.4');svg.setAttribute('stroke-linecap','round');svg.setAttribute('stroke-linejoin','round');svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');svg.classList.add('du-honour-icon');for(const data of motifs[kind]){const p=document.createElementNS(svg.namespaceURI,'path');p.setAttribute('d',data);svg.append(p)}return svg}
 const kinds={ncaa:'trophy',world:'globe',worlds:'globe',silver:'medal',africau20:'medal',pb:'record',national:'record',allamerican:'medal',big12:'trophy',medallist:'medal',sportsman:'medal',tcu:'university',bowerman:'university',tcurecord:'record'};
 const items=[...route.first.map(key=>data.find(x=>x[0]===key)),...data.filter(x=>!route.first.includes(x[0]))];
 const shell=document.createElement('div');shell.className='du-honours';shell.setAttribute('role','region');shell.setAttribute('aria-label','Coach Du — championship honours');
 const node=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text)el.textContent=text;return el};
 const bar=node('div','du-honours-bar');bar.append(node('span','du-honours-label',path==='/'||path==='/index.html'?'CAREER HIGHLIGHTS':'COACH DU · CHAMPIONSHIP EXPERIENCE'));
 const controls=node('div','du-honours-controls');
 const button=(name,content)=>{const el=node('button','du-honours-control',content);el.type='button';el.setAttribute('aria-label',name);return el};
 const prev=button('Previous honour','‹'),next=button('Next honour','›'),play=button('Pause automatic rotation','Ⅱ');
 const quiet=path==='/private-athlete-development';if(quiet){shell.classList.add('du-honours-quiet');play.classList.add('du-honours-text-control');controls.append(play)}else controls.append(prev,play,next);bar.append(controls);
 const track=node('div','du-honours-track');track.tabIndex=0;track.setAttribute('aria-label','Scroll through career achievements');track.setAttribute('role','group');
 for(const [key,value,label,date] of items){const card=node('div','du-honour');card.dataset.honour=key;card.append(motif(kinds[key]),node('strong','du-honour-value',value),node('span','du-honour-title',label),node('small','du-honour-date',date));track.append(card)}
 shell.append(bar,track);
 if(route.insert)target.before(shell);else target.replaceWith(shell);
 // Preserve the original static honours text and disclosure. Enhance only its presentation.
 const groups=document.querySelectorAll('#credentials .premium-more-grid > div');
 const chapterKinds=['globe','medal','trophy','university'];
 const chapterNames=['01 · WORLD STAGE','02 · NATIONAL RECOGNITION','03 · COLLEGIATE EXCELLENCE','04 · UNIVERSITY LEGACY'];
 groups.forEach((group,i)=>{if(i>=chapterKinds.length)return;group.classList.add('du-honours-chapter');const mark=node('div','du-chapter-mark');mark.append(motif(chapterKinds[i]),node('span','du-chapter-index',chapterNames[i]));group.prepend(mark);group.querySelectorAll('li').forEach(li=>{li.classList.add('du-chapter-achievement')})});

 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let paused=reduced.matches,visible=false,hover=false,focused=false;
 function sync(){play.textContent=quiet?(paused?'Resume':'Pause'):(paused?'▷':'Ⅱ');play.setAttribute('aria-label',paused?'Start automatic rotation':'Pause automatic rotation');play.hidden=reduced.matches;shell.dataset.autoplay=paused?'paused':'playing'}
 function pause(){paused=true;sync()}
 function move(direction,automatic=false){
  const max=track.scrollWidth-track.clientWidth;if(max<=1)return;
  const step=track.firstElementChild.getBoundingClientRect().width+parseFloat(getComputedStyle(track).columnGap||'0');
  let left=track.scrollLeft;
  if(direction>0&&left>=max-2)left=0;else if(direction<0&&left<=2)left=max;else left=Math.max(0,Math.min(max,left+direction*step));
  track.scrollTo({left,behavior:reduced.matches||automatic&&left===0?'instant':'smooth'});
 }
 prev.addEventListener('click',()=>{pause();move(-1)});next.addEventListener('click',()=>{pause();move(1)});
 play.addEventListener('click',()=>{if(reduced.matches)return;paused=!paused;sync()});
 track.addEventListener('pointerdown',pause,{passive:true});track.addEventListener('wheel',pause,{passive:true});
 track.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','Home','End','PageUp','PageDown'].includes(e.key))pause()});
 shell.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')hover=true});shell.addEventListener('pointerleave',()=>hover=false);
 shell.addEventListener('focusin',()=>focused=true);shell.addEventListener('focusout',()=>{requestAnimationFrame(()=>{focused=shell.contains(document.activeElement)})});
 reduced.addEventListener?.('change',()=>{paused=true;sync()});sync();
 if('IntersectionObserver'in window)new IntersectionObserver(entries=>{visible=entries[0].isIntersecting},{threshold:.4}).observe(shell);
 else visible=true;
 let timer=0;
 function start(){if(timer)return;timer=setInterval(()=>{if(!shell.isConnected){stop();return}if(visible&&!document.hidden&&!reduced.matches&&!paused&&!hover&&!focused)move(1,true)},4000)}
 function stop(){clearInterval(timer);timer=0}
 start();window.addEventListener('pagehide',stop);window.addEventListener('pageshow',start);
 // The progressively enhanced ribbon has a different height from the static fallback.
 // Reconcile initial direct anchors only after that geometry, styles and fonts settle.
 // Do not override a visitor's scroll or saved back/forward position.
 if(path==='/'||path==='/index.html'){
  const initialHash=location.hash;
  let cancelled=false;
  const cancel=()=>{cancelled=true};
  for(const event of ['pointerdown','touchstart','wheel','keydown'])window.addEventListener(event,cancel,{once:true,passive:true});
  const stylesheet=[...document.querySelectorAll('link[rel=stylesheet]')].find(el=>el.href.includes('/assets/cinematic/dimension.css'));
  const cssReady=!stylesheet||stylesheet.sheet?Promise.resolve():new Promise(resolve=>{stylesheet.addEventListener('load',resolve,{once:true});stylesheet.addEventListener('error',resolve,{once:true});setTimeout(resolve,1500)});
  cssReady.then(()=>document.fonts?.ready).then(()=>{
   let frames=0;
   const settle=()=>{
    if(cancelled||location.hash!==initialHash||!shell.isConnected)return;
    if(document.body.classList.contains('route-transitioning')&&frames++<90){requestAnimationFrame(settle);return}
    if(window.DuPublicNavigation?.restoreHome())return;
    if(!initialHash||initialHash.startsWith('#/'))return;
    const id=initialHash==='#sports'?'audience-pathways':initialHash.slice(1);
    const anchor=document.getElementById(id),home=document.getElementById('home-view');
    if(!anchor||!home?.contains(anchor)||!anchor.getClientRects().length)return;
    const bar=home.querySelector('.topbar');
    window.scrollTo({top:Math.max(0,scrollY+anchor.getBoundingClientRect().top-(bar?bar.offsetHeight+16:72)),behavior:'instant'});
   };
   requestAnimationFrame(()=>requestAnimationFrame(settle));
  });
 }
})();
