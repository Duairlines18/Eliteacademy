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
 const items=[...route.first.map(key=>data.find(x=>x[0]===key)),...data.filter(x=>!route.first.includes(x[0]))];
 const shell=document.createElement('div');shell.className='du-honours';shell.setAttribute('role','region');shell.setAttribute('aria-label','Coach Du — championship honours');
 const node=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text)el.textContent=text;return el};
 const bar=node('div','du-honours-bar');bar.append(node('span','du-honours-label',path==='/'||path==='/index.html'?'CAREER HIGHLIGHTS':'COACH DU · CHAMPIONSHIP EXPERIENCE'));
 const controls=node('div','du-honours-controls');
 const button=(name,content)=>{const el=node('button','du-honours-control',content);el.type='button';el.setAttribute('aria-label',name);return el};
 const prev=button('Previous honour','‹'),next=button('Next honour','›'),play=button('Pause automatic rotation','Ⅱ');
 controls.append(prev,play,next);bar.append(controls);
 const track=node('div','du-honours-track');track.tabIndex=0;track.setAttribute('aria-label','Scroll through career achievements');track.setAttribute('role','group');
 for(const [key,value,label,date] of items){const card=node('div','du-honour');card.dataset.honour=key;card.append(node('strong','du-honour-value',value),node('span','du-honour-title',label),node('small','du-honour-date',date));track.append(card)}
 shell.append(bar,track);
 if(route.insert)target.before(shell);else target.replaceWith(shell);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let paused=reduced.matches,visible=false,hover=false,focused=false;
 function sync(){play.textContent=paused?'▷':'Ⅱ';play.setAttribute('aria-label',paused?'Start automatic rotation':'Pause automatic rotation');play.hidden=reduced.matches;shell.dataset.autoplay=paused?'paused':'playing'}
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
 const timer=setInterval(()=>{if(!shell.isConnected){clearInterval(timer);return}if(visible&&!document.hidden&&!reduced.matches&&!paused&&!hover&&!focused)move(1,true)},6000);
 window.addEventListener('pagehide',()=>{clearInterval(timer)},{once:true});
})();
