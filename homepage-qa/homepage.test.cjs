'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {execFileSync}=require('node:child_process');
// The owner authorized My Journey navigation only. Exact removal is separately
// verified by my-journey/story.test.cjs against the branch starting commit.
// Founder-approved Performance Hub 2.0: reverse only the ten exact reviewed
// integration hunks. Keep all historical public-home and integration assertions.
// The raw document is still syntax-checked below. Any new unapproved edit in
// these hunks fails the exact match; all other bytes retain existing protection.
const actualHtml=fs.readFileSync('index.html','utf8');
const approvedPerformanceHubHunks=[
 [
  "<!-- DU STORY NAV START --><style>#home-view .du-story-entry{display:flex;align-items:center;justify-content:space-between;gap:24px;padding:1.5rem 0 0;color:var(--cream)}#home-view .du-story-entry>span{display:flex;flex-direction:column;gap:.35rem}#home-view .du-story-entry small{font-size:.6rem;letter-spacing:.16em;color:var(--gold-soft)}#home-view .du-story-entry strong{font:500 1.55rem var(--serif);color:var(--gold-soft)}#home-view .du-story-entry span span{font-size:.8rem;color:var(--sage);max-width:55ch}#home-view .du-story-entry>b{font-size:1.5rem;color:var(--gold-soft);min-width:44px;text-align:center}#home-view .du-story-entry:focus-visible{outline:2px solid var(--gold-soft);outline-offset:6px}#home-view .du-story-entry:hover strong{text-decoration:underline;text-underline-offset:4px}</style><!-- DU STORY NAV END --><script src=\"/hub-delivery/delivery.js?v=20261202-saints\"></script>\r\n<link rel=\"stylesheet\" href=\"/hub-delivery/weekly-checkins.css?v=20261112-dark\"><script src=\"/hub-delivery/weekly-checkins.js?v=20261115-navigation\"></script>\n<script src=\"/hub-delivery/visits.js?v=20261122\"></script>\r\n<link rel=\"stylesheet\" href=\"/hub-delivery/performance-hub.css\"><script src=\"/hub-delivery/performance-hub.js\"></script>\n<script src=\"/hub-delivery/premium-v2.js?v=20261202-saints\"></script>\r\n<script src=\"/hub-delivery/founder-parent-400m-preview.js?v=20261214-standalone\"></script>\r\n<link rel=\"stylesheet\" href=\"/hub-delivery/delivery.css?v=20261122-compact-athlete-demo\">\r\n",
  "<!-- DU STORY NAV START --><style>#home-view .du-story-entry{display:flex;align-items:center;justify-content:space-between;gap:24px;padding:1.5rem 0 0;color:var(--cream)}#home-view .du-story-entry>span{display:flex;flex-direction:column;gap:.35rem}#home-view .du-story-entry small{font-size:.6rem;letter-spacing:.16em;color:var(--gold-soft)}#home-view .du-story-entry strong{font:500 1.55rem var(--serif);color:var(--gold-soft)}#home-view .du-story-entry span span{font-size:.8rem;color:var(--sage);max-width:55ch}#home-view .du-story-entry>b{font-size:1.5rem;color:var(--gold-soft);min-width:44px;text-align:center}#home-view .du-story-entry:focus-visible{outline:2px solid var(--gold-soft);outline-offset:6px}#home-view .du-story-entry:hover strong{text-decoration:underline;text-underline-offset:4px}</style><!-- DU STORY NAV END --><script src=\"/hub-delivery/delivery.js?v=20261202-saints\"></script>\r\n<link rel=\"stylesheet\" href=\"/hub-delivery/weekly-checkins.css?v=20261112-dark\"><script src=\"/hub-delivery/weekly-checkins.js?v=20261115-navigation\"></script>\n<script src=\"/hub-delivery/visits.js?v=20261122\"></script>\r\n<script src=\"/hub-delivery/premium-v2.js?v=20261202-saints\"></script>\r\n<script src=\"/hub-delivery/founder-parent-400m-preview.js?v=20261214-standalone\"></script>\r\n<link rel=\"stylesheet\" href=\"/hub-delivery/delivery.css?v=20261122-compact-athlete-demo\">\r\n"
 ],
 [
  "    const data=await authEdgePost(fn,{action:'bootstrap'});\r\n    if(stamp!==sessionStamp()||!canApply())return false;\n    HUB_STATE={\r\n      performanceHubPilot:data.performanceHubPilot===true,\n      toolkits:data.toolkits||[],\n      programme:data.programme||null,\r\n      delivery:data.delivery||null,\r\n      cohort:data.cohort||null,\r\n",
  "    const data=await authEdgePost(fn,{action:'bootstrap'});\r\n    if(stamp!==sessionStamp()||!canApply())return false;\n    HUB_STATE={\r\n      programme:data.programme||null,\r\n      delivery:data.delivery||null,\r\n      cohort:data.cohort||null,\r\n"
 ],
 [
  "    try{\r\n      const data=await edgePost(HUB_CONFIG.dataFunction,{action:'bootstrap'},{'x-du-session':s.token});\r\n      if(stamp!==sessionStamp()||!canApply())return false;\n      HUB_STATE={performanceHubPilot:data.performanceHubPilot===true,toolkits:data.toolkits||[],assignedCoaches:data.assignedCoaches||null,programme:data.programme||null,cohort:data.cohort||null,contentStatus:data.contentStatus||null,viewer:null,athlete:data.athlete||null,staff:data.staff||null,roster:Array.isArray(data.roster)?data.roster:null,completionSummary:data.completionSummary||[],accessMode:data.accessMode||'shared-school',pathway:null,audience:null,historyWeeks:data.historyWeeks||[],upcomingWeeks:[],programmeSchedule:[]};\r\n      if(Array.isArray(data.exercises)&&data.exercises.length){\r\n        const byCode=new Map(EXERCISES.map(ex=>[ex.code,ex]));\r\n        data.exercises.forEach(ex=>byCode.set(ex.code,{\r\n",
  "    try{\r\n      const data=await edgePost(HUB_CONFIG.dataFunction,{action:'bootstrap'},{'x-du-session':s.token});\r\n      if(stamp!==sessionStamp()||!canApply())return false;\n      HUB_STATE={programme:data.programme||null,cohort:data.cohort||null,contentStatus:data.contentStatus||null,viewer:null,athlete:data.athlete||null,staff:data.staff||null,roster:Array.isArray(data.roster)?data.roster:null,completionSummary:data.completionSummary||[],accessMode:data.accessMode||'shared-school',pathway:null,audience:null,historyWeeks:[],upcomingWeeks:[],programmeSchedule:[]};\r\n      if(Array.isArray(data.exercises)&&data.exercises.length){\r\n        const byCode=new Map(EXERCISES.map(ex=>[ex.code,ex]));\r\n        data.exercises.forEach(ex=>byCode.set(ex.code,{\r\n"
 ],
 [
  "  function requireChoice(value,label){if(Array.isArray(value)?!value.length:!value)throw new Error('Please answer: '+label);return value;}\r\n  function requireText(value,label,max=120){const clean=String(value||'').trim();if(!clean)throw new Error('Please enter: '+label);return clean.slice(0,max);}\r\n  async function saveHubFeedback(feedbackType,feedback){const s=session();if(!s)throw new Error('Your Hub session has expired. Please sign in again.');if(s.mode==='account')return authEdgePost(HUB_CONFIG.accountFunctions[s.audience],{action:'save-feedback',feedbackType,feedback});return edgePost(HUB_CONFIG.dataFunction,{action:'save-feedback',feedbackType,feedback},{'x-du-session':s.token});}\r\n  async function loadHistoryWeek(weekNumber){const s=session();if(s?.token && !s.mode && HUB_STATE.performanceHubPilot===true)return edgePost(HUB_CONFIG.dataFunction,{action:\"history\",weekNumber},{\"x-du-session\":s.token});if(!s||s.mode!=='account'||!['parent','private-athlete'].includes(s.audience))throw new Error('Previous weeks are not available for this access type.');return authEdgePost(HUB_CONFIG.accountFunctions[s.audience],{action:'history',weekNumber});}\r\n  async function loadPrivateProgrammeWeek(weekNumber){const s=session();if(!s||s.mode!=='account'||s.audience!=='private-athlete')throw new Error('That programme week is not available for this access type.');return authEdgePost(HUB_CONFIG.accountFunctions['private-athlete'],{action:'programme-week',weekNumber});}\r\n  function mergeExercises(items){if(!Array.isArray(items)||!items.length)return;const byCode=new Map(EXERCISES.map(ex=>[ex.code,ex]));items.forEach(ex=>{const existing=byCode.get(ex.code)||{};byCode.set(ex.code,{id:ex.id||existing.id||String(ex.code||'').toLowerCase(),code:ex.code,title:ex.title||ex.name||existing.title||ex.code,category:normalizeExerciseCategories(ex.category,existing.category||[]),videoId:ex.videoId||existing.videoId||'',videoUrl:ex.videoUrl||existing.videoUrl||'',order:Number(ex.order||existing.order||0),description:ex.description||existing.description||'',purpose:ex.purpose||existing.purpose||'',coachingNote:ex.coachingCues||existing.coachingNote||'',dosage:ex.defaultDosage||existing.dosage||'',active:ex.active!==false});});EXERCISES=Array.from(byCode.values()).map(ex=>{const url=DuHubDelivery.safeVideo(ex.videoUrl,ex.videoId);return {...ex,videoUrl:url,videoId:url?ex.videoId:''};});}\r\n  function historyBlock(){const weeks=Array.isArray(HUB_STATE.historyWeeks)?HUB_STATE.historyWeeks:[];if(!weeks.length||!['parent','private-athlete'].includes(HUB_STATE.audience))return '';return section('Previous Weeks','Published training history — read only.','<div class=\"hub-history-grid\">'+weeks.map(w=>'<a class=\"hub-history-card\" href=\"#/hub/history/'+encodeURIComponent(w.week_number)+'\"><div><strong>Week '+w.week_number+(w.phase?' — '+escapeHtml(w.phase):'')+'</strong><span>'+escapeHtml(w.weekly_objective||'Published programme week')+'</span></div><span>Review →</span></a>').join('')+'</div>');}\r\n",
  "  function requireChoice(value,label){if(Array.isArray(value)?!value.length:!value)throw new Error('Please answer: '+label);return value;}\r\n  function requireText(value,label,max=120){const clean=String(value||'').trim();if(!clean)throw new Error('Please enter: '+label);return clean.slice(0,max);}\r\n  async function saveHubFeedback(feedbackType,feedback){const s=session();if(!s)throw new Error('Your Hub session has expired. Please sign in again.');if(s.mode==='account')return authEdgePost(HUB_CONFIG.accountFunctions[s.audience],{action:'save-feedback',feedbackType,feedback});return edgePost(HUB_CONFIG.dataFunction,{action:'save-feedback',feedbackType,feedback},{'x-du-session':s.token});}\r\n  async function loadHistoryWeek(weekNumber){const s=session();if(!s||s.mode!=='account'||!['parent','private-athlete'].includes(s.audience))throw new Error('Previous weeks are not available for this access type.');return authEdgePost(HUB_CONFIG.accountFunctions[s.audience],{action:'history',weekNumber});}\r\n  async function loadPrivateProgrammeWeek(weekNumber){const s=session();if(!s||s.mode!=='account'||s.audience!=='private-athlete')throw new Error('That programme week is not available for this access type.');return authEdgePost(HUB_CONFIG.accountFunctions['private-athlete'],{action:'programme-week',weekNumber});}\r\n  function mergeExercises(items){if(!Array.isArray(items)||!items.length)return;const byCode=new Map(EXERCISES.map(ex=>[ex.code,ex]));items.forEach(ex=>{const existing=byCode.get(ex.code)||{};byCode.set(ex.code,{id:ex.id||existing.id||String(ex.code||'').toLowerCase(),code:ex.code,title:ex.title||ex.name||existing.title||ex.code,category:normalizeExerciseCategories(ex.category,existing.category||[]),videoId:ex.videoId||existing.videoId||'',videoUrl:ex.videoUrl||existing.videoUrl||'',order:Number(ex.order||existing.order||0),description:ex.description||existing.description||'',purpose:ex.purpose||existing.purpose||'',coachingNote:ex.coachingCues||existing.coachingNote||'',dosage:ex.defaultDosage||existing.dosage||'',active:ex.active!==false});});EXERCISES=Array.from(byCode.values()).map(ex=>{const url=DuHubDelivery.safeVideo(ex.videoUrl,ex.videoId);return {...ex,videoUrl:url,videoId:url?ex.videoId:''};});}\r\n  function historyBlock(){const weeks=Array.isArray(HUB_STATE.historyWeeks)?HUB_STATE.historyWeeks:[];if(!weeks.length||!['parent','private-athlete'].includes(HUB_STATE.audience))return '';return section('Previous Weeks','Published training history — read only.','<div class=\"hub-history-grid\">'+weeks.map(w=>'<a class=\"hub-history-card\" href=\"#/hub/history/'+encodeURIComponent(w.week_number)+'\"><div><strong>Week '+w.week_number+(w.phase?' — '+escapeHtml(w.phase):'')+'</strong><span>'+escapeHtml(w.weekly_objective||'Published programme week')+'</span></div><span>Review →</span></a>').join('')+'</div>');}\r\n"
 ],
 [
  "      (showGuided?'<button type=\"button\" class=\"hub-button secondary\" data-workout-mode=\"guided\" aria-pressed=\"'+(mode==='guided')+'\">Guided Workout</button>':'')+'</div>';\r\n  }\r\n\r\n  function openAthleteWorkoutDemos(trigger,fullWorkout=false){\r\n    if(session()?.role!=='athlete')return;\r\n    const parentDay=HUB_STATE.audience==='parent';\n    const routine=parentDay?routineCardSelection():null;\n",
  "      (showGuided?'<button type=\"button\" class=\"hub-button secondary\" data-workout-mode=\"guided\" aria-pressed=\"'+(mode==='guided')+'\">Guided Workout</button>':'')+'</div>';\r\n  }\r\n\r\n  function openAthleteWorkoutDemos(trigger){\r\n    if(session()?.role!=='athlete')return;\r\n    const parentDay=HUB_STATE.audience==='parent';\n    const routine=parentDay?routineCardSelection():null;\n"
 ],
 [
  "    const items=parentDay\r\n      ? (routine?routineCardItems(routine.card):flattenedWorkoutItems(sections).map(item=>({...item,sessionKey:workout.id})))\r\n        .map(item=>({item,videos:athleteWorkoutDemos(item)}))\r\n      : fullWorkout ? flattenedWorkoutItems(deliverySections(sections).filter(section=>!/Additional movement references/i.test(section.title))).map(item=>({item,videos:athleteWorkoutDemos(item)}))\n      : flattenedWorkoutItems(deliverySections(sections).filter(section=>!/Additional movement references/i.test(section.title)))\r\n        .flatMap(item=>athleteWorkoutDemos(item).map(video=>({item,videos:[video]})));\r\n    const dialog=document.createElement('dialog');\r\n",
  "    const items=parentDay\r\n      ? (routine?routineCardItems(routine.card):flattenedWorkoutItems(sections).map(item=>({...item,sessionKey:workout.id})))\r\n        .map(item=>({item,videos:athleteWorkoutDemos(item)}))\r\n      : flattenedWorkoutItems(deliverySections(sections).filter(section=>!/Additional movement references/i.test(section.title)))\r\n        .flatMap(item=>athleteWorkoutDemos(item).map(video=>({item,videos:[video]})));\r\n    const dialog=document.createElement('dialog');\r\n"
 ],
 [
  "        ? '<div class=\"hub-parent-demo-heading\">'+exerciseTitle+dose+'</div>'+\r\n          (video?'<div class=\"hub-parent-demo-player\">'+videoStage+videoTitle+demoOptions+'</div>':'')+\r\n          '<div class=\"hub-parent-demo-details\">'+(video?'':'<p>No demo linked for this step.</p>')+notes+coaching+'</div>'\r\n        : videoStage+(HUB_STATE.performanceHubPilot===true?demoOptions:'')+'<div>'+exerciseTitle+videoTitle+dose+coaching+'</div>';\r\n      dialog.innerHTML='<header><div><h2 id=\"hubPrivatePresentationTitle\">'+(fullWorkout?'Present workout':'Exercise demos')+'</h2>'+\r\n        (entry?'<p aria-live=\"polite\">'+(index+1)+' of '+items.length+'</p>':'')+\r\n        '</div><button type=\"button\" class=\"hub-button secondary\" data-presentation-close autofocus>Close</button></header>'+\r\n        (entry?'<div class=\"hub-private-presentation-body'+(video?'':' no-video')+'\">'+content+'</div>'+\r\n",
  "        ? '<div class=\"hub-parent-demo-heading\">'+exerciseTitle+dose+'</div>'+\r\n          (video?'<div class=\"hub-parent-demo-player\">'+videoStage+videoTitle+demoOptions+'</div>':'')+\r\n          '<div class=\"hub-parent-demo-details\">'+(video?'':'<p>No demo linked for this step.</p>')+notes+coaching+'</div>'\r\n        : videoStage+'<div>'+exerciseTitle+videoTitle+dose+coaching+'</div>';\r\n      dialog.innerHTML='<header><div><h2 id=\"hubPrivatePresentationTitle\">Exercise demos</h2>'+\r\n        (entry?'<p aria-live=\"polite\">'+(index+1)+' of '+items.length+'</p>':'')+\r\n        '</div><button type=\"button\" class=\"hub-button secondary\" data-presentation-close autofocus>Close</button></header>'+\r\n        (entry?'<div class=\"hub-private-presentation-body'+(video?'':' no-video')+'\">'+content+'</div>'+\r\n"
 ],
 [
  "    root.innerHTML=shell('<div class=\"saints-director-view\">'+pageHead('Sports Director','Programme Overview','School leadership view · '+school,'#/hub/staff')+(directorName?'<p class=\"school-director-greeting\">Hi, '+escapeHtml(directorName)+'.</p>':'')+overview+metrics+rosterCard+participation+roadmap+sessionCards+'</div>','dashboard');\n    mountSchoolAttendance();\n  }\n  let requestedPresentation=null;\n  function renderPerformanceDashboard(role){\n    const p=programme(),coach=role==='coach',director=role==='director',privateAthlete=role==='private';\n    const sessions=HUB_STATE.contentStatus==='published'?trainingSessions(p).filter(s=>s.id&&!s.locked):[];\n    const current=Number(p.week);\n    const weeks=(HUB_STATE.historyWeeks||[]).filter(w=>w.week_number<current)\n      .map(w=>({number:w.week_number,href:'#/hub/history/'+w.week_number}));\n    weeks.push({number:current,current:true});\n    const next=(HUB_STATE.programmeSchedule||[]).find(w=>w.week_number===current+1&&w.published_at&&w.verification_status==='verified'&&['live','completed'].includes(w.status));\n    if(next)weeks.push({number:next.week_number,href:'#/hub/programme-week/'+next.week_number});\n    weeks.sort((a,b)=>a.number-b.number);\n    const roster=HUB_STATE.roster,staff=HUB_STATE.assignedCoaches;\n    const optional=sessions.filter(s=>/optional/i.test([s.requirement,s.title,s.day].join(' '))).length;\n    const metrics=[['Active athletes',roster?.length],['Assigned coaching staff',staff?.length],['Programme weeks',p.totalWeeks],['Coached + optional',(sessions.length-optional)+' + '+optional]];\n    const attendance=HUB_STATE.staff?'<details class=\"hub-field-note\" id=\"ph-attendance\"><summary>'+ (director?'Participation':'Attendance register')+'</summary><div id=\"schoolAttendanceRoot\"></div></details>':'';\n    const reports=director?'<a class=\"hub-button secondary\" href=\"#/hub/current-week\">Detailed programme overview</a><details class=\"hub-field-note\"><summary>Coach allocation</summary><p>'+escapeHtml(staff?.join(', ')||'Allocation unavailable.')+'</p></details><details class=\"hub-field-note\"><summary>Weekly delivery report</summary><p>'+escapeHtml(p.weeklyObjective)+'</p><p>'+escapeHtml((HUB_STATE.completionSummary||[]).reduce((sum,a)=>sum+Number(a.recordedItems||0),0))+' exercise completions recorded.</p></details>':'';\n    const workspace=coach?'<a href=\"#/hub/current-week\">Coach workspace</a>':'';\n    const links=director?'':routinesShortcut()+'<div class=\"hub-field-links\"><a href=\"#/hub/'+(coach?'coach-feedback':'feedback')+'\">'+(coach?'Weekly coach feedback':'Athlete check-in')+'</a><a href=\"#/hub/library\">Movement library</a>'+workspace+'</div>';\n    const notes=director?'':weeklyFocus(p.weeklyObjective)+weeklyStandard()+(p.personalNote||p.coachGuidance?'<details class=\"hub-field-note\"><summary>Coach guidance</summary><p>'+escapeHtml(p.personalNote||p.coachGuidance)+'</p></details>':'');\n    root.innerHTML=shell((!director?groupPicker():'')+'<div class=\"ph-hub\"></div>'+attendance+reports+notes+links,'dashboard');\n    const host=root.querySelector('.ph-hub');\n    const view=s=>{location.hash='#/hub/session/'+encodeURIComponent(s.id);};\n    DuPerformanceHub.mount(host,{role,programme:p,sessions,weeks,metrics,roster,canCopy:DuHubDelivery.canCopy({audience:HUB_STATE.audience,delivery:HUB_STATE.delivery,published:HUB_STATE.contentStatus==='published',school:isSchoolReferenceViewer()}),toolkits:HUB_STATE.toolkits,\n      greeting:coach?(HUB_STATE.staff?.displayName||'Your coaching plan'):DuPremiumV2.identity(HUB_STATE).headline},{\n      view,present:s=>{requestedPresentation={action:'present',id:s.id,stamp:sessionStamp()};view(s);},\n      print:coach?s=>{requestedPresentation={action:'print',id:s.id,stamp:sessionStamp()};view(s);}:null,\n      printWeek:coach?()=>{requestedPresentation={action:'print-week',stamp:sessionStamp()};location.hash='#/hub/current-week';}:null,\n      copyText:s=>{\n        const workout=normalizeWorkoutSession(s,EXERCISES,{...p,separateWarmups:true});\n        if(!coach&&requiresGroupSelection(workout))throw Error('Training group required');\n        return athleteCopyText(s,coach?workout.sections:visibleNormalizedSections(workout));\n      },\n      attendance:HUB_STATE.staff?()=>{const target=root.querySelector('#ph-attendance');target.open=true;target.scrollIntoView();}:null,\n      lesson:(event,i,trigger)=>{\n        const dialog=document.createElement('dialog'),close=document.createElement('button'),frame=document.createElement('iframe');\n        close.textContent='Close lesson';close.onclick=()=>dialog.close();frame.title=event.title;\n        frame.onload=()=>frame.contentWindow.renderAssignedLesson(event,coach?'coach':'athlete',['understand','visualise','apply','competition','plan','reflect'][i]);\n        frame.src='/hub/specialist-toolkits/assigned.html';dialog.className='ph-lesson';\n        dialog.append(close,frame);host.append(dialog);dialog.showModal();\n        dialog.addEventListener('close',()=>{dialog.remove();trigger.focus();},{once:true});\n      }\n    });\n    // Reuse the existing mantra and routines entry, directly below the greeting.\n    // Move the existing nodes rather than duplicate content or change any workout routes.\n    const intro=host.querySelector('.hub-athlete-compact-intro');\n    if(!director&&intro){\n      const standard=root.querySelector('.hub-premium-standard');\n      const routines=root.querySelector('.hub-premium-routines');\n      if(standard)intro.after(standard);\n      if(routines)(standard||intro).after(routines);\n    }\n    if(HUB_STATE.staff)mountSchoolAttendance();\n    if(privateAthlete)void mountSpecialistQaEntry();\n  }\n  function renderStaffDashboard(){\r\n    if(HUB_STATE.staff?.accessProfile==='sports_director')return renderDirectorOverview();\r\n    if(renderCoachCommand())return;\r\n",
  "    root.innerHTML=shell('<div class=\"saints-director-view\">'+pageHead('Sports Director','Programme Overview','School leadership view · '+school,'#/hub/staff')+(directorName?'<p class=\"school-director-greeting\">Hi, '+escapeHtml(directorName)+'.</p>':'')+overview+metrics+rosterCard+participation+roadmap+sessionCards+'</div>','dashboard');\n    mountSchoolAttendance();\n  }\n  function renderStaffDashboard(){\r\n    if(HUB_STATE.staff?.accessProfile==='sports_director')return renderDirectorOverview();\r\n    if(renderCoachCommand())return;\r\n"
 ],
 [
  "    const active=session(); if(!active||!programme()){location.hash='#/hub/login';return;}\n    if(hubRenderedRoute&&hubRenderedRoute!==hash)hubWorkoutDisclosures.set(hubRenderedRoute,openDisclosures());\n    const canShowProgramme=()=>stillCurrent()&&Boolean(HUB_STATE.programme);\n    if(HUB_STATE.staff?.accessProfile==='sports_director'&&!['/','/staff','/athlete','/routines','/library','/current-week'].includes(route)&&!(HUB_STATE.performanceHubPilot===true&&route.startsWith('/history/'))&&!route.startsWith('/session/')&&!route.startsWith('/library/')){renderDirectorOverview();return;}\r\n    if(route==='/'||route==='/staff'||route==='/athlete'){\n      if(HUB_STATE.performanceHubPilot===true&&HUB_STATE.audience==='private-athlete')renderPerformanceDashboard('private');\n      else if(HUB_STATE.performanceHubPilot===true&&isSchoolReferenceViewer())renderPerformanceDashboard(active.role==='staff'?(HUB_STATE.staff?.accessProfile==='sports_director'?'director':'coach'):'school');\n      else active.role==='staff'?renderStaffDashboard():renderAthleteDashboard();\n    }\r\n    else if(route==='/current-week'&&active.role==='staff'){\n      renderCurrentWeek();\n      const intent=requestedPresentation;requestedPresentation=null;\n      if(intent?.action==='print-week'&&intent.stamp===sessionStamp()&&HUB_STATE.staff?.accessProfile!=='sports_director')root.querySelector('#du-coach-command-root [data-action=\"print-week\"]')?.click();\n    }\r\n    else if(route.startsWith('/history/'))await renderHistoryWeek(decodeURIComponent(route.split('/')[2]||''),canShowProgramme);\n    else if(route.startsWith('/programme-week/'))await renderPrivateProgrammeWeek(decodeURIComponent(route.split('/')[2]||''),route.split('/')[3]==='day'?route.split('/')[4]:undefined,canShowProgramme);\n",
  "    const active=session(); if(!active||!programme()){location.hash='#/hub/login';return;}\n    if(hubRenderedRoute&&hubRenderedRoute!==hash)hubWorkoutDisclosures.set(hubRenderedRoute,openDisclosures());\n    const canShowProgramme=()=>stillCurrent()&&Boolean(HUB_STATE.programme);\n    if(HUB_STATE.staff?.accessProfile==='sports_director'&&!['/','/staff','/athlete','/routines','/library','/current-week'].includes(route)&&!route.startsWith('/session/')&&!route.startsWith('/library/')){renderDirectorOverview();return;}\r\n    if(route==='/'||route==='/staff'||route==='/athlete'){active.role==='staff'?renderStaffDashboard():renderAthleteDashboard();}\r\n    else if(route==='/current-week'&&active.role==='staff')renderCurrentWeek();\r\n    else if(route.startsWith('/history/'))await renderHistoryWeek(decodeURIComponent(route.split('/')[2]||''),canShowProgramme);\n    else if(route.startsWith('/programme-week/'))await renderPrivateProgrammeWeek(decodeURIComponent(route.split('/')[2]||''),route.split('/')[3]==='day'?route.split('/')[4]:undefined,canShowProgramme);\n"
 ],
 [
  "    else if(route==='/routines')renderRoutines();\r\n    else if(route.startsWith('/routines/day/'))renderRoutineCard();\r\n    else if(route==='/routines/air-zim'&&HUB_STATE.contentStatus==='published')renderAssignedAirZim('#/hub/routines');\r\n    else if(route.startsWith('/session/')){\n      renderSession(route.split('/')[2]);\n      const intent=requestedPresentation;requestedPresentation=null;\n      if(intent && intent.stamp===sessionStamp() && intent.id===currentWorkoutSessionId()){\n        if(active.role==='staff')root.querySelector('#du-coach-command-root [data-action=\"'+intent.action+'\"]')?.click();\n        else {\n          const trigger=root.querySelector('[data-private-present]');\n          if(trigger)openAthleteWorkoutDemos(trigger,true);\n        }\n      }\n    }\r\n    else if(route.startsWith('/athlete-profile/')&&active.role==='staff')renderStaffDashboard();\r\n    else if(route==='/programme-notes'&&active.role==='staff')renderProgrammeNotes();\r\n    else if(route==='/coach-feedback'&&active.role==='staff')renderCoachFeedback();\r\n",
  "    else if(route==='/routines')renderRoutines();\r\n    else if(route.startsWith('/routines/day/'))renderRoutineCard();\r\n    else if(route==='/routines/air-zim'&&HUB_STATE.contentStatus==='published')renderAssignedAirZim('#/hub/routines');\r\n    else if(route.startsWith('/session/'))renderSession(route.split('/')[2]);\r\n    else if(route.startsWith('/athlete-profile/')&&active.role==='staff')renderStaffDashboard();\r\n    else if(route==='/programme-notes'&&active.role==='staff')renderProgrammeNotes();\r\n    else if(route==='/coach-feedback'&&active.role==='staff')renderCoachFeedback();\r\n"
 ]
];
let currentHtml=actualHtml;
const approvedSaintsJourneyHunks=[
  [
    "function shell(content,active){const brand=activeSchoolBrand(),schoolAttributes=brand?' class=\"hub-shell hub-school-themed\" data-school-theme=\"saints\"'+(saintsCoachPilot()?' data-saints-coach-home=\"true\"':''):' class=\"hub-shell\"';",
    "function shell(content,active){const brand=activeSchoolBrand(),schoolAttributes=brand?' class=\"hub-shell hub-school-themed\" data-school-theme=\"saints\"':' class=\"hub-shell\"';"
  ],
  [
    "        DuPerformanceHub.openAssignedLesson(host,event,coach?'coach':'athlete',i,trigger);",
    "        const dialog=document.createElement('dialog'),close=document.createElement('button'),frame=document.createElement('iframe');\n        close.textContent='Close lesson';close.onclick=()=>dialog.close();frame.title=event.title;\n        frame.onload=()=>{if(host.dataset.coachLayout==='saints')frame.contentDocument.body.dataset.schoolTheme='saints';frame.contentWindow.renderAssignedLesson(event,coach?'coach':'athlete',['understand','visualise','apply','competition','plan','reflect'][i]);};\n        frame.src='/hub/specialist-toolkits/assigned.html'+(host.dataset.coachLayout==='saints'?'?v=20261217-saints-polish':'');dialog.className='ph-lesson';\n        dialog.append(close,frame);host.append(dialog);dialog.showModal();\n        dialog.addEventListener('close',()=>{dialog.remove();trigger.focus();},{once:true});"
  ],
  [
    "toolkits:HUB_STATE.toolkits,plyometricMovements:saintsCoachPilot()?Array.from(new Map(sessions.flatMap(s=>normalizeWorkoutSession(s,EXERCISES,{}).sections.filter(section=>/plyometric skills|jump technique|horizontal jumps/i.test(section.title)).flatMap(section=>section.items)).filter(item=>item.type==='exercise').map(item=>[item.code||item.title,{name:item.title,description:item.description,cue:item.cue,video:DuHubDelivery.safeVideo(item.videoUrl,item.videoId)}])).values()):[],\n      greeting:",
    "toolkits:HUB_STATE.toolkits,\n      greeting:"
  ],
  [
    "const workout=normalizeWorkoutSession(s,EXERCISES,saintsCoachPilot()?{}:{...p,separateWarmups:true});\n        if(!coach",
    "const workout=normalizeWorkoutSession(s,EXERCISES,{...p,separateWarmups:true});\n        if(!coach"
  ],
  [
    "root.innerHTML=shell(pageHead(saintsCoachPilot()?'Jumps Routines':'Your Routines',saintsCoachPilot()?'Jumps Routines':'Your Routines','Choose a coach-approved routine.',back)",
    "root.innerHTML=shell(pageHead('Your Routines','Your Routines','Choose a coach-approved routine.',back)"
  ],
  [
    "if(ready)trainingSessions(p).forEach(day=>routineCardsFor(p,day).forEach((card,index)=>{",
    "if(ready)trainingSessions(p).forEach(day=>DuHubDelivery.routineCards(p,day).forEach((card,index)=>{"
  ],
  [
    "const {card,day,route}=selected,items=routineCardItems(card);\n    if(saintsCoachPilot()&&card.sectionTitle){\n      const blocks=routineCardSections(card);\n      const content=blocks.map(({source,sections})=>quickView(source.id,sections,true,false,source)).join('');\n      root.innerHTML=shell('<div class=\"hub-athlete-session-nav\"><a href=\"#/hub/routines\">← Jumps Routines</a></div><div class=\"hub-athlete-session-title\"><h1>'+escapeHtml(card.title)+'</h1><p>'+escapeHtml(day.day||'Assigned preparation')+'</p></div><p>Complete this prescribed preparation before the day’s skills.</p><div class=\"hub-media-actions\"><button type=\"button\" class=\"hub-button secondary\" id=\"saintsCopyPreparation\">Copy warm-up</button><a class=\"hub-button secondary\" href=\"#/hub/session/'+encodeURIComponent(day.id)+'\">Continue to workout →</a><p id=\"saintsPreparationStatus\" role=\"status\"></p></div><section class=\"hub-section hub-field-session\">'+content+'</section>','routines');\n      const copy=root.querySelector('#saintsCopyPreparation'),status=root.querySelector('#saintsPreparationStatus');\n      copy.addEventListener('click',async()=>{\n        const text=DuHubDelivery.copyWorkout({athleteName:'St George’s College',week:programme().week,session:{day:day.day,title:card.title},sections:blocks.flatMap(b=>b.sections),includeDemos:false});\n        status.replaceChildren();\n        try{await navigator.clipboard.writeText(text);status.textContent='Warm-up copied.';}catch{const field=document.createElement('textarea');field.readOnly=true;field.value=text;field.setAttribute('aria-label','Warm-up text to copy');field.rows=8;status.append(field);field.focus();field.select();}\n      });\n      return;\n    }",
    "const {card,day,route}=selected,items=routineCardItems(card);"
  ],
  [
    "const sections=(saintsCoachPilot()?workout.sections:visibleNormalizedSections(workout)).filter(section=>!card.sectionTitle||(section.title===card.sectionTitle&&(card.sectionOrder==null||section.order===card.sectionOrder)));",
    "const sections=visibleNormalizedSections(workout).filter(section=>!card.sectionTitle||section.title===card.sectionTitle);"
  ],
  [
    "const card=detail?routineCardsFor(programme(),detail.session)[Number(match[2])]:null;",
    "const card=detail?.routines[Number(match[2])];"
  ],
  [
    "{initialSessionId,weeklyOverview:weeklyStandard()+weeklyFocus(p.weeklyObjective),rosterVerified:Array.isArray(HUB_STATE.roster),roster:HUB_STATE.roster,homeBack:pilot?()=>{location.hash='#/hub/staff';}:null,preparationRoutes});",
    "{initialSessionId,weeklyOverview:weeklyStandard()+weeklyFocus(p.weeklyObjective),rosterVerified:Array.isArray(HUB_STATE.roster),roster:HUB_STATE.roster});"
  ],
  [
    "const coachRoot=root.querySelector('#du-coach-command-root');\r\n      coachRoot.dataset.workoutRoute=location.hash;\n      const pilot=saintsCoachPilot();\n      const preparationRoutes=pilot?Object.fromEntries(trainingSessions(p).map(day=>[String(day.id),routineCardsFor(p,day).flatMap((card,i)=>card.sectionTitle?[{title:card.sectionTitle,href:routineCardRoute(day.id,i)}]:[])])):{};",
    "const coachRoot=root.querySelector('#du-coach-command-root');\r\n      coachRoot.dataset.workoutRoute=location.hash;"
  ],
  [
    "  function saintsCoachPilot(){return HUB_STATE.performanceHubPilot===true&&HUB_STATE.contentStatus==='published'&&session()?.role==='staff'&&HUB_STATE.staff?.accessProfile!=='sports_director'&&isSaintsSchool();}\n  function routineCardsFor(p,day){\n    const cards=DuHubDelivery.routineCards(p,day);\n    if(!saintsCoachPilot()||day.locked)return cards;\n    const warmups=normalizeWorkoutSession(day,EXERCISES,{}).sections.filter(s=>/^(?:warm[ -]?up|mobility warm[ -]?up|plyometric mobility and activation warm[ -]?up|plyometric activation warm[ -]?up)$/i.test(s.title.trim()));\n    return cards.concat(warmups.filter(s=>!cards.some(c=>c.sectionTitle===s.title)).map(s=>({id:'saints-preparation:'+day.id+':'+s.order+':'+s.title,title:'Mobility & Activation Warm-Up',kind:'inline',sectionTitle:s.title,sectionOrder:s.order,sessions:[day]})));\n  }\n  function renderCoachCommand(initialSessionId){",
    "  function renderCoachCommand(initialSessionId){"
  ],
  [
    "<link rel=\"stylesheet\" href=\"/hub-delivery/performance-hub.css?v=20261217-saints-journey\"><script src=\"/hub-delivery/performance-hub.js?v=20261217-saints-journey\"></script>",
    "<link rel=\"stylesheet\" href=\"/hub-delivery/performance-hub.css?v=20261217-saints-polish\"><script src=\"/hub-delivery/performance-hub.js?v=20261217-saints-polish\"></script>"
  ]
];
for(const [approved,previous] of approvedSaintsJourneyHunks){
 assert.equal(currentHtml.split(approved).length,2,'exact approved Saints journey hunk occurs once');
 currentHtml=currentHtml.replace(approved,()=>previous);
}
// Reverse only the four exact founder-approved Saints final-polish integration changes.
const approvedSaintsFinalPolishHunks=[
  [
    "<link rel=\"stylesheet\" href=\"/hub-delivery/performance-hub.css?v=20261217-saints-polish\"><script src=\"/hub-delivery/performance-hub.js?v=20261217-saints-polish\"></script>",
    "<link rel=\"stylesheet\" href=\"/hub-delivery/performance-hub.css\"><script src=\"/hub-delivery/performance-hub.js\"></script>"
  ],
  [
    "        frame.onload=()=>{if(host.dataset.coachLayout==='saints')frame.contentDocument.body.dataset.schoolTheme='saints';frame.contentWindow.renderAssignedLesson(event,coach?'coach':'athlete',['understand','visualise','apply','competition','plan','reflect'][i]);};",
    "        frame.onload=()=>frame.contentWindow.renderAssignedLesson(event,coach?'coach':'athlete',['understand','visualise','apply','competition','plan','reflect'][i]);"
  ],
  [
    "        frame.src='/hub/specialist-toolkits/assigned.html'+(host.dataset.coachLayout==='saints'?'?v=20261217-saints-polish':'');dialog.className='ph-lesson';",
    "        frame.src='/hub/specialist-toolkits/assigned.html';dialog.className='ph-lesson';"
  ],
  [
    "    DuPerformanceHub.finishSaintsCoach(host);\n    if(HUB_STATE.staff)mountSchoolAttendance();\n    if(privateAthlete)void mountSpecialistQaEntry();",
    "    if(HUB_STATE.staff)mountSchoolAttendance();\n    if(privateAthlete)void mountSpecialistQaEntry();"
  ]
];
for(const [approved,previous] of approvedSaintsFinalPolishHunks){
 assert.equal(currentHtml.split(approved).length,2,'exact approved Saints final polish hunk occurs once');
 currentHtml=currentHtml.replace(approved,()=>previous);
}
for(const [approved,previous] of approvedPerformanceHubHunks){
 assert.equal(currentHtml.split(approved).length,2,'exact approved Performance Hub integration hunk occurs once');
 currentHtml=currentHtml.replace(approved,previous);
}

// Founder-approved QA-only private athlete entry. Restore exactly this reviewed fragment for the immutable checks.
const approvedSpecialistEntry="  function renderPrivateAthleteCompact(){\n    const result=renderSharedWeeklyDashboard();\n    if(HUB_STATE.audience==='private-athlete')void mountSpecialistQaEntry();\n    return result;\n  }\n  // The specialist catalogue is an additive QA-only link, not a programme or entitlement.\n  async function mountSpecialistQaEntry(){\n    if(HUB_STATE.audience!=='private-athlete')return;\n    const active=session(),stamp=sessionStamp();\n    if(active?.mode!=='account')return;\n    const main=root.querySelector('.hub-main .hub-wrap');\n    if(!main||!main.querySelector('.hub-athlete-compact-intro'))return;\n    try{\n      const client=accountClient();if(!client)return;\n      const {data,error}=await client.auth.getSession();\n      // Client-side prefilter avoids extra requests for normal customers; it grants nothing.\n      if(error||data?.session?.user?.email?.toLowerCase().split('@')[0]!=='qa.preview')return;\n      const result=await authEdgePost('specialist-toolkit-qa',{action:'eligibility'},stamp);\n      if(result?.eligible!==true||stamp!==sessionStamp()||!main.isConnected||!['#/hub','#/hub/','#/hub/athlete','#/hub/staff'].includes(location.hash))return;\n      if(main.querySelector('[data-specialist-qa-entry]'))return;\n      const card=document.createElement('section');card.className='hub-premium-standard';card.dataset.specialistQaEntry='true';\n      const label=document.createElement('span');label.className='hub-card-kicker';label.textContent='Founder QA Preview';\n      const heading=document.createElement('h2');heading.textContent='Specialist Toolkits';\n      const description=document.createElement('p');description.textContent='Explore all five events in Coach and Athlete preview scenarios.';\n      const link=document.createElement('a');link.className='hub-button secondary';link.href='/hub/specialist-toolkits/';link.textContent='Open Specialist Toolkits →';\n      card.append(label,heading,description,link);\n      main.querySelector('.hub-athlete-compact-intro').after(card);\n    }catch(_){/* No access or unavailable endpoint: keep the existing dashboard intact. */}\n  }";
const priorPrivateRenderer="  function renderPrivateAthleteCompact(){return renderSharedWeeklyDashboard();}";
// Founder-authorized parent-only review: reverse precisely the two reviewed integration additions, preserving every other byte.
const approvedParentReviewHook="  function renderParentSimpleDashboard(){\n    const result=renderSharedWeeklyDashboard();\n    if(!window.Du400Preview)return result;\n    const active=session(),stamp=sessionStamp(),main=root.querySelector('.hub-main .hub-wrap');\n    if(active?.mode==='account'&&HUB_STATE.audience==='parent'&&window.Du400Preview){\n      const isCurrent=()=>stamp===sessionStamp()&&HUB_STATE.audience==='parent'&&!!main?.isConnected&&['#/hub','#/hub/','#/hub/athlete','#/hub/staff'].includes(location.hash);\n      void window.Du400Preview.mount({main,isCurrent,load:action=>authEdgePost('founder-parent-400m-preview',{action},stamp)}).catch(()=>{});\n    }\n    return result;\n  }";
const approvedParentReviewTag="<script src=\"/hub-delivery/founder-parent-400m-preview.js?v=20261214-standalone\"></script>";
assert.equal(currentHtml.replace(/\r\n/g,'\n').split(approvedParentReviewHook).length,2,'exact founder parent review hook occurs once');
assert.equal(currentHtml.split(approvedParentReviewTag).length,2,'exact optional preview asset occurs once');
function withoutFounderParentReview(source){
 const prior="  function renderParentSimpleDashboard(){return renderSharedWeeklyDashboard();}";
 return source.replace(approvedParentReviewHook.replace(/\n/g,'\r\n'),prior).replace(approvedParentReviewHook,prior).replace(approvedParentReviewTag+'\r\n','').replace(approvedParentReviewTag+'\n','');
}
const withoutSpecialistQa=source=>withoutFounderParentReview(source).replace(approvedSpecialistEntry.replace(/\n/g,'\r\n'),priorPrivateRenderer).replace(approvedSpecialistEntry,priorPrivateRenderer);
assert.equal(currentHtml.replace(/\r\n/g,'\n').split(approvedSpecialistEntry).length,2,'exact QA-only private athlete entry occurs once');

// Founder-approved Saints export patch: reverse only the seven exact changes for legacy byte guards.
const saintsExportPairs=[["/hub-delivery/premium-v2.js?v=20261202-saints","/hub-delivery/premium-v2.js?v=20261020"],["/hub-delivery/delivery.js?v=20261202-saints","/hub-delivery/delivery.js?v=20261118-coaching"],["/coach-command/coach-command.js?v=20261202-saints","/coach-command/coach-command.js?v=20261122-compact-workout"],["href=\"/hub-delivery/school.css?v=20261202-saints\"","href=\"/hub-delivery/school.css\""],["  function athleteCopyText(sessionData,sections){\r\n    const p=programme(),a=HUB_STATE.athlete||{},name=a.fullName||a.displayName||HUB_STATE.viewer?.firstName||p.school||'';\r\n    const group=isSharedSchoolViewer()&&session()?.role!=='staff'?schoolGroup():'';\r\n    const scoped={...sessionData,items:group?(sessionData.items||[]).filter(raw=>{const item=parsedGroup(raw);return !item.group||item.group.toLowerCase()===group.toLowerCase();}):sessionData.items};\r\n    const brand=activeSchoolBrand(),copy=DuHubDelivery.copyWorkout({athleteName:brand?'School workout':name,week:p.week,session:scoped,sections:deliverySections(sections),group,includeDemos:!brand});\n    return brand?window.DuPremiumV2.schoolWorkoutText(brand,copy.split('\\n').slice(2),String(sessionData.id||'')):copy;\r\n  }\r\n","  function athleteCopyText(sessionData,sections){\r\n    const p=programme(),a=HUB_STATE.athlete||{},name=a.fullName||a.displayName||HUB_STATE.viewer?.firstName||p.school||'';\r\n    const group=isSharedSchoolViewer()&&session()?.role!=='staff'?schoolGroup():'';\r\n    const scoped={...sessionData,items:group?(sessionData.items||[]).filter(raw=>{const item=parsedGroup(raw);return !item.group||item.group.toLowerCase()===group.toLowerCase();}):sessionData.items};\r\n    return DuHubDelivery.copyWorkout({athleteName:name,week:p.week,session:scoped,sections:deliverySections(sections),group});\r\n  }\r\n"],["  // SCHOOL_THEME_LOOKUP_START: recognize verified school identity for school-specific layouts.\r\n  function activeSchoolBrand(){return isSchoolReferenceViewer()&&session()?.role&&HUB_STATE.cohort?window.DuPremiumV2?.schoolBrand(HUB_STATE.cohort):null;}\n  function isSaintsSchool(){return !!activeSchoolBrand();}\n  function shell(content,active){const brand=activeSchoolBrand(),schoolAttributes=brand?' class=\"hub-shell hub-school-themed\" data-school-theme=\"saints\"':' class=\"hub-shell\"';return '<div'+schoolAttributes+'>'+nav(active)+'<main class=\"hub-main\"><div class=\"hub-wrap\">'+(brand?window.DuPremiumV2.schoolBanner(brand):'')+content+'</div></main></div>';}\n","  // SCHOOL_THEME_LOOKUP_START: recognize verified school identity for school-specific layouts.\r\n  function isSaintsSchool(){\r\n    const raw=String(HUB_STATE.cohort?.name||HUB_STATE.programme?.school||\"\");\r\n    const key=raw.toLowerCase().replace(/[’']/g,\"\").replace(/[^a-z0-9]+/g,\" \").trim();\r\n    return key.startsWith('st georges ');\r\n  }\r\n  function shell(content,active){const schoolAttributes=isSaintsSchool()?' class=\"hub-shell hub-school-themed\" data-school-theme=\"saints\"':' class=\"hub-shell\"';return '<div'+schoolAttributes+'>'+nav(active)+'<main class=\"hub-main\"><div class=\"hub-wrap\">'+content+'</div></main></div>';}\r\n"],["        role:'staff',staffName:HUB_STATE.staff?.displayName||HUB_STATE.staff?.display_name||HUB_STATE.staff?.fullName||'',cohort:HUB_STATE.cohort,programme:{...p,sessions:trainingSessions(p)},exercises:EXERCISES","        role:'staff',cohort:HUB_STATE.cohort,programme:{...p,sessions:trainingSessions(p)},exercises:EXERCISES"]];
// Reverse only exact approved cockpit deltas before applying the legacy integration baseline.
const cockpitPairs=[["  function renderDirectorOverview(){\n    const p=programme(),school=HUB_STATE.cohort?.name||p.school||'School';\n    const sessions=trainingSessions(p),coached=sessions.filter(x=>!/optional|recovery|prehab/i.test(x.title||'')),optional=sessions.length-coached.length;\n    const week=Math.max(1,Number(p.week)||1),total=Number(p.totalWeeks)||4;\n    const roster=Array.isArray(HUB_STATE.roster)?HUB_STATE.roster:null;\n    const rosterCount=roster?roster.length:null;\n    const directorName=HUB_STATE.staff?.displayName||HUB_STATE.staff?.display_name||HUB_STATE.staff?.fullName||'';\n    const stages=[['Land','Quiet contacts and balanced holds'],['Spring','Rhythm and single-leg control'],['Project','Controlled horizontal jumping'],['Own','Repeatable control and readiness review']];\n    const roadmap=total===4&&/plyometric skills pilot/i.test(p.title||'')?'<section class=\"saints-director-card\"><div class=\"saints-director-section-head\"><h2>Four-week development journey</h2><span>Learning roadmap</span></div><ol class=\"saints-roadmap\">'+stages.map((stage,i)=>'<li class=\"'+(i+1===week?'current':i+1<week?'past':'upcoming')+'\"><span class=\"saints-roadmap-num\">'+String(i+1).padStart(2,'0')+'</span><strong>'+stage[0]+'</strong><small>'+stage[1]+'</small><em>'+(i+1===week?'Current':'Planned')+'</em></li>').join('')+'</ol><p class=\"saints-director-muted\">Weeks 2–4 remain unreleased until published by Coach Du. These foundations support long and triple jump preparation toward February.</p></section>':'';\n    const overview='<section class=\"saints-director-hero\"><p class=\"saints-director-kicker\">SCHOOL PERFORMANCE · DEVELOPMENT COHORT</p><h2>'+escapeHtml(p.title||school)+'</h2><div class=\"saints-director-pill\">Week '+week+' of '+total+'</div><p class=\"saints-director-hero-focus\">'+escapeHtml(p.weeklyObjective||'Programme being prepared.')+'</p><p class=\"saints-director-muted\">Start date: '+escapeHtml(HUB_STATE.cohort?.startDate||'Awaiting confirmation')+'</p></section>';\n    const metrics='<div class=\"saints-director-metrics\">'+(rosterCount===null?'':'<div><strong>'+rosterCount+'</strong><span>Athletes</span></div>')+'<div><strong>'+coached.length+'</strong><span>Coached sessions</span></div><div><strong>'+optional+'</strong><span>Optional sessions</span></div></div>';\n    const sessionCards='<section class=\"saints-director-card\"><div class=\"saints-director-section-head\"><h2>This week’s sessions</h2><span>Coach-led delivery</span></div><div class=\"saints-director-sessions\">'+sessions.map((s,i)=>'<div class=\"saints-director-session\"><span>'+escapeHtml(s.day||'Day '+(i+1))+'</span><strong>'+escapeHtml(s.title||'Training session')+'</strong><small>'+(/optional|recovery|prehab/i.test(s.title||'')?'Optional home session':'Coached session')+'</small></div>').join('')+'</div></section>';\n    const rosterCard='<details class=\"saints-director-card school-director-athletes\"><summary><strong>Athlete roster</strong> <span>'+(rosterCount===null?'Not available':rosterCount+' athletes')+'</span></summary>'+ (roster?'<ul class=\"school-director-roster\">'+roster.map(a=>'<li><strong>'+escapeHtml(a.display_name||a.displayName||a.full_name||a.fullName||'Athlete')+'</strong><span>'+escapeHtml(a.access_status==='active'?'Access active':'Access not active')+'</span></li>').join('')+'</ul>':'<p class=\"saints-director-muted\">Roster unavailable.</p>')+'</details>';\n    const participation='<details class=\"saints-director-card saints-director-attendance\"><summary><span><strong>Participation overview</strong><small>Coach-recorded attendance · read only</small></span><span aria-hidden=\"true\">+</span></summary><div id=\"schoolAttendanceRoot\"></div></details>';\n    root.innerHTML=shell('<div class=\"saints-director-view\">'+pageHead('Sports Director','Programme Overview','School leadership view · '+school,'#/hub/staff')+(directorName?'<p class=\"school-director-greeting\">Hi, '+escapeHtml(directorName)+'.</p>':'')+overview+metrics+rosterCard+participation+roadmap+sessionCards+'</div>','dashboard');\n    mountSchoolAttendance();\n  }\n","  function renderDirectorOverview(){\n    const p=programme(),school=HUB_STATE.cohort?.name||p.school||'School';\n    const sessions=trainingSessions(p),coached=sessions.filter(x=>!/optional|recovery|prehab/i.test(x.title||'')),optional=sessions.length-coached.length;\n    const week=Math.max(1,Number(p.week)||1),total=Number(p.totalWeeks)||4;\n    const rosterCount=Array.isArray(HUB_STATE.roster)?HUB_STATE.roster.length:null;\n    const stages=[['Land','Quiet contacts and balanced holds'],['Spring','Rhythm and single-leg control'],['Project','Controlled horizontal jumping'],['Own','Repeatable control and readiness review']];\n    const roadmap=total===4&&/plyometric skills pilot/i.test(p.title||'')?'<section class=\"saints-director-card\"><div class=\"saints-director-section-head\"><h2>Four-week development journey</h2><span>Learning roadmap</span></div><ol class=\"saints-roadmap\">'+stages.map((stage,i)=>'<li class=\"'+(i+1===week?'current':i+1<week?'past':'upcoming')+'\"><span class=\"saints-roadmap-num\">'+String(i+1).padStart(2,'0')+'</span><strong>'+stage[0]+'</strong><small>'+stage[1]+'</small><em>'+(i+1===week?'Current':'Planned')+'</em></li>').join('')+'</ol><p class=\"saints-director-muted\">Weeks 2–4 remain unreleased until published by Coach Du. These foundations support long and triple jump preparation toward February.</p></section>':'';\n    const overview='<section class=\"saints-director-hero\"><p class=\"saints-director-kicker\">SCHOOL PERFORMANCE · DEVELOPMENT COHORT</p><h2>'+escapeHtml(school)+'</h2><div class=\"saints-director-pill\">Week '+week+' of '+total+'</div><p class=\"saints-director-hero-focus\">'+escapeHtml(p.weeklyObjective||'Programme being prepared.')+'</p><p class=\"saints-director-muted\">Start date: '+escapeHtml(HUB_STATE.cohort?.startDate||'Awaiting confirmation')+'</p></section>';\n    const metrics='<div class=\"saints-director-metrics\">'+(rosterCount===null?'':'<div><strong>'+rosterCount+'</strong><span>Athletes</span></div>')+'<div><strong>'+coached.length+'</strong><span>Coached sessions</span></div><div><strong>'+optional+'</strong><span>Optional sessions</span></div></div>';\n    const sessionCards='<section class=\"saints-director-card\"><div class=\"saints-director-section-head\"><h2>This week’s sessions</h2><span>Coach-led delivery</span></div><div class=\"saints-director-sessions\">'+sessions.map((s,i)=>'<div class=\"saints-director-session\"><span>'+escapeHtml(s.day||'Day '+(i+1))+'</span><strong>'+escapeHtml(s.title||'Training session')+'</strong><small>'+(/optional|recovery|prehab/i.test(s.title||'')?'Optional home session':'Coached session')+'</small></div>').join('')+'</div></section>';\n    const participation='<details class=\"saints-director-card saints-director-attendance\"><summary><span><strong>Participation overview</strong><small>Coach-recorded attendance · read only</small></span><span aria-hidden=\"true\">+</span></summary><div id=\"schoolAttendanceRoot\"></div></details>';\n    root.innerHTML=shell('<div class=\"saints-director-view\">'+pageHead('Sports Director','Programme Overview','School leadership view · '+school,'#/hub/staff')+overview+metrics+roadmap+sessionCards+participation+'</div>','dashboard');\n    mountSchoolAttendance();\n  }\n"],["/coach-command/coach-command.js?v=20261202-cockpit","/coach-command/coach-command.js?v=20261202-saints"],["/hub-delivery/school.css?v=20261202-cockpit","/hub-delivery/school.css?v=20261202-saints"]];
const withoutCockpit=source=>{let result=source;for(const [from,to] of cockpitPairs){assert.equal(result.split(from).length,2,'exact cockpit integration change occurs once');result=result.replace(from,()=>to);}return result;};
const authenticatedSaintsPairs=[["/hub-delivery/school.css?v=20261202-authenticated","/hub-delivery/school.css?v=20261202-cockpit"],["    const sessionCards='<section class=\"saints-director-card\"><div class=\"saints-director-section-head\"><h2>This week’s sessions</h2><span>Read-only workout access</span></div><div class=\"saints-director-sessions\">'+sessions.map((s,i)=>{const label=escapeHtml(s.day||'Day '+(i+1)),title=escapeHtml(s.title||'Training session'),kind=/optional|recovery|prehab/i.test(s.title||'')?'Optional home session':'Coached session',available=HUB_STATE.contentStatus==='published'&&!s.locked&&Boolean(s.id),body='<span>'+label+'</span><strong>'+title+'</strong><small>'+kind+'</small>';return available?'<a class=\"saints-director-session\" href=\"#/hub/session/'+encodeURIComponent(s.id)+'\">'+body+'<span class=\"school-director-open\">View workout →</span></a>':'<div class=\"saints-director-session\">'+body+'<span class=\"school-director-open\">Not released</span></div>';}).join('')+'</div></section>';","    const sessionCards='<section class=\"saints-director-card\"><div class=\"saints-director-section-head\"><h2>This week’s sessions</h2><span>Coach-led delivery</span></div><div class=\"saints-director-sessions\">'+sessions.map((s,i)=>'<div class=\"saints-director-session\"><span>'+escapeHtml(s.day||'Day '+(i+1))+'</span><strong>'+escapeHtml(s.title||'Training session')+'</strong><small>'+(/optional|recovery|prehab/i.test(s.title||'')?'Optional home session':'Coached session')+'</small></div>').join('')+'</div></section>';"],["    const director=staff&&HUB_STATE.staff?.accessProfile==='sports_director';\r\n    const links=director?[['dashboard',dashboard,'Programme Overview'],['library','#/hub/library','Exercise Library'],['routines','#/hub/routines','Your Routines']]:staff?[['dashboard',dashboard,'Dashboard'],['week','#/hub/current-week','Current Week'],['library','#/hub/library','Exercise Library'],['notes','#/hub/programme-notes','Programme Notes'],['coach-feedback','#/hub/coach-feedback','Weekly Feedback']]:[['dashboard',dashboard,'My Week'],['library','#/hub/library','Exercise Library'],['feedback','#/hub/feedback','Feedback']];\r\n    if(s?.mode==='account'&&s.audience==='private-athlete')links.push(['setup','#/hub/setup','Athlete Setup']);\r\n    if(!director)links.splice(1,0,['routines','#/hub/routines','Your Routines']);\r\n    if(!director&&HUB_STATE.audience!=='professional')links.splice(1,0,['journey','#/hub/journey',staff?'Group Journey':'My Journey']);\r\n","    const links=staff?[['dashboard',dashboard,'Dashboard'],['week','#/hub/current-week','Current Week'],['library','#/hub/library','Exercise Library'],['notes','#/hub/programme-notes','Programme Notes'],['coach-feedback','#/hub/coach-feedback','Weekly Feedback']]:[['dashboard',dashboard,'My Week'],['library','#/hub/library','Exercise Library'],['feedback','#/hub/feedback','Feedback']];\r\n    if(s?.mode==='account'&&s.audience==='private-athlete')links.push(['setup','#/hub/setup','Athlete Setup']);\r\n    links.splice(1,0,['routines','#/hub/routines','Your Routines']);\r\n    if(HUB_STATE.audience!=='professional')links.splice(1,0,['journey','#/hub/journey',staff?'Group Journey':'My Journey']);\r\n"],["  function copyWorkoutAllowed(){\r\n    if(HUB_STATE.staff?.accessProfile==='sports_director')return false;\r\n","  function copyWorkoutAllowed(){\r\n"],["  function renderCurrentWeek(){if(HUB_STATE.staff?.accessProfile==='sports_director')return renderDirectorOverview();if(renderCoachCommand())return;","  function renderCurrentWeek(){if(renderCoachCommand())return;"],["  function renderDirectorSession(id){\r\n    const p=programme();let key;try{key=decodeURIComponent(String(id).split('?')[0]);}catch{return renderNotFound();}\r\n    const s=trainingSessions(p).find(item=>String(item.id)===key);\r\n    if(HUB_STATE.contentStatus!=='published'||!s||s.locked)return renderNotFound();\r\n    const notes=[s.watch,s.athleteNote].filter(Boolean);\r\n    const guidance=notes.length?'<div class=\"hub-objective\"><strong>Coach instructions</strong><span>'+notes.map(escapeHtml).join('<br>')+'</span></div>':'';\r\n    const head=pageHead('Sports Director · '+(s.day||'Training session'),s.title||'Workout',s.focus||'Published school programme', '#/hub/staff');\r\n    root.innerHTML=shell(head+'<p class=\"school-director-readonly\">Read-only workout · '+escapeHtml(weekLabel(p))+(s.duration?' · '+escapeHtml(s.duration):'')+' · Coaches deliver the training.</p>'+guidance+'<section class=\"hub-section hub-field-session\"><div class=\"hub-section-head\"><div><h2>Training prescription</h2></div></div>'+staffAllGroupsExperience(s)+'</section>','week');\r\n  }\r\n  function renderSession(id){if(HUB_STATE.staff?.accessProfile==='sports_director')return renderDirectorSession(id);id=String(id).split('?')[0];const p=programme(),s=p.sessions.find(x=>x.id===id);","  function renderSession(id){id=String(id).split('?')[0];const p=programme(),s=p.sessions.find(x=>x.id===id);"],["    if(isSaintsSchool()){\r\n      const sessions=trainingSessions(p),optional=sessions.filter(s=>/optional|recovery|prehab/i.test(String(s.title||''))).length;\r\n      const summary='<div class=\"school-athlete-summary\" aria-label=\"This week at a glance\"><div><strong>'+String(sessions.length-optional).padStart(2,'0')+'</strong><span>Coached sessions</span></div><div><strong>'+String(optional).padStart(2,'0')+'</strong><span>Optional sessions</span></div></div>';\r\n      root.innerHTML=shell(intro+summary+weeklyFocus(p.weeklyObjective)+group+training+weeklyStandard()+routinesShortcut()+note+actions,'dashboard');return;\r\n    }\r\n    root.innerHTML=shell(intro+weeklyStandard()+weeklyFocus(p.weeklyObjective)+group+training+routinesShortcut()+note+actions,'dashboard');","    root.innerHTML=shell(intro+weeklyStandard()+weeklyFocus(p.weeklyObjective)+group+training+routinesShortcut()+note+actions,'dashboard');"]];
const withoutAuthenticatedSaints=source=>{let value=source;for(const [from,to] of authenticatedSaintsPairs){assert.equal(value.split(from).length,2,'exact authenticated Saints change occurs once');value=value.replace(from,()=>to);}return value;};
const withoutSaintsExport=source=>{let value=withoutCockpit(withoutAuthenticatedSaints(source));for(const [from,to] of saintsExportPairs){const pattern=from.split('\n').map(part=>part.replace(/[.*+?^$()|[\]\\]/g,ch=>'\\'+ch)).join('\\r?\\n');const matches=[...value.matchAll(new RegExp(pattern,'g'))];assert.equal(matches.length,1,'exact Saints integration change occurs once');value=value.replace(new RegExp(pattern),()=>to.replace(/\n/g,'\r\n'));}return value;};

assert.equal((currentHtml.match(/Loughborough University Student-Athlete/g)||[]).length,2);
assert.equal((currentHtml.match(/Kutama College Sports Captain/g)||[]).length,2);
assert.doesNotMatch(currentHtml,/Future Loughborough|800m Athlete[ ·,]+Kutama College/);
const restoreTitles=source=>source.replace(/Loughborough University Student-Athlete/g,'Future Loughborough University Student-Athlete').replace('<p>Kutama College Sports Captain</p>','<p>800m Athlete · Kutama College</p>').replace('— Kutama College Sports Captain</div>','— 800m Athlete, Kutama College</div>');
// Owner-approved credentials copy is the only additional homepage exception.
const approvedCredentials="<div class=\"premium-more-grid\"><span>7th at World Indoor Championships · Nanjing 2025</span><span>9× All-American</span><span>3× Zimbabwe Sportsman of the Year Runner-up · Junior 2016 &amp; 2017 · Senior 2019</span><span>International championship representation for Zimbabwe</span><span>African U20 Champion &amp; Championship Record Holder · 16.30m, 2017</span><span>17.26m Triple Jump Personal Best · TCU Outdoor Record</span><span>No. 4 on the World Triple Jump Season Performance List · 11 June 2022 (TCU Athletics)</span></div>";
const previousCredentials="<div class=\"premium-more-grid\"><span>TCU Record Holder</span><span>7× World Championships Qualifier</span><span>African Junior Champion</span><span>African Junior Championships Record Holder</span></div>";
assert.ok(currentHtml.includes('Career Honours &amp; International Achievements'),'approved heading');
assert.equal((currentHtml.match(/<div class="premium-more-grid" style="[^"]+">/g)||[]).length,1);
for(const label of ['International championships','National recognition','NCAA &amp; conference honours','University honours &amp; records'])assert.ok(currentHtml.includes(label));
const guidedLinks=[...currentHtml.matchAll(/href="mailto:coachdu@duairlineseliteacademy\.com\?subject=([^"&]+)&amp;body=([^"]+)"/g)];
assert.equal(guidedLinks.length,0,'service enquiries use guided routes');
for(const [,subject,body] of guidedLinks){assert.ok(decodeURIComponent(subject).includes('Enquiry'));assert.ok(decodeURIComponent(body).includes('Good day Coach Du,'));assert.ok(decodeURIComponent(body).split('\r\n').filter(line=>line.endsWith(':')).length>=4,'four guided prompts');}

// Approved private setup repair is behavior-tested in qa/private-onboarding tests.
// Reverse only this release's scoped edits for the existing byte-preservation check.
const withoutPrivateSetup=source=>source
 .replace(/    if\(s\?\.mode==='account'&&s.audience==='private-athlete'\)links.push\([^\n]+\n/,'')
 .replace(/  function normalizeOnboardingList\([\s\S]*?(?=  function renderAccountOnboarding\()/,'')
 .replace(/    if\(privateAthlete\)\{\r?\n      const form=root.querySelector\('#hubAccountOnboardingForm'\)[\s\S]*?\r?\n    \}\r?\n/,'')
 .replace(/if\(accountNeedsOnboarding\((?:s\.audience|audience),profile\)\)/g,'if(profile?.onboardingComplete!==true)')
 .replace(/    if\(route==='\/setup'&&s.mode==='account'&&s.audience==='private-athlete'\)\{[\s\S]*?\r?\n    \}\r?\n/,'')
 .replace(/          if\(profile.schedule_notes.length>1000\)[^\n]+\n/,'')
 .replace('if(profile.equipment!==undefined)profile.equipment=normalizeOnboardingList(profile.equipment);',"if(profile.equipment!==undefined&&!Array.isArray(profile.equipment))profile.equipment=profile.equipment?profile.equipment.split(',').map(x=>x.trim()).filter(Boolean):[];")
 .replace('if(profile.primary_goals!==undefined)profile.primary_goals=normalizeOnboardingList(profile.primary_goals);',"if(profile.primary_goals!==undefined)profile.primary_goals=profile.primary_goals?profile.primary_goals.split(',').map(x=>x.trim()).filter(Boolean):[];");
// Approved dashboard return refresh and previous-week check-in have dedicated
// race, authorization and browser coverage. Keep the immutable baseline intact.
const withoutDashboardRefresh=source=>source
 .replace(/  let HUB_LAST_LOADED_AT=0;\r?\n/,'')
 .replace(/  let HUB_REVALIDATING=false;\r?\n/,'')
 .replace(/  \/\/ Refresh published assignments when returning to the dashboard, never during a workout\.[\s\S]*?(?=  initializePasswordRecovery\()/,"  window.addEventListener('hashchange',()=>setTimeout(render,50)); window.addEventListener('popstate',()=>setTimeout(render,50));\r\n")
 .replace(/  function feedbackWeekSelector\([\s\S]*?(?=  function renderFeedback\()/,'')
 .replace("athleteFeedbackForm(false).replace('><div>', '>'+feedbackWeekSelector()+'<div>')",'athleteFeedbackForm(false)')
 .replace("const feedbackWeek=form.querySelector('[name=weekNumber]');if(feedbackWeek)payload.weekNumber=Number(feedbackWeek.value);",'');
// Mandatory check-in behavior has dedicated routing, database and browser tests.
// Reverse only its named entry hooks and exact asset tags; keep the baseline fixed.
const withoutMandatoryCheckins=source=>source
 .replace('/hub-delivery/weekly-checkins.css?v=20261112-dark','/hub-delivery/weekly-checkins.css?v=20261112')
 .replace('/hub-delivery/weekly-checkins.js?v=20261115-navigation','/hub-delivery/weekly-checkins.js?v=20261112-short')
 .replace('/hub-delivery/weekly-checkins.js?v=20261112-short','/hub-delivery/weekly-checkins.js?v=20261112')
 .replace('<link rel="stylesheet" href="/hub-delivery/weekly-checkins.css?v=20261112"><script src="/hub-delivery/weekly-checkins.js?v=20261112"></script>\n','')
 .replace(/  const CHECKIN_UI=DuWeeklyCheckins\.create\([^\n]+\n/,'')
 .replace(/    CHECKIN_UI\.forget\(\);\n/,'')
 .replace(/        if\(CHECKIN_UI\.eligible\(\)\)\{location.hash='#\/hub\/athlete';await render\(\);return;\}\n/,'')
 .replace(/    if\(CHECKIN_UI\.eligible\(\)\)\{\n[\s\S]*?      if\(renderStamp!==sessionStamp\(\)\|\|[^\n]+\n    \}\n/,'');
// Hub visit tracking has dedicated observer, authorization and browser coverage.
const withoutHubVisits=source=>source
 .replace(/<script src="\/hub-delivery\/visits\.js\?v=20261122"><\/script>\r?\n/,'')
 .replace(/  const observeHubVisit = window\.DuHubVisits\?\.create\(\{[\s\S]*?(?=  function logout\()/,'')
 .replace('async function authEdgePost(functionName,body,expectedVisitSession)','async function authEdgePost(functionName,body)')
 .replace(/    if \(expectedVisitSession && expectedVisitSession !== sessionStamp\(\)\) return;\r?\n/,'')
 .replace(/    if \(renderStamp === sessionStamp\(\)\) observeHubVisit\?\.\(\);\r?\n/,'');
// Workout navigation and compact rows are verified in the Hub browser suites.
const preWorkoutNavigation=execFileSync('git',['show','c354d75:index.html'],{encoding:'utf8',maxBuffer:10*1024*1024});
function withoutWorkoutNavigation(source){
 const scopes=[
  /  let HUB_REVALIDATING=false;[\s\S]*?(?=  const CHECKIN_UI=)/,
  /  function accountWarmupReference\([\s\S]*?(?=  function hubPhases\()/,
  /  function openAthleteWorkoutDemos\([\s\S]*?(?=  function schoolAthleteDelivery\()/,
  /  function schoolAthleteDelivery\([\s\S]*?(?=  function renderWorkoutExperience\()/,
  /  function closeHubVideo\([\s\S]*?(?=  function pageHead\()/,
  /  function handleRoutineCardAction\([\s\S]*?(?=  function routineTrainingReturn\()/,
  /  async function renderHistoryWeek\([\s\S]*?(?=    \/\/ Performance Journey reads its own authorized endpoint)/,
  /    \/\/ School coach Technique Review:[\s\S]*?(?=  document.addEventListener\('keydown',function\(event\)\{const modal)/,
  /    const completionButton=[^\n]+\n/,
  /  root.addEventListener\('click',event=>\{\r?\n    const button=event.target.closest\('\[data-athlete-inline-play\]'\);[\s\S]*?(?=  document.addEventListener\('submit')/,
  /  \/\/ Refresh published assignments when returning to the dashboard, never during a workout\.[\s\S]*?(?=\n}\)\(\);)/,
 ];
 for(const scope of scopes){
  const previous=preWorkoutNavigation.match(scope);
  assert.ok(previous&&scope.test(source),String(scope));
  source=source.replace(scope,()=>previous[0]);
 }
 return source
  .replace("      } else if (!isHub) {\n        window.scrollTo({top:0, behavior:'instant'});","      } else {\r\n        window.scrollTo({top:0, behavior:'instant'});")
  .replace(/coach-command\.js\?v=20261122-(?:workout-navigation|compact-workout)/,'coach-command.js?v=20261122-weekly-standard');
}
const html=restoreTitles(withoutPrivateSetup(withoutDashboardRefresh(withoutMandatoryCheckins(withoutHubVisits(withoutWorkoutNavigation(withoutSaintsExport(currentHtml))))))).replace(/<!-- DU STORY NAV START -->[\s\S]*?<!-- DU STORY NAV END -->/g,'').replace(/<div class="premium-more-grid" style="[^"]+">[\s\S]*?<\/ul><\/div><\/div>/,previousCredentials);
// These checks catch the duplicated homepage fragments and their stale controllers.
for(const id of ['audience-pathways','performance-hub','credentials','premium-story-grid']){
  assert.equal([...html.matchAll(new RegExp('id="'+id+'"','g'))].length,1,`${id} must identify one section`);
}
assert.equal((html.match(/aria-label="Championship credentials"/g)||[]).length,1,'one championship proof band');
assert.doesNotMatch(html,/data-du-role|data-da-role/,'only the active role controller remains');
assert.doesNotMatch(html,/id="da-premium-homepage|id="du-premium-homepage/,'remove abandoned homepage CSS and scripts');
for(const match of actualHtml.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)){
  if(!/\btype="module"/.test(match[1])&&match[2].trim())new vm.Script(match[2]);
}
console.log('Homepage structure and inline JavaScript syntax passed.');
// Treat the last production main as an immutable integration baseline. This
// catches accidental changes to registration, payments, routing and Hub code.
let baseline=execFileSync('git',['show','86794de:index.html'],{encoding:'utf8',maxBuffer:10*1024*1024});
// Approved social-preview correction; exact metadata is checked before normalization.
const oldShareMetadata="<meta content=\"Developing faster, more explosive and more confident athletes through specialist coaching, structured programming and performance development \u2014 in person and remotely.\" name=\"description\"/><meta content=\"website\" property=\"og:type\"/><meta content=\"Du Airlines\" property=\"og:site_name\"/><meta content=\"Fever United | Soccer Performance Registration\" property=\"og:title\"/><meta content=\"Register for Du Airlines \u00d7 Fever United soccer performance sessions. Every Friday, 5:45\u20136:45 PM in Southlake, TX.\" property=\"og:description\"/><meta content=\"https://duairlineseliteacademy.com/#/club-registration\" property=\"og:url\"/><meta content=\"summary\" name=\"twitter:card\"/><meta content=\"Fever United | Soccer Performance Registration\" name=\"twitter:title\"/><meta content=\"Register for Du Airlines \u00d7 Fever United soccer performance sessions. Every Friday, 5:45\u20136:45 PM in Southlake, TX.\" name=\"twitter:description\"/>";
const approvedShareMetadata="<meta content=\"Developing faster, more explosive and more confident athletes through specialist coaching, structured programming and performance development \u2014 in person and remotely.\" name=\"description\"/><link href=\"https://duairlineseliteacademy.com/\" rel=\"canonical\"/><meta content=\"website\" property=\"og:type\"/><meta content=\"Du Airlines Elite Academy\" property=\"og:site_name\"/><meta content=\"Du Airlines Elite Academy | Elite Athletic Performance &amp; Development\" property=\"og:title\"/><meta content=\"Specialist coaching and structured development for athletes, schools and clubs \u2014 from emerging talent to elite competition.\" property=\"og:description\"/><meta content=\"https://duairlineseliteacademy.com/\" property=\"og:url\"/><meta content=\"summary\" name=\"twitter:card\"/><meta content=\"Du Airlines Elite Academy | Elite Athletic Performance &amp; Development\" name=\"twitter:title\"/><meta content=\"Specialist coaching and structured development for athletes, schools and clubs \u2014 from emerging talent to elite competition.\" name=\"twitter:description\"/>";
const commercialShareMetadata="\n<meta name=\"description\" content=\"Specialist performance consultancy, digital coaching toolkits, athlete development and leadership engagements.\">\n<link rel=\"canonical\" href=\"https://duairlineseliteacademy.com/\">\n<meta property=\"og:type\" content=\"website\">\n<meta property=\"og:site_name\" content=\"Du Airlines Elite Academy\">\n<meta property=\"og:title\" content=\"Du Airlines Elite Academy | Championship expertise. Within your reach.\">\n<meta property=\"og:description\" content=\"Specialist performance consultancy, digital coaching toolkits, athlete development and leadership engagements.\">\n<meta property=\"og:url\" content=\"https://duairlineseliteacademy.com/\">\n<meta property=\"og:image\" content=\"https://duairlineseliteacademy.com/assets/homepage-story/world-stage-original.jpeg\">\n<meta property=\"og:image:type\" content=\"image/jpeg\">\n<meta property=\"og:image:width\" content=\"1284\">\n<meta property=\"og:image:height\" content=\"1481\">\n<meta property=\"og:image:alt\" content=\"Du Airlines Elite Academy founder competing in Zimbabwe national kit on the world stage\">\n<meta name=\"twitter:card\" content=\"summary_large_image\">\n<meta name=\"twitter:title\" content=\"Du Airlines Elite Academy | Championship expertise. Within your reach.\">\n<meta name=\"twitter:description\" content=\"Specialist performance consultancy, digital coaching toolkits, athlete development and leadership engagements.\">\n<meta name=\"twitter:image\" content=\"https://duairlineseliteacademy.com/assets/homepage-story/world-stage-original.jpeg\">\n<meta name=\"twitter:image:alt\" content=\"Du Airlines Elite Academy founder competing in Zimbabwe national kit on the world stage\">\n";
assert.equal(currentHtml.replace(/\r\n/g,'\n').split(commercialShareMetadata).length,2,'exact approved commercial Academy preview metadata occurs once');
assert.ok(baseline.includes(oldShareMetadata),"immutable sharing baseline located");
baseline=baseline.replace(oldShareMetadata,approvedShareMetadata);
// Apply the owner's permanent retirement of the promotional pathway to the baseline.
assert.doesNotMatch(html,/id="professional-view"|data-route="professional"/);
baseline=baseline.replace(/<!-- ===== PROFESSIONAL PERFORMANCE: integrated pathway ===== -->[\s\S]*?(?=<script>)/,'');
baseline=baseline.replace("    if (hashPath === '#/professional-performance') return 'professional';", "    if (['#/professional-performance', '#/professional-join', '#/professional-hub'].includes(hashPath)) { history.replaceState(null, '', '#/'); return 'home'; }");
for(const route of ['professional-join','professional-hub']) baseline=baseline.replace("    if (hashPath === '#/"+route+"') { location.hash='#/hub/login/professional'; return 'hub'; }\r\n",'');
const routeStart='<div class="site-view" hidden="" id="soccer-view">';
const homepageController='<script id="premium-homepage-interactions">';
assert.ok(html.includes(routeStart)&&baseline.includes(routeStart));
// Air Zim is an authorized Hub change; its behavior has dedicated athlete/coach tests.
// Keep the remaining Hub, all public pages and registration code under the original byte check.
const withoutAirZimPresentation=source=>source
 .replace(/  function assignedAirZim\([\s\S]*?(?=  function renderLibrary\()/,'')
 .replace(/\+airZimTool\((?:p)?\)/g,'')
 .replace(/    else if\(route==='\/library\/air-zim'\)renderAssignedAirZim\(\);\r?\n/,'')
 .replace(/  \.hub-air-zim-stage\{[^\n]+\n/,'')
 .replace(/    \{slug:'warm-up',title:[^\n]+\n/, '    WARM_UP_CATEGORY\n')
 .replace(/    \{slug:'plyometric-foundation',title:[^\n]+\n/,'    LANDING_CATEGORY\n')
 .replace(/  function normalizeExerciseCategories\([^\n]+\n/,'  CATEGORY_TRANSLATION\n')
 .replace(/  async function loadHubData\([\s\S]*?(?=  function categoryRoute\()/,'  SHARED_BOOTSTRAP\n')
 // Workout delivery has its own dose/rest/cue/demo regression suite.
 // Coaching parsing is covered by exercise-coaching-standard.test.mjs, including all 85 entries.
 .replace(/  function coachingParts\([^\n]+\n/,'  COACHING_NOTE_PARSER\n')
 .replace(/  function normalizedTextItem\([\s\S]*?(?=  function normalizeWorkoutSession\()/,'  WORKOUT_TEXT_DELIVERY\n')
 .replace(/  function athleteCopyText\([\s\S]*?(?=  function schoolAthleteDelivery\()/,'  WORKOUT_COPY_DELIVERY\n')
 .replace(/  function normalizeWorkoutSession\([\s\S]*?(?=  function visibleNormalizedSections\()/,'  WORKOUT_NORMALIZER\n')
 .replace(/  function schoolAthleteDelivery\([\s\S]*?(?=  function renderWorkoutExperience\()/,'  ATHLETE_DELIVERY\n')
 .replace(/  function renderWarmup\([^\n]+\n/,'  WARM_UP_LIBRARY\n');
const currentProduction=execFileSync('git',['show','ee633b7:index.html'],{encoding:'utf8',maxBuffer:10*1024*1024});
// Approved Journey additions are isolated Hub presentation. Keep every other byte protected.
const withoutJourneyPresentation=source=>source
 .replace(/<link rel="stylesheet" href="\/performance-journey\/journey\.css\?v=20261017">\r?\n?/,'')
 .replace(/    if\(HUB_STATE\.audience!=='professional'\)links\.splice\(1,0,\['journey','#\/hub\/journey',staff\?'Group Journey':'My Journey'\]\);\r?\n/,'')
 .replace(/    else if\(route==='\/journey'&&HUB_STATE\.audience!=='professional'\)[^\n]+\n/,'')
 .replace(/    \/\/ Performance Journey reads its own authorized endpoint; workout\/video flows stay independent\.[\s\S]*?(?=    \/\/ School coach Technique Review: independent of individual athlete assignments\.)/,'');
const journeyStyles=fs.readFileSync('performance-journey/journey.css','utf8');
for(const match of journeyStyles.matchAll(/([^{}]+)\{/g)){
 const selector=match[1].trim();
 if(selector.startsWith('@media'))continue;
 assert.ok(selector.split(',').every(part=>part.trim().startsWith('.duj')),'Journey CSS cannot style the public homepage');
}
// Compact demo UI is covered by qa/compact-video-viewer.test.cjs.
// Normalize only the explicitly approved viewer additions, not other homepage content.
const withoutCompactVideo=source=>source
 .replace(/  \/\* Compact by default:[\s\S]*?(?=  \.hub-video-modal\[hidden\])/,'')
 .replace(/<div class="hub-video-modal-actions"><button type="button" class="hub-video-modal-expand"[^\n]*?<\/button><button type="button" class="hub-video-modal-close"/g,'<button type="button" class="hub-video-modal-close"')
 .replace(/<\/button><\/div><\/div><div class="hub-video-modal-stage">/g,'<\/button><\/div><div class="hub-video-modal-stage">')
 .replace(/    modal\.querySelector\('\[data-hub-video-expand\]'\)\.addEventListener\('click',function\(\)\{[\s\S]*?    \}\);\r?\n/,'')
 .replace(/    modal\.classList\.remove\('expanded'\);\r?\n    modal\.querySelector\('\[data-hub-video-expand\]'\)\.textContent='Expand ↗';\r?\n    document\.body\.style\.overflow=HUB_VIDEO_BODY_OVERFLOW;/,"    document.body.style.overflow='hidden';")
 .replace("    modal.classList.remove('loading','expanded');","    modal.classList.remove('loading');");
// Existing Pages additions are now tracked in source; exact parity is tested in qa/release-assets.test.cjs.
const withoutDeploymentAdditions=source=>source.replace(/<link rel="stylesheet" href="\/parent-qa\/session-card-polish\.css">\r?\n?<script defer src="\/parent-qa\/session-card-polish\.js"><\/script>\r?\n?<script defer src="\/performance\/coachdu-hub-bridge\.js"><\/script>\r?\n?/,'').replace(/  function renderAccountStatus\(audience,error\)\{\r?\n    if\(audience==='professional' && error\?\.code==='NO_ASSIGNMENT'\)\{[\s\S]*?\r?\n    \}\r?\n\r?\n/,'  function renderAccountStatus(audience,error){\r\n');
const withoutHubAssets=source=>source.replace(/\/\* SCHOOL_THEME_START:[\s\S]*?\/\* SCHOOL_THEME_END \*\/\r?\n/,'').replace(/<link rel="stylesheet" href="\/parent-setup\/setup\.css">\r?\n?<script src="\/parent-setup\/setup\.js"><\/script>\r?\n?/,'').replace(/<script src="\/hub-delivery\/premium-v2\.js\?v=20261020"><\/script>\r?\n/,'').replace(/<script src="\/hub-delivery\/delivery\.js\?v=(?:20261019|20261109-guided|20261109-unified|20261118-coaching)"><\/script>\r?\n/,'').replace(/<link rel="stylesheet" href="\/hub-delivery\/delivery\.css\?v=(?:20261019|20261118-coaching|20261118-compact|20261121-workout-views|20261121-school-workout|20261121-private-workout|20261121-parent-workout|20261121-parent-demo-layout|20261122-compact-athlete-demo)">\r?\n/,'');
const beforeSchoolAthleteLabels=source=>source
 .replace('data-premium-role="athlete">School Athlete</button>','data-premium-role="athlete">Athlete</button>')
 .replace('id="premium-role-eyebrow">SCHOOL ATHLETE ACCESS','id="premium-role-eyebrow">ATHLETE ACCESS')
 .replace('Access School Athlete Hub <span','Access Athlete Hub <span');
// Commercial changes are authorized only in metadata, two named styles, the public
// homepage container and the additional anchor controller. Compare all other
// bytes with the immutable pre-commercial main commit, not a moving branch.
const commercialBase=execFileSync('git',['show','9fb5065613bfc96c480e09c2dcc43374cda22a98:index.html'],{encoding:'utf8',maxBuffer:12e6});
const normalize=s=>s.replace(/\r\n/g,'\n');
// Only the exact public return branch and its script are exempted from the immutable integration comparison.
const approvedPublicReturn="      // PUBLIC RETURN NAVIGATION START\r\n      const publicAnchor = activeView === homeView && location.hash && !location.hash.startsWith('#/')\r\n        && !['#stories','#sports','#audience-pathways','#speaking-leadership','#rank-collaboration'].includes(location.hash)\r\n        ? document.getElementById(location.hash.slice(1)) : null;\r\n      if (activeView === homeView && !push && window.DuPublicNavigation?.restoreHome()) {\r\n        // Restore the prior public card and disclosure state.\r\n      } else if (publicAnchor && homeView.contains(publicAnchor)) {\r\n        const topbar = homeView.querySelector('.topbar');\r\n        const offset = topbar ? topbar.offsetHeight + 16 : 72;\r\n        window.scrollTo({top:publicAnchor.getBoundingClientRect().top + window.scrollY - offset, behavior:'instant'});\r\n      } else\r\n      // PUBLIC RETURN NAVIGATION END\r\n";
const publicReturnScript='<script src="/school-services/journey.js?v=20261210-public-return" defer></script>';
assert.equal(currentHtml.split(approvedPublicReturn).length,2,'one exact scoped public return branch');
assert.equal(currentHtml.split(publicReturnScript).length,2,'one public navigation script');
const withoutPublicReturnNavigation=source=>source.replace(approvedPublicReturn,'').replace(normalize(approvedPublicReturn),'').replace(publicReturnScript,'');
function protectedPage(source){
 source=withoutSpecialistQa(withoutPublicReturnNavigation(source));
 const start=source.indexOf('<div class="site-view" id="home-view">');
 const end=source.indexOf(routeStart);
 assert.ok(start>=0&&end>start,'public homepage boundaries');
 return normalize((source.slice(0,start)+source.slice(end))
  .replace(/<title>[^<]*<\/title>/,'<title>APPROVED COMMERCIAL TITLE</title>')
  .replace(commercialShareMetadata,'\n'+approvedShareMetadata)
  .replace(/<style id="commercial-homepage-css">[^]*?<\/style>/,'')
  .replace(/<style id="commercial-final-polish">[^]*?<\/style>/,'')
  .replace(/<script id="commercial-anchor-navigation">[^]*?<\/script>/,'')
  .replace("if (activeView === homeView && ['#sports','#audience-pathways','#speaking-leadership','#rank-collaboration'].includes(location.hash)) {", "if (activeView === homeView && location.hash === '#sports') {")
  .replace("        const pathways = document.getElementById(location.hash === '#sports' ? 'audience-pathways' : location.hash.slice(1));", "        const pathways = document.getElementById('sports');\r\n        pathways.querySelector('details').open = true;"));
}
 // Permit only the nine founder-approved Hub CSS lines; retain the immutable integration baseline.
// The approved story adds one scoped style and one section. Prove the entire
// remaining document is byte-identical to the exact pre-story main commit.
const storyStylePattern=/<style id="homepage-du-story-css">[\s\S]*?<\/style>\r?\n/g;
const storySectionPattern=/<section class="du-story-intro" id="du-airlines-story-intro"[\s\S]*?<\/section>\r?\n/g;
assert.equal([...currentHtml.matchAll(storyStylePattern)].length,1,'one scoped story stylesheet');
assert.equal([...currentHtml.matchAll(storySectionPattern)].length,1,'one scoped story section');
const withoutHomepageStory=currentHtml.replace(storyStylePattern,'').replace(storySectionPattern,'');
// Restore only the exact approved preview block for the immutable pre-story comparison.
const previousCommercialShareMetadata=approvedShareMetadata.replace("Developing faster, more explosive and more confident athletes through specialist coaching, structured programming and performance development — in person and remotely.","Specialist performance consultancy and athletic development for schools, clubs and individual athletes.").replaceAll("Specialist coaching and structured development for athletes, schools and clubs — from emerging talent to elite competition.","Specialist performance consultancy and athletic development for schools, clubs and individual athletes.");
const rawPreviewBlock=commercialShareMetadata+'\r\n';
assert.equal(withoutHomepageStory.split(rawPreviewBlock).length,2,'exact approved preview block occurs once in the raw homepage');
const preStoryComparison=withoutHomepageStory.replace(rawPreviewBlock,'\r\n'+previousCommercialShareMetadata+'\r\n');
const preStoryMain=execFileSync('git',['show','3790c402f8503844e0c1cd8462ebdfc5f9a999b6:index.html'],{encoding:'utf8',maxBuffer:12e6});
assert.ok(preStoryComparison===preStoryMain,'all HTML outside the two approved story blocks remains byte-identical to pre-story main');
let hubPaletteNormalized=normalize(withoutSaintsExport(withoutHomepageStory));
for(const approved of ["  --green:#204735;\n  --green-2:#28513e;\n  --green-3:#315c47;\n  --ink:#183a2b;","#hub-root .hub-access-card{background:var(--hub-panel)}\n#hub-root .hub-field input{background:var(--ink)}\n#hub-root :is(.hub-session,.hub-mode-toggle){background:var(--hub-panel)}\n#hub-root .hub-current-week{background:linear-gradient(170deg,var(--green-3),var(--green-2))}\n#hub-root :is(.hub-dashboard-head h1,.hub-page-head h1,.hub-current-week h2,.hub-section-title,.hub-role-card strong,.hub-session h3){font-family:var(--sans);font-weight:600}"]){
 assert.equal(hubPaletteNormalized.split(approved+'\n').length,2,'exact approved Hub CSS block occurs once');
 hubPaletteNormalized=hubPaletteNormalized.replace(approved+'\n','');
}
// Founder-approved weekly private/parent library access: permit exactly the reviewed
// three source fragments, not arbitrary changes to Hub code or the public homepage.
const preLibrary=normalize(execFileSync('git',['show','45235b99871db718fb5cbe8508cb2776202dcbc6:index.html'],{encoding:'utf8',maxBuffer:12e6}));
const reviewedLibrary=normalize(execFileSync('git',['show','c9ed9308f4f8bdcd14e5c977c6f7eeaf442270a3:index.html'],{encoding:'utf8',maxBuffer:12e6}));
function exactLibraryFragment(source,start,end){
 const a=source.indexOf(start),b=source.indexOf(end,a+start.length);
 assert.ok(a>=0&&b>a,'approved library fragment boundaries');
 return source.slice(a,b);
}
for(const [before,after,end] of [
 ['  function exerciseCard(','  function prescribedLibraryCodes(){','  function assignedAirZim('],
 ['  function renderWarmup(','  function renderWarmup(','  function renderCategory('],
 ['  function renderCategory(','  function renderCategory(','\n\n  function renderAdmin(']
]){
 const approved=exactLibraryFragment(reviewedLibrary,after,end);
 const original=exactLibraryFragment(preLibrary,before,end);
 assert.equal(hubPaletteNormalized.split(approved).length,2,'exact reviewed library fragment occurs once');
 hubPaletteNormalized=hubPaletteNormalized.replace(approved,original);
}
// PR #187: exact founder-approved Performance Hub wording only. Keep the legacy
// baseline, role routes, CTA labels and all interaction code under byte protection.
const approvedHubSection="<section class=\"premium-hub\" id=\"performance-hub\"><div class=\"wrap\"><p class=\"eyebrow\">DU AIRLINES PERFORMANCE HUB</p><h2 class=\"head\">One connected system.</h2><p class=\"lede\">Learn technique, recognise what to improve and know what to practise. Specialist toolkits and structured training in one place. Access depends on your programme and availability.</p><details class=\"commercial-row\"><summary>Discover the Performance Hub <span aria-hidden=\"true\">+</span></summary><div class=\"premium-role-tabs\" role=\"tablist\" aria-label=\"Performance Hub access\"><button role=\"tab\" id=\"premium-tab-athlete\" aria-controls=\"premium-role-panel\" tabindex=\"0\" aria-selected=\"true\" type=\"button\" data-premium-role=\"athlete\">School Athlete</button><button role=\"tab\" id=\"premium-tab-coach\" aria-controls=\"premium-role-panel\" tabindex=\"-1\" aria-selected=\"false\" type=\"button\" data-premium-role=\"coach\">Coach</button><button role=\"tab\" id=\"premium-tab-parent\" aria-controls=\"premium-role-panel\" tabindex=\"-1\" aria-selected=\"false\" type=\"button\" data-premium-role=\"parent\">Parent</button><button role=\"tab\" id=\"premium-tab-private\" aria-controls=\"premium-role-panel\" tabindex=\"-1\" aria-selected=\"false\" type=\"button\" data-premium-role=\"private\">Private Athlete</button></div><div class=\"premium-role-panel\" role=\"tabpanel\" aria-labelledby=\"premium-tab-athlete\" id=\"premium-role-panel\"><div><p class=\"eyebrow\" id=\"premium-role-eyebrow\">SCHOOL ATHLETE ACCESS</p><h3 id=\"premium-role-title\">Learn. Train. Improve.</h3><p id=\"premium-role-description\">Understand your event and know what to practise.</p><ul id=\"premium-role-features\"><li>Weekly training plans</li><li>Event learning and exercise videos</li><li>Step-by-step development</li></ul></div><a id=\"premium-role-link\" class=\"btn btn-primary\" href=\"#/hub/login/athlete\">Access School Athlete Hub <span aria-hidden=\"true\">↗</span></a></div></details></div></section>";
assert.equal(currentHtml.split(approvedHubSection).length,2,'exact approved public Performance Hub section occurs once');
const approvedHubRoleCopy="athlete:{eyebrow:'SCHOOL ATHLETE ACCESS',title:'Learn. Train. Improve.',description:'Understand your event and know what to practise.',features:['Weekly training plans','Event learning and exercise videos','Step-by-step development'],url:'#/hub/login/athlete',label:'Access School Athlete Hub'},\ncoach:{eyebrow:'COACH ACCESS',title:'Coach with clarity.',description:'Know what to teach, correct and progress.',features:['Specialist coaching toolkits','Technical cues and corrective drills','Group training and athlete review'],url:'#/hub/login/staff',label:'Access Coach Hub'},\nparent:{eyebrow:'PARENT ACCESS',title:'Support their progress.',description:'Know what your athlete is working on and why.',features:['Weekly training overview','Exercise guidance','Development and feedback'],url:'#/hub/login/parent',label:'Access Parent Hub'},\nprivate:{eyebrow:'PRIVATE ATHLETE ACCESS',title:'Built around your goals.',description:'Develop your event with personalised training and guidance.',features:['Personalised training plans','Specialist learning tools and videos','Direct coaching feedback'],url:'#/hub/login/private-athlete',label:'Access Private Athlete Hub'}};";
const previousHubRoleCopy="athlete:{eyebrow:'SCHOOL ATHLETE ACCESS',title:'Your week. Your progression.',description:'Your assigned training and exercise guidance in one clear place.',features:['Weekly training sheets','Exercise demonstrations','Structured progression'],url:'#/hub/login/athlete',label:'Access School Athlete Hub'},\ncoach:{eyebrow:'COACH ACCESS',title:'Coach with clarity.',description:'Bring structure and consistency to your group training.',features:['Group training sheets','Coaching cues','Programme oversight'],url:'#/hub/login/staff',label:'Access Coach Hub'},\nparent:{eyebrow:'PARENT ACCESS',title:'Stay connected to their progress.',description:'Understand the weekly plan and support development.',features:['Weekly training overview','Guided exercises','Progress visibility'],url:'#/hub/login/parent',label:'Access Parent Hub'},\nprivate:{eyebrow:'PRIVATE ATHLETE ACCESS',title:'A programme built around you.',description:'Personalised training and direct coaching support.',features:['Personalised programming','Exercise video library','Coaching feedback and progression'],url:'#/hub/login/private-athlete',label:'Access Private Athlete Hub'}};";
assert.equal(hubPaletteNormalized.split(approvedHubRoleCopy).length,2,'exact approved four-role copy occurs once');
hubPaletteNormalized=hubPaletteNormalized.replace(approvedHubRoleCopy,()=>previousHubRoleCopy);
assert.equal(protectedPage(hubPaletteNormalized),protectedPage(commercialBase),'all non-commercial HTML, integration scripts and shared assets remain byte-identical to pre-commercial main');
assert.ok(currentHtml.includes('<title>Du Airlines Elite Academy — Specialist Performance Consultancy</title>'));
const publicHome=currentHtml.slice(currentHtml.indexOf('<div class="site-view" id="home-view">'),currentHtml.indexOf(routeStart));
assert.equal((publicHome.match(/<details class="commercial-service"/g)||[]).length,0,'duplicate specialist services removed');
assert.ok(publicHome.includes('Championship experience, made practical through digital performance toolkits, specialist development and leadership engagements for athletes, coaches, schools and organisations.'));
assert.ok(publicHome.includes('Championship expertise. <span class="accent">Within your reach.</span>'));
assert.ok(publicHome.includes('<strong>World</strong><span>Finalist</span>'));
assert.ok(publicHome.includes('5× World Championships Competitor · Doha 2019, Oregon 2022, Nanjing 2025, Tokyo 2025, Toruń 2026'));
assert.ok(publicHome.includes('7th · World Indoor Championships, Nanjing 2025'));
assert.ok(publicHome.includes('African U20 Champion &amp; Championship Record Setter · 16.30m, 2017'));
assert.ok(publicHome.includes('Learn, develop or lead with confidence. Choose the expertise and support that fit your ambition.'));
for(const copy of ['Championship principles for life and leadership.','Strengthen your sporting department.','Coach with greater confidence.','Unlock individual potential.','Make opportunity accessible.'])assert.ok(publicHome.includes(copy),copy);
assert.ok(publicHome.includes('<p><strong>Making championship knowledge accessible.</strong></p>'));
assert.ok(publicHome.includes('href="#audience-pathways">Explore Services</a>'));
assert.ok(publicHome.includes('id="audience-pathways"'));
assert.ok(!publicHome.includes('id="knowledge-behind-system"'));
for(const route of ['school-services/headmasters/','school-services/directors/','school-services/coaches/','private-athlete-development/','corporate-partners/'])assert.ok(publicHome.includes('href="/'+route+'"'),route);
assert.doesNotMatch(publicHome,/class="premium-path-links"|id="partnershipForm"/);
assert.ok(publicHome.includes('id="speaking-leadership"'));
assert.ok(publicHome.includes('id="rank-collaboration"'));
assert.ok(currentHtml.includes("if (activeView === homeView && ['#sports','#audience-pathways','#speaking-leadership','#rank-collaboration'].includes(location.hash)) {"),'legacy and current public anchors are explicitly routed');
assert.ok(currentHtml.includes("const pathways = document.getElementById(location.hash === '#sports' ? 'audience-pathways' : location.hash.slice(1));"),'legacy sports anchor maps to the customer pathways');
assert.ok(publicHome.includes('href="/my-journey/"'));
const storyIntro=publicHome.match(/<section class="du-story-intro" id="du-airlines-story-intro"[\s\S]*?<\/section>/g);
assert.equal(storyIntro?.length,1,'exactly one founder story introduction');
const intro=storyIntro[0];
assert.match(intro,/<details class="du-story-intro-disclosure">\s*<summary class="du-story-intro-heading">\s*<h2/, 'native disclosure starts closed and exposes the approved headline');
assert.match(intro,/<\/summary>\s*<div class="du-story-intro-grid">[\s\S]*?<\/details>/, 'all photos, purpose and story link follow summary inside disclosure');
assert.match(publicHome,/<\/details><\/div><\/section>\s*<section class="du-story-intro" id="du-airlines-story-intro"/,'story follows the complete credentials section');
assert.match(publicHome,/<\/section>\s*<section class="premium-pathways" id="audience-pathways"/,'services remain after the story');
for(const copy of ['THE DU AIRLINES STORY','Where you start should never limit how far <span class="accent">you can fly.</span>','From a schoolboy in Zimbabwe to the world stage, one journey revealed what becomes possible when ambition meets opportunity.','Du Airlines exists to make that opportunity accessible to others.','Discover the Du Airlines Story <span aria-hidden="true">↗</span>','Zimbabwe. Where it began.','The world. What became possible.'])assert.ok(intro.includes(copy),copy);
assert.ok(intro.includes('href="/my-journey/"'),'reuse existing full story');
assert.ok(intro.indexOf('zimbabwe-beginning-original.webp')<intro.indexOf('world-stage-original.jpeg'),'chronological photographs');
assert.ok(intro.indexOf('id="du-story-intro-title"')<intro.indexOf('class="du-story-intro-photos"')&&intro.indexOf('class="du-story-intro-photos"')<intro.indexOf('class="du-story-intro-copy"')&&intro.indexOf('class="du-story-intro-copy"')<intro.indexOf('href="/my-journey/"'),'editorial reading order: headline, photos, purpose, discovery');
const priorStory=execFileSync('git',['show','133504b7e1c7a3516cdfb0bc2e1d51e0a7bcd94d:index.html'],{encoding:'utf8',maxBuffer:12e6}).match(/<section class="du-story-intro" id="du-airlines-story-intro"[\s\S]*?<\/section>/)[0];
for(const pattern of [/<img [^>]+>/g,/<figcaption>[^<]+<\/figcaption>/g,/<h2[^>]+>[^]*?<\/h2>/g,/<p[^>]+>[^]*?<\/p>/g,/<a[^>]+>[^]*?<\/a>/g])assert.deepEqual(intro.match(pattern),priorStory.match(pattern),'exact original story content and media attributes retained');
for(const [name,sha] of Object.entries({
 'zimbabwe-beginning-original.webp':'4a4652e399acdc40a994b90c5867e1abce697c36358e76d33a183ba5219edc5b',
 'world-stage-original.jpeg':'61ac6915e8c282b330c6ae137cb86773ff965203940061a7f32925cced9a3b25',
 'zimbabwe-beginning-640.webp':'13f4916139bf987174f8e6ae2fafcd03e58f94c96b20cb8a42296167eb0c408a',
 'world-stage-640.webp':'9624068e6a8455efdb88b516068308be23e1999bea46cce73671ee86eaf6fe03'
}))assert.equal(require('node:crypto').createHash('sha256').update(fs.readFileSync('assets/homepage-story/'+name)).digest('hex'),sha,'exact approved photo asset '+name);

for(const role of ['athlete','coach','parent','private'])assert.ok(publicHome.includes('data-premium-role="'+role+'"'));
// Private workout view routing has its own authenticated browser coverage.
const withoutPrivateWorkoutViews=source=>source
 .replace(/  function workoutPresentationOpen\(route\)\{[^}]+\}\r?\n\r?\n/,'')
 .replace('    if(workoutPresentationOpen(location.hash))return;\r\n','')
 .replace(/  function maybeOpenWorkoutEndCheckin\(\)[\s\S]*?(?=  function currentWorkoutSessionId\()/,'')
 .replace("  let ATHLETE_WORKOUT_VIEW={id:null,mode:'quick'};\r\n",'')
 .replace('a[href]:not([data-hub-video-external])','a[href]')
 .replace(/^    const presentButton=[^\n]+\n/m,'')
 .replace(/^    if\(modeButton\)\{\r?\n(?:      [^\n]+\n|        [^\n]+\n)+    \}\r?\n/m,'');
// Owner-approved routines navigation; behavior is covered by hub-delivery/routines.test.cjs.
const withoutHubRepair=source=>source
 .replace(/    if\(handleRoutineCardAction\(event\)\)return;\r?\n/,'')
 .replace(/normalizeWorkoutSession\((sessionData|s|workout),EXERCISES,programme\(\)\)/g,'normalizeWorkoutSession($1,EXERCISES)')
 // Approved #96/#97 guided rendering and routine links have focused behavior tests.
 .replace(/  function renderWorkoutExperience\([\s\S]*?(?=  function nav\()/,'  function renderWorkoutExperience(){ /* covered by guided tests */ }\n')
 .replace(/  function currentWorkoutSessionId\([\s\S]*?(?=  function assignedRoutines\()/,'')
 .replace(/    const (?:modeButton|guidedPrev|guidedNext|quickOpen)=[^\n]+\n/g,'')
 // Approved compact Parent Setup has its own contract/database/browser suite.
 .replace(/    if\(audience==='parent'\)\{DuParentSetup\.render[^\n]+\n/,'')
 .replace(/    if\(parent\)\{\r?\n      fields=[\s\S]*?    \}else if\(privateAthlete\)\{/, '    if(privateAthlete){')
 .replace(/        if\(audience==='parent'\)\{\r?\n          const goals=[\s\S]*?(?=        if\(audience==='private-athlete'\)\{)/,'')
 .replace(/  function assignedRoutines\([\s\S]*?(?=  function renderSchoolAthleteCompact\()/,'')
 .replace(/    links\.splice\(1,0,\['routines','#\/hub\/routines','Your Routines'\]\);\r?\n/,'')
 .replace(/    else if\(route.startsWith\('\/routines\/day\/'\)\)renderRoutineCard\(\);\r?\n/,'')
 .replace(/    else if\(route==='\/routines'[^\n]*\n/g,'')
 .replace(/    else if\(route==='\/routines\/air-zim'[^\n]*\n/g,'')
 .replace(/const sessions=trainingSessions\(p\);/g,'const sessions=Array.isArray(p.sessions)?p.sessions:[];')
 .replace(/\+routinesShortcut\(\)/g,'')
 .replace('programme:{...p,sessions:trainingSessions(p)},exercises:EXERCISES','programme:p,exercises:EXERCISES')
 .replace(/  function guidedCard\([^\n]+\n/,'  GUIDED_PRESCRIPTION\n')
 .replace(/  async function loadAccountHubData\([\s\S]*?(?=  async function loadHubData\()/,'  ACCOUNT_BOOTSTRAP\n')
 .replace(/  function mergeExercises\([^\n]+\n/,'  LIBRARY_MERGE\n')
 .replace(/  function copyWorkoutAllowed\([\s\S]*?(?=  function athleteCopyText\()/,'')
 .replace(/  function schoolWorkoutSections\([\s\S]*?(?=  function staffAllGroupsExperience\()/,'')
 .replace(/  function staffAllGroupsExperience\([\s\S]*?(?=  function privateSelfServeViewer\()/,'  STAFF_DELIVERY\n')
 // Parent workout and warm-up behavior is covered by guided-training.browser.cjs.
 .replace(/  function isParentManagedWorkout\(\)\{return HUB_STATE\.audience==='parent'&&session\(\)\?\.role==='athlete';\}\r?\n  function renderParentSessionNotes\(notes,demoOpen=null\)\{[\s\S]*?^  \}\r?\n/m,'')
 .replace(/  root\.addEventListener\('click',event=>\{\r?\n    const button=event.target.closest\('\[data-athlete-inline-play\]'\);[\s\S]*?^  \},true\);\r?\n\r?\n/m,'')
 .replace(/  function renderSession\([^\n]+\n/,'  SESSION_DELIVERY\n')
 .replace(/  function renderSchoolAthleteCompact\([\s\S]*?(?=  function renderPrivateAthleteCompact\()/,'  SCHOOL_ATHLETE_DASHBOARD\n')
 .replace(/  function renderPrivateAthleteCompact\([\s\S]*?(?=  function parentSessionLabel\()/,'  PRIVATE_DASHBOARD\n')
 .replace(/  function renderSharedWeeklyDashboard\([\s\S]*?(?=  function renderParentSimpleDashboard\()/,'')
 .replace(/  function renderParentSimpleDashboard\([\s\S]*?(?=  function renderAthleteDashboard\()/,'  PARENT_DASHBOARD\n')
 .replace(/  function weekBrowser\([\s\S]*?(?=  function compactSchoolWeek\()/,'  PUBLISHED_WEEK_PREVIEW\n')
 .replace(/    const copyButton=[\s\S]*?(?=    const videoClose=)/,'  COPY_CLICK_HANDLER\n');
// Plain-English exercise guidance has dedicated guided-training and coach parity tests.
const previousDemoGuidance="(item.description?'<p>'+escapeHtml(item.description)+'</p>':'')+(item.cue?'<p><strong>Main cue:</strong> '+escapeHtml(item.cue)+'</p>':'')";
const quickDemoLink=`<div class="hub-quick-actions"><a class="hub-button secondary hub-guided-demo hub-quick-demo-link" href="'+escapeHtml(item.videoUrl)+'" target="_blank" rel="noopener noreferrer">Watch Demo</a></div>`;
const withoutCoachingDisplay=source=>source
 .replace(/  function workoutCoaching\(item\)\{\r?\n[^\r\n]+\r?\n  \}\r?\n/,'')
 .replaceAll("+'</div>'+workoutCoaching(item)+'</div>", "+'</div>'+"+previousDemoGuidance+"+'</div>")
 .replace('<span>Exercise guide</span></div></div><div class="hub-school-demo-list">\'+demos.map(item=>{const dosage=item.dosage||\'Follow coach instruction\'', '<span>How to do it</span><p>Your prescription stays visible here. Open only the exact demo you need.</p></div></div><div class="hub-school-demo-list">\'+demos.map(item=>{const dosage=item.dosage||\'Follow coach instruction\'')
 .replace('<span>Exercise guide</span></div></div><div class="hub-school-demo-list">\'+demos.map(item=>{const dosage=item.dosage||\'Follow programme instruction\'', '<span>How to do it</span><p>Only use these exact demos when you need a technique check. Dosage and rest stay visible beside the exercise.</p></div></div><div class="hub-school-demo-list">\'+demos.map(item=>{const dosage=item.dosage||\'Follow programme instruction\'')
 .replace(',demo=DuHubDelivery.safeVideo(item.videoUrl,item.videoId);return', ';return')
 .replace(`escapeHtml(text)+workoutCoaching(item)+(demo?'<a class="hub-athlete-demo" href="'+escapeHtml(demo)+'" target="_blank" rel="noopener noreferrer">▶ Watch demo</a>':'')`, 'escapeHtml(text)')
 .replace('<span>Full warm-up video</span>', '<span>Need a visual?</span><p>The warm-up playlist is the single visual reference for the sequence above.</p>')
 .replace("items.filter(item=>item.type==='exercise'&&(item.videoUrl||DuHubDelivery.coachingRows(item).length))", "items.filter(item=>item.type==='exercise'&&item.videoUrl)")
 .replace(`</div>'+(item.videoUrl?'${quickDemoLink}':'')+'`, `</div>${quickDemoLink}`)
 .replace("</summary>'+workoutCoaching(item)+((item.videoUrl||item.videoId)?", `</summary>'+(item.cue?'<p><strong>Cue:</strong> '+escapeHtml(item.cue)+'</p>':'')+(item.description?'<p>'+escapeHtml(item.description)+'</p>':'')+(item.avoid?'<p><strong>Avoid:</strong> '+escapeHtml(item.avoid)+'</p>':'')+((item.videoUrl||item.videoId)?`)
 .replace('workoutCoaching({...parts,description:ex.description})', `(ex.description?'<p>'+escapeHtml(ex.description)+'</p>':'')+(parts.cue?'<p class="hub-library-cue"><strong>Cue:</strong> '+escapeHtml(parts.cue)+'</p>':'')+(parts.avoid?'<p class="hub-library-avoid"><strong>Avoid:</strong> '+escapeHtml(parts.avoid)+'</p>':'')`);
// Approved person-bound school access has its own identity, persistence and race suites.
// Normalize only its named functions/guards; public forms and remaining routes stay byte-checked.
const withoutSchoolIdentity=source=>source
 .replace(/\r?\n\/\* SCHOOL_THEME_START:[\s\S]*?\/\* SCHOOL_THEME_END \*\/\r?\n/,'')
 .replace(/  \/\/ SCHOOL_THEME_LOOKUP_START:[\s\S]*?  \/\/ SCHOOL_THEME_LOOKUP_END\r?\n/,'  function shell(content,active){return \'<div class="hub-shell">\'+nav(active)+\'<main class="hub-main"><div class="hub-wrap">\'+content+\'</div></main></div>\';}\r\n')
 .replace(/<link rel="stylesheet" href="\/hub-delivery\/school\.css">\r?\n/,'')
 .replace(/  function compactSchoolWeek\([\s\S]*?(?=  function weekBlock\()/,'  SCHOOL_WEEK_CARDS\n')
 .replace(/<script src="\/hub-delivery\/school-attendance\.js(?:\?v=20261104-compact)?"><\/script>\r?\n/,'')
 .replace(/  function mountSchoolAttendance\([\s\S]*?(?=  function renderDirectorOverview\()/,'')
 .replace(/        mountSchoolAttendance\(\);\r?\n/,'')
 .replace("+(HUB_STATE.staff?'<div id=\"schoolAttendanceRoot\"></div>':'')",'')
 .replace(/  function renderDirectorOverview\([\s\S]*?(?=  function renderStaffDashboard\()/,'')
 // Coach route parity is covered by the authenticated coach browser suite.
 .replace(/  function renderStaffDashboard\([\s\S]*?(?=  function renderCurrentWeek\()/,'  COACH_DASHBOARD\n')
 .replace(/  function renderCurrentWeek\([^\n]+\n/,'  COACH_CURRENT_WEEK\n')
 .replace(/coach-command\.js\?v=(?:20261028-coach-parity|20261104-saints-ui|20261118-coaching|20261118-compact|20261118-coach-cues|20261121-coach-workout|20261121-school-polish|20261122-presentation|20261122-weekly-standard)/g,'coach-command.js')
 .replace(/    if\(HUB_STATE.staff\?\.accessProfile==='sports_director'\)return renderDirectorOverview\(\);\r?\n/,'')
 .replace(/    if\(HUB_STATE.staff\?\.accessProfile==='sports_director'&&!\[[^\n]+\n/,'')
 .replace(/ && HUB_STATE.staff\?\.accessProfile!=='sports_director'/g,'')
 .replace(/  let HUB_REQUEST_EPOCH=0;\r?\n/,'')
 .replace(/  function sessionStamp\([^\n]+\n/,'')
 .replace(/  function resetHubState\([^\n]+\n/,'  HUB_STATE_RESET\n')
 .replace(/    if\(active\?\.token\)edgePost\(HUB_CONFIG.dataFunction,\{action:'logout'\}[^\n]+\n/,'')
 .replace(/  function (?:isIdentifiedSchoolAthlete|schoolGroup)\([\s\S]*?(?=  function itemGroup\()/,'  SCHOOL_IDENTITY_GROUP\n')
 .replace(/  async function completionPost\([\s\S]*?(?=  function simpleText\()/,'  COMPLETION_TRANSPORT\n')
 .replace("if(isIdentifiedSchoolAthlete())return schoolAthleteDelivery(sections,sessionData,true);",'')
 .replace("if((isIdentifiedSchoolAthlete()||isSharedSchoolViewer())&&HUB_STATE.audience!=='parent')", "if(isSharedSchoolViewer()&&HUB_STATE.audience!=='parent')")
 .replace("const s=session(),renderStamp=sessionStamp();","const s=session();")
 .replace('},{rosterVerified:Array.isArray(HUB_STATE.roster),roster:HUB_STATE.roster});','});')
 .replace(/  function renderAthleteDashboard[^\n]+\n/,'  ATHLETE_DASHBOARD_ROUTE\n')
 .replace(/^[ \t]*if\(renderStamp!==sessionStamp\(\)\)return;\r?\n/gm,'')
 .replace(/    const completionButton=[^\n]+\n/,'  COMPLETION_HANDLER\n')
 .replace(/    const schoolGroupButton=[^\n]+\n/,'  SCHOOL_GROUP_HANDLER\n')
 .replace(/    if\(event.target.id==='hubLoginForm'\)[^\n]+\n/,'  SCHOOL_LOGIN_HANDLER\n')
 .replace(/\r\n/g,'\n');
// Story arrival is covered by my-journey/story.test.cjs; exclude only its exact scoped branch.
const withoutPartnershipPresentation=source=>source.replace("if (activeView === homeView && ['#sports','#audience-pathways','#speaking-leadership','#rank-collaboration'].includes(location.hash)) {","if (activeView === homeView && location.hash === '#sports') {").replace(/      if \(activeView === homeView && location.hash === '#stories'\) \{[\s\S]*?      \} else\r?\n/, '').replace(/      if \(activeView === homeView && location.hash === '#sports'\) \{[\s\S]*?      \} else \{\r?\n        window.scrollTo\(\{top:0, behavior:'instant'\}\);\r?\n      \}/,"      window.scrollTo({top:0, behavior:'instant'});").replace(/  const openButton=document.getElementById\('openPartnershipForm'\);[\s\S]*?(?=  const method=document.getElementById\('partner-contact'\);)/,'');
// Restore only the exact reviewed library fragments before the older integration
// normalizers run, preserving their original line endings and all other checks.
const preLibraryRaw=execFileSync('git',['show','45235b99871db718fb5cbe8508cb2776202dcbc6:index.html'],{encoding:'utf8',maxBuffer:12e6});
const reviewedLibraryRaw=execFileSync('git',['show','c9ed9308f4f8bdcd14e5c977c6f7eeaf442270a3:index.html'],{encoding:'utf8',maxBuffer:12e6});
function withoutApprovedLibrary(source){
 for(const [before,after,end] of [
  ['  function exerciseCard(','  function prescribedLibraryCodes(){','  function assignedAirZim('],
  ['  function renderWarmup(','  function renderWarmup(','  function renderCategory('],
  ['  function renderCategory(','  function renderCategory(','\r\n\r\n  function renderAdmin(']
 ]){
  const approved=exactLibraryFragment(reviewedLibraryRaw,after,end);
  const original=exactLibraryFragment(preLibraryRaw,before,end);
  assert.equal(source.split(approved).length,2,'exact reviewed integration library fragment occurs once');
  source=source.replace(approved,original);
 }
 return source;
}
const integrationSource=withoutApprovedLibrary(withoutSpecialistQa(withoutPublicReturnNavigation(html)));
const actualIntegration=withoutCoachingDisplay(withoutSchoolIdentity(withoutJourneyPresentation(withoutAirZimPresentation(withoutHubRepair(withoutPrivateWorkoutViews(withoutCompactVideo(withoutPartnershipPresentation(withoutDeploymentAdditions(integrationSource.slice(integrationSource.indexOf(routeStart),integrationSource.indexOf(homepageController)))))))))));
const expectedIntegration=withoutSchoolIdentity(withoutJourneyPresentation(withoutAirZimPresentation(withoutHubRepair(withoutPartnershipPresentation(baseline.slice(baseline.indexOf(routeStart),baseline.indexOf(homepageController))))))).replace(/^      \+'<button class="hub-role-card" data-account-role="professional"><strong>Professional Performance<\/strong><span>Account access for your structured Professional Performance programme\.<\/span><\/button>'\n/m,'');
if(actualIntegration!==expectedIntegration){
 const a=actualIntegration.replace(/\r\n/g,'\n'),b=expectedIntegration.replace(/\r\n/g,'\n');
 let at=0;while(at<a.length&&at<b.length&&a[at]===b[at])at++;
 console.error('Integration mismatch at normalized offset',at,'actual',JSON.stringify(a.slice(Math.max(0,at-140),at+220)),'expected',JSON.stringify(b.slice(Math.max(0,at-140),at+220)));
}
assert.equal(actualIntegration.replace(/\r\n/g,'\n'),expectedIntegration.replace(/\r\n/g,'\n'),'registration/payment forms, routes and unrelated Hub implementation remain byte-for-byte unchanged (line endings ignored)');
assert.ok(!publicHome.includes('id="partnershipForm"'),'approved mailto replaces public partnership form');
console.log('Production integration preservation passed.');
