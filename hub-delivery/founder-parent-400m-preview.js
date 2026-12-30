(function(root){
'use strict';
const css=`
.du400-preview{box-sizing:border-box;max-width:760px;margin:0 auto;color:var(--hub-text,#f5f1e8);background:var(--hub-bg,#204735);border:1px solid var(--hub-line,rgba(199,162,90,.3));border-radius:16px;padding:clamp(14px,4vw,24px);font:16px/1.5 Inter,system-ui,sans-serif}
.du400-preview *{box-sizing:border-box}.du400-preview [hidden]{display:none!important}
.du400-preview h1{font:700 clamp(27px,6vw,38px)/1.15 Inter,system-ui,sans-serif;color:var(--hub-text,#f5f1e8);margin:10px 0 14px}
.du400-preview h2{font:650 20px/1.3 Inter,system-ui,sans-serif;color:var(--hub-text,#f5f1e8);margin:12px 0}
.du400-preview .du400-title{color:var(--gold-soft,#dcc38c);font-size:clamp(23px,5vw,30px)}
.du400-preview p{color:var(--hub-muted,#b4c2b7);margin:6px 0 12px;font-size:16px}
.du400-kicker{font-size:12px;letter-spacing:.04em;text-transform:uppercase;color:var(--gold-soft,#dcc38c)}
.du400-panel{border:1px solid var(--hub-line,rgba(199,162,90,.3));border-radius:13px;padding:14px;margin:16px 0}
.du400-preview button{font:inherit;cursor:pointer;color:var(--hub-muted,#b4c2b7);background:transparent;border:1px solid transparent;border-radius:10px;padding:8px 5px;min-height:42px}
.du400-preview button:focus-visible,.du400-preview summary:focus-visible{outline:2px solid var(--gold-soft,#dcc38c);outline-offset:3px}
.du400-preview button[aria-pressed=true]{background:var(--hub-panel-2,#315c47);color:var(--hub-text,#f5f1e8);border-color:var(--hub-line,rgba(199,162,90,.3));font-weight:700}
.du400-weeks,.du400-days{display:grid;gap:5px;margin:10px 0;grid-template-columns:repeat(4,minmax(0,1fr))}
.du400-days{grid-template-columns:repeat(5,minmax(0,1fr))}
.du400-days button,.du400-weeks button{min-width:0;font-size:14px}
.du400-lessons{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
.du400-lessons details{min-width:0;background:var(--hub-panel,#28513e);border:1px solid transparent;border-radius:12px;padding:13px;align-self:start}
.du400-lessons details[open]{grid-column:1/-1;border-color:var(--gold-soft,#dcc38c)}
.du400-lessons summary{cursor:pointer;font-size:17px;font-weight:600;color:var(--hub-text,#f5f1e8);overflow-wrap:anywhere;list-style:none}
.du400-lessons summary::-webkit-details-marker{display:none}
.du400-lessons summary small{display:block;font-size:13px;color:var(--hub-muted,#b4c2b7);font-weight:400;margin-top:3px}
.du400-lessons p{font-size:14px}.du400-icon{display:block;width:23px;height:23px;color:var(--gold-soft,#dcc38c);margin-bottom:7px}
.du400-muted{font-size:12px!important;color:var(--hub-muted,#b4c2b7)!important}
.du400-track{width:100%;height:auto;display:block;margin:12px 0}
.du400-preview .du400-cue{text-align:center;color:var(--gold-soft,#dcc38c);margin:8px 0 16px;font-weight:500}
@media(max-width:350px){.du400-preview{padding:10px}.du400-panel{padding:9px}.du400-lessons{gap:5px}.du400-lessons details{padding:9px}}
`;
const make=(d,tag,txt,cls)=>{const n=d.createElement(tag);if(txt!==undefined)n.textContent=txt;if(cls)n.className=cls;return n;};
const add=(parent,...nodes)=>{parent.append(...nodes);return parent;};
const button=(d,text,fn)=>{const n=make(d,'button',text);n.type='button';n.addEventListener('click',fn);return n;};
const svgNode=(d,tag,attrs)=>{const n=d.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));return n;};
function track(d){
 const svg=svgNode(d,'svg',{viewBox:'0 0 320 125',class:'du400-track',role:'img','aria-label':'Conceptual 400m running track'});
 svg.append(svgNode(d,'rect',{x:39,y:14,width:242,height:97,rx:48,fill:'var(--hub-panel,#28513e)',stroke:'var(--hub-gold,#c7a25a)','stroke-width':2}));
 for(let i=0;i<4;i++)svg.append(svgNode(d,'rect',{x:44+i*5,y:19+i*5,width:232-i*10,height:87-i*10,rx:43-i*5,fill:'none',stroke:'var(--hub-muted,#b4c2b7)','stroke-width':.8}));
 svg.append(svgNode(d,'rect',{x:64,y:39,width:192,height:47,rx:23,fill:'var(--hub-bg,#204735)'}));
 const label=svgNode(d,'text',{x:160,y:68,'text-anchor':'middle','font-size':19,fill:'var(--gold-soft,#dcc38c)','font-weight':'bold'});label.textContent='400m';svg.append(label);
 svg.append(svgNode(d,'path',{d:'M160 106 H232 M224 101 L232 106 L224 111',stroke:'var(--gold-soft,#dcc38c)','stroke-width':2.5,'stroke-linecap':'round',fill:'none'}));return svg;
}
const labels={Understand:['Learn the event','M3 5 Q8 3 12 7 Q16 3 21 5 V19 Q16 17 12 21 Q8 17 3 19Z M12 7V21'],Visualise:['See the race','M3 3H21V21H3Z M4 15l5-5 4 4 6-7'],Apply:['Train with purpose','M8 3c-5 0-5 10 0 10s5-10 0-10 M16 11c-5 0-5 10 0 10s5-10 0-10'],Competition:['Execute with composure','M5 21V3l14 3-4 5 4 4-14-3'],Develop:['Build your foundation','M3 17l6-6 4 4 8-9 M15 6h6v6'],Reflect:['Review and improve','M5 5h14v16H5z M9 5V2h6v3 M8 13l3 3 5-6']};
function icon(d,title){const svg=svgNode(d,'svg',{viewBox:'0 0 24 24',class:'du400-icon',fill:'none',stroke:'currentColor','stroke-width':1.7,'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'});svg.append(svgNode(d,'path',{d:labels[title][1]}));return svg;}
function render(d,entry,p){
 const body=make(d,'div',undefined,'du400-body');
 add(body,make(d,'span','DU AIRLINES · PERFORMANCE HUB','du400-kicker'),make(d,'h1','Hi '+p.name+' 👋🏾'),make(d,'h2','400m Programme','du400-title'),make(d,'p','Road to ZUSA 2027'));
 const training=make(d,'section',undefined,'du400-panel'),weeks=make(d,'div',undefined,'du400-weeks'),days=make(d,'div',undefined,'du400-days'),dose=make(d,'div'),future=make(d,'p');
 weeks.setAttribute('aria-label','Programme week');days.setAttribute('aria-label','Training day');
 dose.setAttribute('aria-live','polite');future.setAttribute('aria-live','polite');
 let w=0,day=0;
 const wb=[],db=[];
 function draw(){
  wb.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===w)));
  db.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===day)));
  days.hidden=w!==0;dose.hidden=w!==0;future.hidden=w===0;
  dose.replaceChildren(make(d,'h2',p.days[day].title),make(d,'p',p.days[day].prescription));
  future.textContent='Planned progression: '+p.weeks[w]+' minutes × 3 conversational runs. Future weeks require coach review; no daily prescription published.';
 }
 p.weeks.forEach((_,i)=>{const b=button(d,'W'+(i+1),()=>{w=i;draw()});wb.push(b);weeks.append(b)});
 p.days.forEach((x,i)=>{const b=button(d,x.short,()=>{day=i;draw()});b.setAttribute('aria-label',x.label);db.push(b);days.append(b)});
 add(training,make(d,'span','PHASE 01 — AEROBIC FOUNDATION','du400-kicker'),make(d,'h2','Your Training'),weeks,days,dose,future);draw();body.append(training);
 const lessons=make(d,'section'),grid=make(d,'div',undefined,'du400-lessons');
 add(lessons,make(d,'h2','Develop your 400m'),track(d),make(d,'p','Build. Establish. Commit. Finish.','du400-cue'));
 for(const title of Object.keys(labels)){
  const lesson=p.lessons.find(x=>x.title===title);
  const card=make(d,'details'),summary=make(d,'summary');add(summary,icon(d,title),make(d,'span',title),make(d,'small',labels[title][0]));card.append(summary);
  if(title==='Understand')card.append(make(d,'h2','Master the Art of the 400m'));
  lesson.lines.forEach(line=>card.append(make(d,'p',line)));grid.append(card);
 }
 add(lessons,grid);body.append(lessons);body.append(make(d,'p','Founder review · read-only · future weeks are not published.','du400-muted'));
 entry.replaceChildren(make(d,'style',css),body);
}
async function mount({main,load,isCurrent}){
 if(!main||!isCurrent()||main.querySelector('[data-du400-entry]'))return;
 const eligible=await load('eligibility');
 if(!eligible?.eligible||!isCurrent()||!main.isConnected||main.querySelector('[data-du400-entry]'))return;
 const d=main.ownerDocument,entry=make(d,'section',undefined,'du400-preview');entry.dataset.du400Entry='true';entry.setAttribute('aria-label','400m Programme review');
 // This is a presentation-only substitution after the existing server identity gate.
 // No programme records are modified; ordinary parents retain their original DOM.
 add(entry,make(d,'style',css),make(d,'p','Loading 400m Programme…'));main.replaceChildren(entry);
 try{
  const p=await load('preview');
  if(!isCurrent()||!entry.isConnected)return;
  if(!p||!Array.isArray(p.days)||p.days.length!==5||!Array.isArray(p.weeks)||p.weeks.length!==4||!Array.isArray(p.lessons)||Object.keys(labels).some(title=>!p.lessons.some(x=>x.title===title&&Array.isArray(x.lines))))throw Error('Invalid preview');
  render(d,entry,p);
 }catch{if(isCurrent()&&entry.isConnected)entry.replaceChildren(make(d,'style',css),make(d,'p','Preview unavailable. Please refresh or sign in again.'))}
}

 // Founder-only dashboard. The authenticated parent session and its HUB_STATE
 // remain unchanged: all review navigation and actions stay inside this shell.
 async function mountShared({main,load,isCurrent,normalize,standardHtml,routinesHtml,focusHtml,trainingSessions,assignedRoutines,workoutUI,review}){
  if(!main||!isCurrent()||main.querySelector('[data-founder-shared-preview]'))return;
  const eligible=review ? {eligible:true} : await load('eligibility');
  if(eligible?.eligible!==true||!isCurrent()||!main.isConnected)return;
  let data;
  try{data=review ? review.data : await load('dashboard');}catch{
   if(isCurrent()&&main.isConnected){const note=make(main.ownerDocument,'p','Founder preview unavailable. Your parent account is unchanged.','hub-note-card');main.prepend(note);}
   return;
  }
  if(!isCurrent()||!main.isConnected||main.querySelector('[data-founder-shared-preview]')||data?.readOnly!==true||data?.contentStatus!=='published'||!Array.isArray(data.programme?.sessions)||!Array.isArray(data.exercises)||!Array.isArray(data.toolkits))return;
  const d=main.ownerDocument,shell=main.closest('.hub-shell');
  const original=data; let p=data.programme;
  if(!shell||!root.DuPerformanceHub||!root.DuHubDelivery)return;
  let exercises=data.exercises.map(ex=>({...ex,coachingNote:ex.coachingCues||'',dosage:ex.defaultDosage||''}));
  let sessions=trainingSessions(p).filter(s=>s.id&&!s.locked),routines=assignedRoutines(p);
  const entry=make(d,'div');entry.dataset.founderSharedPreview='true';
  const notice=make(d,'p','Founder review · '+(data.athlete?.displayName||'Athlete')+' · published training · read-only','hub-note-card');
  const toggle=button(d,'Review volleyball architecture',async()=>{
   if(toggle.disabled)return;
   toggle.disabled=true;
   try{
    const next=data===original?await load('volleyball-layout'):original;
    if(!isCurrent()||!entry.isConnected||next?.readOnly!==true||!Array.isArray(next.programme?.sessions))return;
    data=next;p=data.programme;
    exercises=data.exercises.map(ex=>({...ex,coachingNote:ex.coachingCues||'',dosage:ex.defaultDosage||''}));
    sessions=trainingSessions(p).filter(s=>s.id&&!s.locked);routines=assignedRoutines(p);
    notice.textContent=data===original?'Founder review · '+(data.athlete?.displayName||'Athlete')+' · published training · read-only':'Founder review · Volleyball Edition · layout sample · read-only';
    toggle.textContent=data===original?'Review volleyball architecture':'Return to existing preview';
    renderDashboard();
   }catch{notice.textContent='Review unavailable. Your current preview is still open.';}
   finally{toggle.disabled=false;}
  });
  if (!review?.school) shell.dataset.athleteTheme='private';
  if (review) main.replaceChildren(entry); else main.replaceChildren(notice,toggle,entry);
  const link=(label,href)=>{const a=make(d,'a',label,'hub-button secondary');a.href=href;return a;};
  const byId=id=>p.sessions.find(s=>s.id===id&&!s.locked);
  const parentRefined=()=> (review?.role || (data===original?'private':'parent'))==='parent'&&/^volleyball$/i.test(String(p.sport||'').trim());
  const sections=s=>{
   const blocks=normalize(s,exercises,p).sections;
   if(review?.role!=='school')return blocks;
   return blocks.map(b=>({...b,items:b.items.filter(i=>!i.group || (data.formTier && i.group.toLowerCase()===data.formTier.toLowerCase()))})).filter(b=>b.items.length);
  };
  const allSections=s=>{
   const prep=root.DuHubDelivery.preparationFor(p,s);
   return [...prep.routines.flatMap(r=>sections(r)),...sections(s)];
  };
  const copyText=s=>root.DuHubDelivery.copyWorkout({athleteName:data.athlete?.displayName||'Athlete',week:p.week,session:{...s,day:sessions.includes(s)?'Day '+(sessions.indexOf(s)+1):s.day},sections:allSections(s)});
  const selectNav=href=>{
   for(const a of shell.querySelectorAll('.hub-nav a')){if(a.getAttribute('href')===href)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');}
  };
  const back=()=>link('← Back to My Week','#/hub/athlete');
  function renderDashboard(){
   selectNav('#/hub/athlete');
   const host=make(d,'div',undefined,'ph-hub'),extras=make(d,'div');
   extras.innerHTML=standardHtml+(data===original?routinesHtml:'')+focusHtml(p.weeklyObjective);
   if(data!==original){
    const routine=make(d,'section',undefined,'hub-premium-routines');
    routine.append(make(d,'h2','My Routines'),link('Open My Routines →','#/hub/routines'));
    extras.append(routine);
   }
   const links=make(d,'div',undefined,'hub-field-links');links.append(link(review?.role==='coach'?'Weekly coaching feedback':'Athlete check-in',review?.role==='coach'?'#/hub/coach-feedback':'#/hub/feedback'),link('Movement library','#/hub/library'));
   entry.replaceChildren(host,extras,links);
   root.DuPerformanceHub.mount(host,{role:review?.role || (data===original?'private':'parent'),programme:p,sessions,weeks:[{number:p.week,current:true}],metrics:review?.metrics,roster:data.roster,assessments:parentRefined()?data.athlete?.assessments:undefined,toolkits:data.toolkits,greeting:'Hi, '+(review?.label||data.athlete?.displayName||'Athlete'),canCopy:review ? review.canCopy : data===original,plyometricMovements:[]},{
    present:s=>renderWorkout(s.id,true),view:s=>renderWorkout(s.id),copyText,
    print:review?.role==='coach'?s=>{renderWorkout(s.id);root.print();}:null,
    lesson:(event,i,trigger)=>root.DuPerformanceHub.openAssignedLesson(host,data===original?event:{...event,founderLayoutSample:true},review?.role==='coach'?'coach':'athlete',i,trigger)
   });
   const intro=host.querySelector('.hub-athlete-compact-intro'),standard=extras.querySelector('.hub-premium-standard'),routine=extras.querySelector('.hub-premium-routines');
   if(review?.role==='director'){extras.remove();links.remove();}
   else {if(standard)intro.after(standard);if(routine)(standard||intro).after(routine);}
   root.DuPerformanceHub.finishSaintsCoach(host);
   if(review?.role==='school'&&!data.formTier)entry.append(make(d,'p','Training group pending. Group-specific prescriptions appear once assigned.'));
   if(parentRefined()){
    // Retain the existing read-only Founder progression navigation alongside verified results.
    host.querySelector('.ph-parent-progress')?.append(link('View full progression','#/hub/journey'));
   }
   if(data!==original&&!parentRefined()){
    const progress=make(d,'section',undefined,'duj ph-progress');
    progress.append(make(d,'h2','My Progress'),make(d,'p','Verified assessment results will appear here after Coach Du approves and publishes them. No results are included in this layout sample.'),link('View full progression','#/hub/journey'));
    (host.querySelector('.ph-coach-feedback')||intro).after(progress);
   }
  }
  function renderWorkout(id,present=false,warmupCard=null){
   const s=byId(id);if(!s)return;
   selectNav(warmupCard||routines.includes(s)?'#/hub/routines':'#/hub/athlete');
   const heading=make(d,'div',undefined,'hub-athlete-session-title');
   heading.append(make(d,'h1',warmupCard?'My Warm-Up':(sessions.includes(s)?'Day '+(sessions.indexOf(s)+1)+' · ':'')+s.title),make(d,'p',warmupCard?'Day '+(sessions.indexOf(s)+1):s.duration||''));
   const body=make(d,'section',undefined,'hub-section hub-field-session');
   const toolbar=make(d,'div',undefined,'hub-workout-toolbar');
   const status=make(d,'p',review?.athleteView?'Quick View':'Quick View · read-only');
   const copy=button(d,'Copy Workout',async()=>{try{await root.navigator.clipboard.writeText(copyText(s));status.textContent='Copied.';}catch{const area=make(d,'textarea');area.value=copyText(s);area.readOnly=true;toolbar.append(area);area.select();}});
   toolbar.append(status);if(review ? review.canCopy : data===original)toolbar.append(copy);body.append(toolbar);
   if(data!==original && !s.items?.length && !s.prescriptions?.length){
    body.append(make(d,'p','Layout sample only. No exercise prescriptions or demonstrations are published in this preview.','hub-note-card'));
    entry.replaceChildren(back(),heading,body);return;
   }
   // The founder uses the real workout components, never the active account's workout state.
   if(!workoutUI || typeof workoutUI.sheet!=='function' || typeof workoutUI.sections!=='function' || typeof workoutUI.present!=='function'){
    body.append(make(d,'p','Workout preview unavailable. Please reload.','hub-note-card'));entry.replaceChildren(back(),heading,body);return;
   }
   const blocks=workoutUI.sections(warmupCard?sections(s).filter(section=>section.title===warmupCard.sectionTitle):allSections(s));
   const role=review?.role || (data===original?'private':'parent');
   const presentButton=button(d,'Present workout',()=>{if(isCurrent()&&entry.isConnected)workoutUI.present(presentButton,{readOnly:true,role,refinedParent:parentRefined(),day:s,sections:blocks});});
   presentButton.className='hub-button secondary';presentButton.setAttribute('aria-haspopup','dialog');
   const hasPrescribed=(parentRefined()?root.DuHubDelivery.parentWorkoutParts(blocks).workout:blocks).some(b=>!/Additional movement references/i.test(b.title)&&b.items.length);
   presentButton.disabled=!hasPrescribed;toolbar.append(presentButton);
   const notes=[s.watch,s.athleteNote].filter(Boolean);
   if(parentRefined()&&notes.length){const guidance=make(d,'details',undefined,'hub-parent-guidance');guidance.append(make(d,'summary','Coach guidance'));for(const note of notes)guidance.append(make(d,'p',note));body.append(guidance);}
   else for(const note of notes)body.append(make(d,'p',note,'hub-note-card'));
   // Reuse the complete private-athlete sheet with explicit read-only context.
   // No account state, completion controls or mutation handlers are passed.
   body.insertAdjacentHTML('beforeend',workoutUI.sheet(blocks,s,role,parentRefined()));
   entry.replaceChildren(back(),heading,body);
   if(present&&hasPrescribed)presentButton.click();
  }
  function renderRoutines(){
   selectNav('#/hub/routines');entry.replaceChildren(back(),make(d,'h1',parentRefined()?'My Warm-Up':'My Routines'));
   for(const s of routines)entry.append(link(s.title,'#/hub/session/'+encodeURIComponent(s.id)));
   for(const s of sessions)for(const card of root.DuHubDelivery.routineCards(p,s)){
    if(card.kind==='inline'){
      if(parentRefined())entry.append(button(d,card.title+' · Day '+(sessions.indexOf(s)+1),()=>renderWorkout(s.id,false,card)));
      else entry.append(link(card.title+' · '+s.title,'#/hub/session/'+encodeURIComponent(s.id)));
    }
   }
   if(entry.children.length===2)entry.append(make(d,'p','No separate routines assigned. Follow the warm-up in the prescribed workouts.','hub-note-card'));
  }
  function renderLibrary(){
   selectNav('#/hub/library');entry.replaceChildren(back(),make(d,'h1','Movement library'));
   for(const ex of exercises){const card=make(d,'section',undefined,'hub-card');card.append(make(d,'h2',ex.title||ex.code));if(ex.description)card.append(make(d,'p',ex.description));const url=root.DuHubDelivery.safeVideo(ex.videoUrl,ex.videoId);if(url){const a=link('View demo',url);a.target='_blank';a.rel='noopener noreferrer';card.append(a);}entry.append(card);}
  }
  function handleRoute(href){
   if(['#/hub','#/hub/','#/hub/athlete'].includes(href))renderDashboard();
   else if(href==='#/hub/routines')renderRoutines();
   else if(href==='#/hub/library')renderLibrary();
   else if(href.startsWith('#/hub/session/')){const id=decodeURIComponent(href.slice('#/hub/session/'.length));if(byId(id))renderWorkout(id);}
   else if(href==='#/hub/feedback'||href==='#/hub/coach-feedback'||href==='#/hub/journey'){
    selectNav(href);entry.replaceChildren(back(),make(d,'h1',href.endsWith('feedback')?'Athlete check-in':'My Journey'),make(d,'p',review?.athleteView?'Feedback and completion history are unavailable in this account. No training records are changed.':'Read-only founder preview. Athlete feedback and completion history are not accessed or changed here.','hub-note-card'));
   }else return false;
   return true;
  }
  shell.addEventListener('click',event=>{
   const a=event.target.closest?.('a[href^="#/hub"]');if(!a||!isCurrent()||!entry.isConnected)return;
   // Never route a review action into the actual parent account.
   event.preventDefault();event.stopImmediatePropagation();
   if(handleRoute(a.getAttribute('href'))){const nav=shell.querySelector('.hub-nav'),menu=shell.querySelector('.hub-menu-button');if(menu?.getAttribute('aria-expanded')==='true')menu.click();entry.scrollIntoView?.({block:'start'});}
  },true);
  renderDashboard();
 }

const api={mount,render,mountShared};if(typeof module==='object'&&module.exports)module.exports=api;else root.Du400Preview=api;
})(typeof globalThis==='object'?globalThis:this);
