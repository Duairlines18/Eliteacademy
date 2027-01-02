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

 // Public product illustration: real feature names, fictional layout, no client data or invented media.
 function hubScene(suffix){
   const g='du-hub-metal-'+suffix, s='du-hub-screen-'+suffix, p='du-hub-paper-'+suffix;
   return '<svg viewBox="0 0 660 360" xmlns="http://www.w3.org/2000/svg" focusable="false"><defs><linearGradient id="'+g+'" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f5e8bb"/><stop offset=".42" stop-color="#b89857"/><stop offset="1" stop-color="#79603b"/></linearGradient><linearGradient id="'+s+'" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#315b47"/><stop offset="1" stop-color="#102e23"/></linearGradient><linearGradient id="'+p+'" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fffaf0"/><stop offset="1" stop-color="#dcd3bc"/></linearGradient></defs>'+
   '<ellipse cx="334" cy="316" rx="286" ry="30" fill="#061911" opacity=".56"/><path d="M42 278 338 232 624 278 338 326Z" fill="#254d3a" stroke="#b89857" stroke-opacity=".42"/>'+
   '<g transform="translate(157 22)"><rect x="7" y="10" width="370" height="227" rx="13" fill="#071b13" opacity=".8"/><rect width="370" height="227" rx="13" fill="url(#'+g+')"/><rect x="5" y="5" width="360" height="217" rx="9" fill="#102d22"/><circle cx="185" cy="10" r="1.7" fill="#b9c8b9"/><path d="M17 38h336" stroke="#6d876d" opacity=".65"/><text x="18" y="28" fill="#e3c587" font-size="9.5" letter-spacing="1.5" font-family="Arial">DU AIRLINES · PERFORMANCE HUB</text><g font-family="Arial"><rect x="16" y="49" width="80" height="160" rx="5" fill="#1c4031"/><g font-size="9" fill="#d8e4d6"><text x="25" y="67" fill="#e5c78b">Dashboard</text><text x="25" y="89">Training week</text><text x="25" y="111">My Toolkits</text><text x="25" y="133">Exercise demos</text><text x="25" y="155">Athlete review</text></g><text x="110" y="64" fill="#fff6e6" font-family="Georgia" font-size="18">Coach dashboard</text><text x="110" y="80" fill="#b4c6b6" font-size="10">Plan. Deliver. Review.</text><g fill="url(#'+s+')" stroke="#7c987f" stroke-opacity=".7"><rect x="110" y="91" width="114" height="43" rx="5"/><rect x="232" y="91" width="120" height="43" rx="5"/><rect x="110" y="142" width="114" height="43" rx="5"/><rect x="232" y="142" width="120" height="43" rx="5"/></g><g fill="#e5c78b" font-size="10.5" font-weight="bold"><text x="119" y="108">Present workout</text><text x="241" y="108">Quick View</text><text x="119" y="159">Copy / print</text><text x="241" y="159">My Toolkits</text></g><g fill="#d8e4d6" font-size="9"><text x="119" y="123">Guide the session</text><text x="241" y="123">Review movements</text><text x="119" y="174">Take it to the field</text><text x="241" y="174">Learn and apply</text></g></g><path d="M-23 227h416l-27 16H4Z" fill="url(#'+g+')"/><path d="M152 227h66l-5 5h-56Z" fill="#725d3a"/></g>'+
   '<g transform="translate(34 112) rotate(-7 71 54)"><rect x="5" y="8" width="150" height="108" rx="10" fill="#061911" opacity=".75"/><rect width="150" height="108" rx="10" fill="url(#'+g+')"/><rect x="4" y="4" width="142" height="100" rx="7" fill="url(#'+s+')"/><circle cx="75" cy="40" r="17" fill="#102d22" stroke="#e5c78b" stroke-width="2"/><path d="m70 31 13 9-13 9Z" fill="#e5c78b"/><text x="75" y="72" fill="#fff6e6" text-anchor="middle" font-family="Arial" font-size="11" font-weight="bold">Video demonstrations</text><text x="75" y="88" fill="#e5c78b" text-anchor="middle" font-family="Arial" font-size="11">by Coach Du</text></g>'+
   '<g transform="translate(514 92) rotate(6 56 100)"><rect x="5" y="9" width="113" height="204" rx="17" fill="#061911" opacity=".85"/><rect width="113" height="204" rx="17" fill="url(#'+g+')"/><rect x="4" y="4" width="105" height="196" rx="14" fill="url(#'+s+')"/><rect x="40" y="9" width="33" height="4" rx="2" fill="#819584"/><text x="13" y="31" fill="#e5c78b" font-family="Arial" font-size="9">ATHLETE HUB</text><text x="13" y="49" fill="#fff6e6" font-family="Georgia" font-size="12">My training week</text><g fill="#183b2c" stroke="#8da48f" stroke-opacity=".6"><rect x="12" y="59" width="89" height="35" rx="4"/><rect x="12" y="102" width="89" height="35" rx="4"/><rect x="12" y="145" width="89" height="35" rx="4"/></g><g font-family="Arial" font-size="9" fill="#e9f0e4"><text x="19" y="73">Today’s session</text><text x="19" y="85" fill="#e5c78b">View workout</text><text x="19" y="116">Exercise guidance</text><text x="19" y="128" fill="#e5c78b">Watch demo</text><text x="19" y="159">Progress review</text><text x="19" y="171" fill="#e5c78b">Check in</text></g></g>'+
   '<g transform="translate(114 242) rotate(-8 147 40)"><rect x="7" y="8" width="285" height="89" rx="4" fill="#071b13" opacity=".7"/><rect width="285" height="89" rx="4" fill="url(#'+p+')"/><path d="M104 0h74v8h-74z" fill="url(#'+g+')"/><text x="12" y="17" font-family="Arial" font-size="8" letter-spacing="1" fill="#325441">DU AIRLINES · SAMPLE WORKOUT SHEET</text><text x="12" y="32" font-family="Georgia" font-size="14" fill="#163e2d">Speed &amp; movement</text><path d="M12 39h261M12 56h261M12 73h261" stroke="#a0ae9c" stroke-width=".8"/><g font-family="Arial" font-size="9" fill="#244b39"><text x="13" y="51">A-March</text><text x="150" y="51">Movement guidance</text><text x="13" y="68">Wall March</text><text x="150" y="68">Technique cue</text><text x="13" y="82" font-size="7.5">Illustrative only · Not a prescribed session</text></g></g>'+
   '<g transform="translate(419 294)"><rect width="127" height="37" rx="18" fill="#123c2a" stroke="#c9aa6b"/><path d="M13 18a8 8 0 1 1 3 6l-5 2 2-5a8 8 0 0 1 0-3Z" fill="none" stroke="#9ed7a8" stroke-width="1.4"/><path d="m15 15 4 5 4-2" fill="none" stroke="#9ed7a8" stroke-width="1.4"/><text x="29" y="15" fill="#f8edda" font-family="Arial" font-size="10">Share preview</text><text x="29" y="27" fill="#d2e3cd" font-family="Arial" font-size="8.5">WhatsApp</text></g></svg>';
 }
 visual.innerHTML=hubScene('open');

 const caption=document.createElement('p');caption.className='du-cinematic-hub-caption';caption.textContent='Illustrative view of the connected Performance Hub.';
 // Inside the existing disclosure, so initial homepage height and navigation stay unchanged.
 hub.querySelector('summary').after(visual,caption);
 // A small separate decorative stage remains visible while the real disclosure is closed.
 const teaser=document.createElement('div');teaser.className='du-hub-teaser';teaser.setAttribute('aria-hidden','true');
 teaser.innerHTML=hubScene('closed');
 hub.before(teaser);

 // A buyer can explore public examples without signing in. Member routes stay unchanged.
 const sample='/school-services/demo/';
 const family='/private-athlete-development/?sport=track#family-experience';
 const print='/school-services/demo/print.html';
 const publicShare='https://wa.me/?text='+encodeURIComponent('Explore the Du Airlines Performance Hub: https://duairlineseliteacademy.com/school-services/demo/');
 const iconPaths={
  print:'<path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v7H6zM18 12h1"/>',
  share:'<path d="M20 11a8 8 0 0 1-8 8H9l-5 2 1.5-5A8 8 0 1 1 20 11Z"/><path d="m9 9 3 4 4-2"/>',
  phone:'<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M10 18h4"/>',
  video:'<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m10 8 6 4-6 4z"/>',
  week:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-14 4h3m4 0h3"/>',
  book:'<path d="M12 6c-3-3-6-3-10-2v15c4-1 7-1 10 2 3-3 6-3 10-2V4c-4-1-7-1-10 2v15"/>',
  list:'<path d="M8 6h13M8 12h13M8 18h13M3 6h1M3 12h1M3 18h1"/>',
  review:'<path d="m3 18 6-6 4 4 8-10m-6 0h6v6"/>',
  people:'<circle cx="9" cy="7" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3m1-17a3 3 0 0 1 0 6m2 5a5 5 0 0 1 4 5"/>'
 };
 const icon=key=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+iconPaths[key]+'</svg>';
 const proof=document.createElement('div');proof.className='du-hub-proof';proof.setAttribute('aria-label','Explore practical Hub features');
 const proofLinks=[['print','Print a sample sheet',print],['share','Share via WhatsApp',publicShare],['phone','Review on the go',family],['video','Coach Du demonstrations',sample]];
 for(const [glyph,label,href] of proofLinks){const a=document.createElement('a');a.href=href;a.innerHTML=icon(glyph)+'<span>'+label+'</span>';if(glyph==='share'){a.target='_blank';a.rel='noopener noreferrer';a.setAttribute('aria-label',label+' (opens WhatsApp)');}proof.append(a);}
 teaser.after(proof);
 const lead=hub.parentElement.querySelector('.lede');
 if(lead)lead.textContent='Specialist knowledge, structured training and practical development in one connected system. Learn, deliver and review on the go.';
 caption.textContent='Illustrative product view. Demonstrations led by Coach Du. Access and sharing options vary by programme.';
 const panel=hub.querySelector('#premium-role-panel'),grid=panel.querySelector('#du-hub-screen-grid'),member=panel.querySelector('#premium-role-link');
 const screen=panel.querySelector('.du-hub-screen');
 const detail=document.createElement('div');detail.className='du-hub-feature-detail';detail.setAttribute('aria-live','polite');grid.after(detail);
 const note=screen.querySelector(':scope > small');note.textContent='Interactive public example · No live athlete data · Access varies by programme';
 const actions=document.createElement('div');actions.className='du-hub-buyer-actions';member.before(actions);actions.append(member);
 const buyer=document.createElement('a');buyer.className='btn btn-primary du-hub-enquire';buyer.id='du-hub-buyer-link';actions.prepend(buyer);
 member.classList.add('du-hub-member-link');
 const plans={
 athlete:{cta:'Explore school athlete experience',url:sample,context:'Learn your event · Practise with purpose',tiles:[
 ['week','My training week','See the assigned training week and what to practise next.','Explore sample sessions',family],
 ['book','Event learning','Understand technique through specialist event learning and practical cues.','Explore the public toolkit library',sample],
 ['video','Coach Du demonstrations','See how movement guidance supports the assigned exercises. The full demonstration library is available through eligible programmes.','Explore how demonstrations work',family],
 ['list','Quick View','Review a sample movement sequence in one place.','Try the public workout preview',family],
 ['print','Copy / print','Where enabled, use a workout sheet away from the screen.','View printable sample',print],
 ['review','Athlete check-in','Review readiness and provide feedback where your programme supports it.','Explore sample check-in',family]]},
 coach:{cta:'Enquire about coach access',url:'/school-services/request/?role=School%20coach&plan=unsure',context:'Plan. Deliver. Review.',tiles:[
 ['week','Present workout','Guide your group through a session, movement by movement.','Try the illustrative workout flow',family],
 ['list','Quick View','Review the exercises and teaching cues together before delivery.','Explore a sample workout',family],
 ['print','Copy / print','Take an eligible training sheet to the field or share a public example with colleagues.','View printable sample',print],
 ['video','Video demos by Coach Du','Current exercise demonstrations are led by Coach Du; selected specialist contributions may be added over time.','Explore the learning experience',sample],
 ['book','Coaching toolkits','Explore event learning, technical cues and practical progression.','Explore specialist toolkits',sample],
 ['people','Athlete review','Bring consistency to group delivery and review development within the agreed programme.','Explore coaching solutions','/school-services/coaches/']]},
 parent:{cta:'Enquire about parent access',url:'/enquire/?service=Digital%20coaching%20%26%20Performance%20Hub%20access#athlete',context:'Understand the plan · Support development',tiles:[
 ['week','Training week','See the structure of your athlete’s programme and the purpose behind each session.','Explore a family training example',family],
 ['video','Coach Du demonstrations','Follow exercise guidance with demonstrations led by Coach Du.','Explore a guided workout',family],
 ['review','Progress review','Understand what is being reviewed, without invented performance claims.','Explore a sample progress view',family],
 ['people','Athlete check-in','Support feedback and readiness check-ins where available.','Explore sample check-in',family],
 ['phone','Review on the go','Review the programme on a phone, tablet or laptop.','Open the family preview',family],
 ['book','Development options','Choose a programme that fits your athlete’s needs.','Explore parent and athlete options','/private-athlete-development/']]},
 private:{cta:'Enquire about private coaching',url:'/enquire/?service=Personalised%20training%20programmes%20%26%20progression#athlete',context:'Your goals · Your development pathway',tiles:[
 ['week','My training week','Explore the structure of an individual programme.','View a sample training week',family],
 ['book','Specialist toolkits','Learn the event-specific principles that support your training.','Explore public toolkits',sample],
 ['video','Coach Du demonstrations','Review the movement guidance that supports your programme.','Explore a guided workout',family],
 ['list','Guided workouts','Move between exercises or review the whole session with Quick View.','Try the public session preview',family],
 ['print','Copy / print','Eligible programmes can provide workout sheets for review away from the screen.','View printable sample',print],
 ['review','Coaching feedback','Feedback and reviews follow the scope of your agreed plan.','Explore private coaching options','/private-athlete-development/']]},
 director:{cta:'Enquire about school development',url:'/school-services/request/?role=Sports%20director&plan=unsure',context:'Enable your coaches · Build department capability',tiles:[
 ['book','Coach resources','Equip coaches with specialist educational resources and practical teaching cues.','Explore the coaching experience',sample],
 ['people','Coach-led delivery','Support consistent group delivery without replacing your existing coaches.','Explore school development','/school-services/directors/'],
 ['list','Licence options','Compare access options for your school or department.','Compare licences','/school-services/licences/?role=Sports%20director'],
 ['review','Agreed reviews','Confirm the support and review cadence that fits your department.','Explore school development','/school-services/directors/']]}
 };
 const context=document.createElement('p');context.className='du-hub-screen-context';panel.querySelector('#du-hub-screen-title').after(context);
 const roleTabs=[...hub.querySelectorAll('[data-premium-role]')];
 function syncRole(){
   const key=roleTabs.find(t=>t.getAttribute('aria-selected')==='true')?.dataset.premiumRole||'athlete', plan=plans[key];
   if(!plan)return;
   buyer.href=plan.url;buyer.textContent=plan.cta+' ↗';
   member.classList.toggle('du-hub-director-link',key==='director');
   context.textContent=plan.context;
   function choose(index){
     const tile=plan.tiles[index];
     [...grid.querySelectorAll('button')].forEach((button,i)=>button.setAttribute('aria-pressed',String(i===index)));
     const desc=document.createElement('p');desc.textContent=tile[2];
     const link=document.createElement('a');link.href=tile[4];link.textContent=tile[3]+' ↗';
     detail.replaceChildren(desc,link);
   }
   grid.replaceChildren(...plan.tiles.map(([glyph,label],index)=>{
     const button=document.createElement('button');button.type='button';button.className='du-hub-feature';button.setAttribute('aria-pressed','false');
     const title=document.createElement('strong');title.textContent=label;
     button.innerHTML=icon(glyph);button.append(title);button.addEventListener('click',()=>choose(index));return button;
   }));
   choose(0);
 }
 roleTabs.forEach(tab=>{tab.addEventListener('click',syncRole);tab.addEventListener('keydown',event=>{if(['ArrowRight','ArrowLeft','Home','End'].includes(event.key))syncRole();});});
 syncRole();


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
