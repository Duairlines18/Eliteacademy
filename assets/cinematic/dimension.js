'use strict';
(()=>{
 const home=document.getElementById('home-view');if(!home||home.querySelector('.du-cinematic-flight'))return;
 const story=home.querySelector('#du-airlines-story-intro'),hub=home.querySelector('#performance-hub details');
 if(!story||!hub)return;
 const flight=document.createElement('div');flight.className='du-cinematic-flight';flight.setAttribute('aria-hidden','true');
 flight.innerHTML='<svg viewBox="0 0 520 250" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMaxYMid meet" focusable="false"><defs><linearGradient id="du-flight-gold" x1="0" y1="1" x2="1" y2="0"><stop stop-color="#c7a25a" stop-opacity=".03"/><stop offset=".55" stop-color="#dcc38c" stop-opacity=".38"/><stop offset="1" stop-color="#c7a25a" stop-opacity=".08"/></linearGradient><linearGradient id="du-flight-metal" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f3efe4"/><stop offset=".32" stop-color="#dcc38c"/><stop offset=".65" stop-color="#a4854a"/><stop offset="1" stop-color="#c7a25a"/></linearGradient></defs><g fill="none" stroke="url(#du-flight-gold)"><path d="M30 255C140 220 252 215 365 143S459 51 535 15" stroke-width="1.5"/><path d="M13 240C132 207 245 200 353 130S445 38 520 4" opacity=".55"/><ellipse cx="399" cy="105" rx="141" ry="54" transform="rotate(-35 399 105)" opacity=".6"/><ellipse cx="399" cy="105" rx="164" ry="71" transform="rotate(-35 399 105)" opacity=".32"/></g><g class="du-flight-mark" data-flight-art="airplane"><g transform="translate(407 101) rotate(44) scale(1.26)"><path d="M0 -51 C5 -51 7 -42 7 -33 L7 -13 L45 12 L45 21 L7 9 L7 33 L21 43 L21 50 L0 44 L-21 50 L-21 43 L-7 33 L-7 9 L-45 21 L-45 12 L-7 -13 L-7 -33 C-7 -42 -5 -51 0 -51Z" fill="#071e15" opacity=".65" transform="translate(3 6)"/><path d="M0 -51 C5 -51 7 -42 7 -33 L7 -13 L45 12 L45 21 L7 9 L7 33 L21 43 L21 50 L0 44 L-21 50 L-21 43 L-7 33 L-7 9 L-45 21 L-45 12 L-7 -13 L-7 -33 C-7 -42 -5 -51 0 -51Z" fill="#846b3e" transform="translate(1.5 3)"/><path d="M0 -51 C5 -51 7 -42 7 -33 L7 -13 L45 12 L45 21 L7 9 L7 33 L21 43 L21 50 L0 44 L-21 50 L-21 43 L-7 33 L-7 9 L-45 21 L-45 12 L-7 -13 L-7 -33 C-7 -42 -5 -51 0 -51Z" fill="url(#du-flight-metal)" stroke="#dcc38c" stroke-width=".7"/><path d="M0 -45V38M-7 -10L-39 13M7 -10L39 13" stroke="#f3efe4" stroke-opacity=".44" fill="none" stroke-width="1.15"/></g></g></svg>';
 story.prepend(flight);
 const visual=document.createElement('div');visual.className='du-cinematic-hub';visual.setAttribute('aria-hidden','true');
 // Original vector illustration; no private data, real account screenshots, or simulated metrics.
 visual.innerHTML='<svg viewBox="0 0 640 260" xmlns="http://www.w3.org/2000/svg" focusable="false"><defs><linearGradient id="du-device" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#315c47"/><stop offset="1" stop-color="#183a2b"/></linearGradient><linearGradient id="du-bezel" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#dcc38c"/><stop offset=".5" stop-color="#8c7549"/><stop offset="1" stop-color="#c7a25a"/></linearGradient></defs><ellipse cx="320" cy="227" rx="210" ry="22" fill="#0a1c14" opacity=".34"/><g fill="none" stroke="#c7a25a" opacity=".18"><ellipse cx="320" cy="190" rx="285" ry="43"/><ellipse cx="320" cy="190" rx="260" ry="31"/></g><g transform="translate(49 75) skewY(-8)"><rect x="4" y="5" width="151" height="131" rx="9" fill="#0a1c14" opacity=".65"/><rect width="151" height="131" rx="9" fill="url(#du-device)" stroke="url(#du-bezel)"/><text x="14" y="22" fill="#dcc38c" font-size="9" font-family="Arial" letter-spacing="1.3">COACH</text><rect x="14" y="35" width="123" height="27" rx="3" fill="#204735" stroke="#94a89a" stroke-opacity=".4"/><path d="M24 46h61m-61 7h36" stroke="#dcc38c" stroke-opacity=".65" stroke-width="2"/><g fill="#28513e" stroke="#94a89a" stroke-opacity=".34"><rect x="14" y="70" width="58" height="43" rx="3"/><rect x="79" y="70" width="58" height="43" rx="3"/></g><path d="M23 82h29m-29 8h36m35-8h29m-29 8h23" stroke="#94a89a" stroke-width="2"/></g><g transform="translate(180 18)"><rect x="5" y="9" width="282" height="191" rx="12" fill="#0a1c14" opacity=".75"/><rect width="282" height="191" rx="12" fill="url(#du-bezel)"/><rect x="4" y="4" width="274" height="183" rx="9" fill="#183a2b"/><path d="M13 32h256" stroke="#c7a25a" opacity=".35"/><text x="15" y="22" fill="#dcc38c" font-family="Arial" font-size="9" letter-spacing="1.6">DU AIRLINES PERFORMANCE HUB</text><text x="17" y="57" fill="#f3efe4" font-family="Georgia" font-size="17">Learn. Train. Improve.</text><g fill="url(#du-device)" stroke="#c7a25a" stroke-opacity=".35"><rect x="17" y="70" width="248" height="33" rx="4"/><rect x="17" y="112" width="118" height="57" rx="4"/><rect x="145" y="112" width="120" height="57" rx="4"/></g><path d="M26 81h83m-83 9h45m0 40h44m-89 0h31m-31 9h79m-79 9h62m128-18h39m-59 9h68m-68 9h54" stroke="#94a89a" stroke-width="2" opacity=".8"/><text x="158" y="82" fill="#dcc38c" font-family="Arial" font-size="10">Weekly training</text><path d="M-13 191H295L275 202H6Z" fill="url(#du-bezel)"/></g><g transform="translate(465 65) skewY(7)"><rect x="5" y="5" width="111" height="157" rx="12" fill="#0a1c14" opacity=".6"/><rect width="111" height="157" rx="12" fill="url(#du-bezel)"/><rect x="3" y="3" width="105" height="151" rx="10" fill="#183a2b"/><rect x="40" y="8" width="31" height="3" rx="1.5" fill="#94a89a"/><text x="12" y="30" fill="#dcc38c" font-family="Arial" font-size="8.5" letter-spacing="1">ATHLETE</text><g fill="#28513e" stroke="#c7a25a" stroke-opacity=".3"><rect x="12" y="42" width="87" height="27" rx="3"/><rect x="12" y="76" width="87" height="27" rx="3"/><rect x="12" y="110" width="87" height="27" rx="3"/></g><g stroke="#94a89a" stroke-width="2"><path d="M21 51h44m-44 8h27m-27 26h52m-52 8h33m-33 26h43m-43 8h30"/></g></g></svg>';
 const caption=document.createElement('p');caption.className='du-cinematic-hub-caption';caption.textContent='Illustrative view of the connected Performance Hub.';
 // Inside the existing disclosure, so initial homepage height and navigation stay unchanged.
 hub.querySelector('summary').after(visual,caption);
 // A small separate decorative stage remains visible while the real disclosure is closed.
 const teaser=document.createElement('div');teaser.className='du-hub-teaser';teaser.setAttribute('aria-hidden','true');
 teaser.innerHTML='<svg viewBox="0 0 480 160" xmlns="http://www.w3.org/2000/svg" focusable="false"><defs><linearGradient id="du-stage-metal" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f3efe4"/><stop offset=".36" stop-color="#c7a25a"/><stop offset="1" stop-color="#796039"/></linearGradient><linearGradient id="du-stage-screen" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#52745d"/><stop offset="1" stop-color="#183a2b"/></linearGradient></defs><ellipse cx="240" cy="136" rx="189" ry="19" fill="#071c12" opacity=".55"/><path d="M58 119 242 93 426 119 242 146Z" fill="#315c47" stroke="#c7a25a" stroke-opacity=".7"/><path d="M58 119v7l184 27 184-27v-7l-184 27Z" fill="#102c20"/><g transform="translate(82 43) skewY(-10)"><rect x="4" y="5" width="119" height="79" rx="5" fill="#071c12"/><rect width="119" height="79" rx="5" fill="url(#du-stage-metal)"/><rect x="3" y="3" width="113" height="73" rx="3" fill="url(#du-stage-screen)"/><path d="M12 16h47m-47 9h83" stroke="#dcc38c" stroke-width="2"/><rect x="12" y="34" width="42" height="30" rx="3" fill="#204735"/><rect x="60" y="34" width="45" height="30" rx="3" fill="#204735"/></g><g transform="translate(175 9) skewY(4)"><rect x="5" y="7" width="153" height="110" rx="7" fill="#071c12"/><rect width="153" height="110" rx="7" fill="url(#du-stage-metal)"/><rect x="4" y="4" width="145" height="102" rx="4" fill="url(#du-stage-screen)"/><path d="M13 17h93m-93 10h119" stroke="#dcc38c" stroke-width="2"/><g fill="#204735" stroke="#94a89a" stroke-opacity=".55"><rect x="13" y="37" width="127" height="24" rx="3"/><rect x="13" y="68" width="60" height="28" rx="3"/><rect x="80" y="68" width="60" height="28" rx="3"/></g><path d="M-10 110h173l-15 9H5Z" fill="url(#du-stage-metal)"/></g><g transform="translate(331 42) skewY(10)"><rect x="4" y="5" width="65" height="90" rx="8" fill="#071c12"/><rect width="65" height="90" rx="8" fill="url(#du-stage-metal)"/><rect x="3" y="3" width="59" height="84" rx="6" fill="url(#du-stage-screen)"/><path d="M11 16h34" stroke="#dcc38c" stroke-width="2"/><g fill="#204735" stroke="#94a89a" stroke-opacity=".5"><rect x="10" y="25" width="45" height="16" rx="3"/><rect x="10" y="46" width="45" height="16" rx="3"/><rect x="10" y="67" width="45" height="12" rx="3"/></g></g></svg>';
 hub.before(teaser);

 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 function reset(element){element.style.removeProperty('--du-rx');element.style.removeProperty('--du-ry')}
 function tilt(target,element,limit){
   let frame=0,last=null;
   target.addEventListener('pointermove',event=>{
     if(motion.matches||event.pointerType==='touch'||!matchMedia('(hover:hover) and (pointer:fine)').matches)return;
     last={x:event.clientX,y:event.clientY};if(frame)return;
     frame=requestAnimationFrame(()=>{frame=0;if(!last||motion.matches)return;const r=target.getBoundingClientRect();if(!r.width||!r.height)return;const clamp=n=>Math.max(-1,Math.min(1,n));element.style.setProperty('--du-rx',(-limit*clamp((last.y-r.top)/r.height*2-1)).toFixed(2)+'deg');element.style.setProperty('--du-ry',(limit*clamp((last.x-r.left)/r.width*2-1)).toFixed(2)+'deg')});
   },{passive:true});
   const clear=()=>{last=null;if(frame){cancelAnimationFrame(frame);frame=0}reset(element)};
   target.addEventListener('pointerleave',clear);target.addEventListener('pointercancel',clear);
   motion.addEventListener?.('change',clear);
 }
 tilt(story,flight,7);tilt(visual,visual,9);
 // On touch, natural scrolling gently changes perspective only while the artwork is in view.
 const coarse=matchMedia('(pointer:coarse)');
 let scrollFrame=0;
 function scrollDepth(){
   scrollFrame=0;
   for(const [target,element,limit] of [[story,flight,5],[visual,visual,6]]){
     if(motion.matches||!coarse.matches){reset(element);continue}
     const r=target.getBoundingClientRect();
     if(!r.height||r.bottom<=0||r.top>=innerHeight)continue;
     const p=Math.max(-1,Math.min(1,(r.top+r.height/2-innerHeight/2)/(innerHeight/2)));
     element.style.setProperty('--du-rx',(p*limit).toFixed(2)+'deg');
     element.style.setProperty('--du-ry',(p*limit*.7).toFixed(2)+'deg');
   }
 }
 function scheduleDepth(){if(coarse.matches&&!motion.matches&&!scrollFrame)scrollFrame=requestAnimationFrame(scrollDepth)}
 window.addEventListener('scroll',scheduleDepth,{passive:true});
 window.addEventListener('resize',scheduleDepth,{passive:true});
 hub.addEventListener('toggle',scheduleDepth);
 motion.addEventListener?.('change',()=>{if(motion.matches){cancelAnimationFrame(scrollFrame);scrollFrame=0;reset(flight);reset(visual)}else scheduleDepth()});
 coarse.addEventListener?.('change',()=>{reset(flight);reset(visual);scheduleDepth()});
 scheduleDepth();
})();
