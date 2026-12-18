'use strict';
// Real Chromium rendering against synthetic local records. No production writes.
const assert=require('node:assert/strict'),{spawn}=require('node:child_process'),{chromium}=require('playwright');
(async()=>{
 const server=spawn(process.execPath,['supabase/qa/school-browser-fixture.mjs'],{stdio:['ignore','pipe','inherit']});
 await new Promise((resolve,reject)=>{server.stdout.once('data',resolve);server.once('exit',code=>reject(Error('Fixture exited '+code)));});
 const browser=await chromium.launch({headless:true});let checks=0;
 const ok=(value,message)=>{assert.ok(value,message);checks++;};
 // Measure actual rendered text contrast on the nearest opaque background, rather than
 // assuming a foreground is readable because the token name changed.
 async function readable(locator,label){
  const result=await locator.evaluate(el=>{
   const parse=s=>(s.match(/[\d.]+/g)||[]).map(Number);
   const l=rgb=>rgb.slice(0,3).map(c=>{c/=255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4;}).reduce((v,c,i)=>v+c*[.2126,.7152,.0722][i],0);
   const fg=parse(getComputedStyle(el).color);
   let bg=[255,255,255],node=el;
   while(node){const s=getComputedStyle(node);const b=parse(s.backgroundColor);if(b.length===3||b.length===4&&b[3]===1){bg=b;break;}node=node.parentElement;}
   return {ratio:(Math.max(l(fg),l(bg))+.05)/(Math.min(l(fg),l(bg))+.05),fg,bg};
  });
  ok(result.ratio>=4.5,label+' contrast '+JSON.stringify(result));
 }
 const paper=async(locator,label)=>ok(await locator.evaluate(el=>{const s=getComputedStyle(el);return s.backgroundImage==='none'&&['rgb(255, 255, 255)','rgb(245, 242, 239)','rgb(255, 246, 245)','rgb(255, 243, 243)','rgb(255, 247, 247)'].includes(s.backgroundColor);}),label+' uses light paper');
 try{
 for(const width of [390,375,430,768,1440]){
  const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'}),page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const athleteCompletionCalls=[];
  page.on('request',request=>{
   if(request.url().includes('/workout-completions')&&['list','set'].includes(request.postDataJSON()?.action))athleteCompletionCalls.push(request.url());
  });
  await page.route('**/*',route=>route.request().url().startsWith('http://127.0.0.1:4173/')?route.continue():route.abort());
  for(let n=1;n<=6;n++){
   const slot=String(n).padStart(2,'0');
   await page.goto('http://127.0.0.1:4173/qa/'+slot+'#/hub/athlete');
   await page.getByRole('heading',{name:'Hi, St. George’s Athlete '+slot,exact:true}).waitFor();checks++;
   ok(await page.locator('.du-school-identity').count()===1,'one Saints lockup');
   ok(await page.locator('.du-school-identity img').evaluate(async img=>{await img.decode();return img.naturalWidth>0;}),'embedded crest decodes');
   const hub=page.locator('.ph-hub'),dayButtons=hub.getByRole('group',{name:'Training days'}).getByRole('button');
   ok(await dayButtons.count()===3,'two coached days and optional home day');
   ok(await hub.locator('.ph-school-count').innerText().then(t=>t.includes('2 coached')&&t.includes('1 optional')),'athlete has live coached and optional session count');
   const education=hub.locator('.ph-education[data-event="TJ"]');
   ok(await hub.locator('.hub-athlete-compact-intro + .hub-premium-standard + .ph-coach-feedback + .hub-premium-routines + .ph-coach-education + .ph-panel').count()===1,'school athlete follows approved greeting, check-in, routines, education and training order');
   ok(await hub.getByRole('heading',{name:'My Routines',exact:true}).isVisible(),'athlete routine label');
   ok(await hub.getByRole('link',{name:/Athlete check-in/}).getAttribute('href')==='#/hub/feedback','athlete feedback route');
   ok(await hub.locator('.ph-education[data-event="LJ"]').count()===0,'unassigned long jump never appears');
   await readable(hub.locator('.hub-athlete-compact-intro h2'),'school programme title');
   await readable(hub.locator('.hub-premium-standard h2'),'school mantra');
   ok(await hub.locator('.ph-weeks').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length===4),'school uses four week columns');
   ok(await hub.locator('.ph-coach-education + .ph-panel').count()===1,'assigned toolkits precede athlete training');
   await hub.getByText('Triple Jump · Specialist Athlete Toolkit',{exact:true}).click();
   ok(await education.getByRole('heading',{name:'Triple Jump',exact:true}).isVisible(),'assigned athlete event heading');
   assert.deepEqual(await education.locator('.ph-grid strong').allTextContents(),['Understand','Visualise','Apply','Competition','Develop','Reflect']);
   ok(await hub.locator('.ph-weeks').locator('a,button').count()===4,'four programme weeks shown');
   if(n===1&&(width===390||width===1440)){
    await page.screenshot({path:`/tmp/du-performance-hub-school-athlete-${width}.png`,fullPage:true,animations:'disabled'});
    for(const tile of await education.locator('.ph-grid button').all()){
     await tile.click();
     const lesson=hub.locator('.ph-lesson');
     await lesson.frameLocator('iframe').locator('#specialist-app .event-title').waitFor();
     const lessonApp=lesson.frameLocator('iframe').locator('#specialist-app');
     ok(!(await lessonApp.textContent()).includes('Coach private'),'athlete lesson excludes coach-only guidance, including collapsed content');
     ok(await lessonApp.getByText('Observation and intervention',{exact:true}).count()===0,'athlete never receives the coach observation disclosure');
     await lesson.getByRole('button',{name:'Close lesson'}).click();
     await lesson.waitFor({state:'detached'});
    }
   }
   await paper(page.locator('.hub-main>.hub-wrap'),'athlete dashboard');
   await paper(hub,'school training dashboard');
   // The approved Saints athlete greeting is borderless and transparent over light school paper.
   // Keep direct paper checks for all other surfaces and reject gradients/translucent overlays here.
   ok(await hub.locator('.hub-athlete-compact-intro').evaluate(el=>{
    const intro=getComputedStyle(el);
    if(intro.backgroundColor!=='rgba(0, 0, 0, 0)'||intro.backgroundImage!=='none')return false;
    for(let node=el.parentElement;node;node=node.parentElement){
     const style=getComputedStyle(node);
     if(style.backgroundImage!=='none'||style.opacity!=='1')return false;
     if(style.backgroundColor==='rgba(0, 0, 0, 0)')continue;
     return ['rgb(255, 255, 255)','rgb(245, 242, 239)','rgb(255, 246, 245)','rgb(255, 243, 243)','rgb(255, 247, 247)'].includes(style.backgroundColor);
    }
    return false;
   }),'athlete greeting is transparent over solid light school paper');
   await readable(page.locator('.hub-athlete-compact-intro h1'),'athlete name');
   await readable(page.locator('.hub-parent-week-focus p'),'weekly objective');
   await readable(page.locator('.hub-premium-standard h2'),'academy standard');
   for(const [i,title] of ['Movement foundations','Capacity and control','Optional technique and recovery'].entries()){
    await dayButtons.nth(i).click();
    ok(await dayButtons.nth(i).getAttribute('aria-pressed')==='true','correct school day selected');
    ok((await hub.locator('.ph-panel h3').innerText()).trim()===title,'school day shows exact assigned purpose: '+title);
    ok((await hub.locator('.ph-session-kind').innerText()).trim()===(i===2?'Optional home day':'Coached session'),'school day retains correct coached or optional designation');
    ok(await dayButtons.nth(i).evaluate(el=>getComputedStyle(el).backgroundImage==='none'&&getComputedStyle(el).borderTopColor==='rgb(144, 26, 45)'),'selected school day retains solid school scarlet');
    await readable(hub.locator('.ph-panel h3'),'training day title');
    ok(await hub.getByRole('link',{name:'View workout →',exact:true}).getAttribute('href')==='#/hub/session/fixture-day-'+(i+1),'school day opens exact assigned route');
   }
   await dayButtons.first().click();
   ok(await hub.getByRole('button',{name:'Present workout',exact:true}).isEnabled(),'athlete can present selected workout');
   ok(await hub.getByRole('button',{name:/^Print/}).count()===0,'athlete has no print actions');
   await hub.getByRole('link',{name:'View workout →',exact:true}).click();
   await page.getByRole('heading',{name:'Day 1 · Movement foundations',exact:true}).waitFor();
   const march=page.locator('.hub-athlete-movement').filter({has:page.getByText('A-March',{exact:true})});
   await march.waitFor({state:'visible'});
   ok(await page.locator('.hub-athlete-session-group').count()===0,'Saints day omits Form selector');
   ok(!await page.locator('.hub-main').innerText().then(t=>t.includes('Choose your Form')),'Saints day has no Form prompt');
   const warmup=page.locator('.hub-athlete-warmup');if(await warmup.count()&&!await warmup.evaluate(e=>e.open))await warmup.locator('summary').click();
   ok(await page.locator('[data-completion-toggle]').count()===0,'school athlete never has completion controls');
   ok(await march.getByText('1 × 20 m',{exact:true}).isVisible(),'A-March prescription is exact and visible');
   await paper(march,'athlete movement row');
   await readable(march.getByText('A-March',{exact:true}).first(),'exercise name');
   await readable(march.getByText('1 × 20 m',{exact:true}),'prescribed dosage');
   ok(await march.getByText('Rest: Walk-back recovery',{exact:true}).isVisible(),'A-March recovery is exact and visible');
   ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'workout fits viewport');
   await march.locator("[data-athlete-inline-demo] > summary").click();
   ok(await march.getByText('For this session Stay tall; controlled rhythm.',{exact:true}).isVisible(),'A-March cue is exact in the compact dropdown');
   await page.evaluate(()=>{window.__copied='';Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async t=>{window.__copied=t}}});});
   await page.locator('[data-athlete-copy]').click();
   const athleteCopy=await page.evaluate(()=>window.__copied);
   ok(/\d+\. A-March — 1 × 20 m · Rest: Walk-back recovery/.test(athleteCopy)&&athleteCopy.includes('AMDG')&&(athleteCopy.match(/https:\/\//g)||[]).length===1&&athleteCopy.includes('/#/hub/session/'),'Saints copy preserves exact dose/rest and one assigned workout link');
   ok(!/Stay tall; controlled rhythm|How to do it:|Coach cue:|Watch for:|For this session:|Coach instructions:|Full programme instructions/.test(athleteCopy),'athlete copy excludes portal-only coaching text');
   const views=page.getByRole('group',{name:'Workout views'});
   ok(await views.getByRole('button',{name:'Workout',pressed:true,exact:true}).isVisible(),'Workout is selected on entry');
   assert.deepEqual(await views.getByRole('button').allTextContents(),['Workout','Full-screen demos']);checks++;
   ok(await march.locator('details').count()>=1,'Workout provides optional expandable demo previews');
   const fullScreen=views.getByRole('button',{name:'Full-screen demos',exact:true});
   await fullScreen.click();
   const presenter=page.getByRole('dialog',{name:'Exercise demos'});
   ok(await presenter.getByRole('heading',{name:'A-March',exact:true}).isVisible(),'presenter starts at the first assigned demo');
   ok(await presenter.getByText('1 × 20 m · Rest: Walk-back recovery',{exact:true}).isVisible(),'presenter preserves dosage and rest');
   ok(await presenter.locator('footer').evaluate(footer=>footer.getBoundingClientRect().bottom<=innerHeight+1),'navigation is reachable before playback');
   await presenter.getByRole('button',{name:'Play demo'}).click();
   ok((await presenter.locator('iframe').getAttribute('src')).includes('/embed/4lQsMyKRRn8'),'presenter uses the same assigned demo');
   ok(await presenter.getByRole('link',{name:'Open on YouTube'}).getAttribute('href')==='https://www.youtube.com/shorts/4lQsMyKRRn8','presenter retains the original link');
   ok(await presenter.evaluate(el=>el.scrollWidth<=el.clientWidth&&Math.abs(el.clientHeight-innerHeight)<=1),'presenter fills the viewport without horizontal scrolling');
   ok(await presenter.locator('footer').evaluate(footer=>footer.getBoundingClientRect().bottom<=innerHeight+1),'navigation stays in reach after opening the video');
   await presenter.getByRole('button',{name:'Close',exact:true}).click();
   await presenter.waitFor({state:'detached'});
   ok(await views.getByRole('button',{name:'Workout',pressed:true,exact:true}).isVisible(),'closing presenter returns to Workout');
   ok(await fullScreen.evaluate(el=>el===document.activeElement),'closing restores focus to Full-screen demos');
   await page.locator('[data-athlete-copy]').click();
   ok(await page.evaluate(()=>window.__copied)===athleteCopy,'copy stays identical after presentation');
   ok(await page.locator('[data-completion-toggle]').count()===0,'presentation has no completion controls');
   await page.getByRole('link',{name:'← Back to Week'}).click();
   await page.locator('.ph-hub').getByRole('button',{name:'Day 2',exact:true}).click();
   await page.locator('.ph-hub').getByRole('link',{name:'View workout →',exact:true}).click();
   await views.getByRole('button',{name:'Workout',pressed:true,exact:true}).waitFor();checks++;
   const snapDown=page.locator('.hub-athlete-movement').filter({has:page.getByText('Snap Down',{exact:true})});
   const snapDisclosure=snapDown.locator('[data-athlete-inline-demo]');
   const stopCue=snapDisclosure.getByText('Stop if pain increases.',{exact:false});
   ok(!(await snapDisclosure.evaluate(el=>el.open)),'Snap Down opens collapsed');
   ok(await snapDown.getByText('3 × 3',{exact:true}).isVisible(),'collapsed Snap Down shows the dose');
   ok(await snapDown.getByText('Rest: 60 seconds',{exact:true}).isVisible(),'collapsed Snap Down shows the rest');
   ok(await snapDown.locator('.hub-compact-movement > :is(.hub-visible-coach-note,.hub-dose-help)').count()===0,'Snap Down has no notes below its collapsed row');
   ok(!(await stopCue.isVisible()),'Snap Down safety cue is inside the collapsed dropdown');
   await snapDisclosure.locator('summary').click();
   ok(await stopCue.isVisible(),'opening Snap Down shows its full safety cue');
   ok(await snapDisclosure.getByText('Stay balanced.',{exact:false}).isVisible(),'Day 2 keeps assigned coaching cues in its dropdown');
   await fullScreen.click();
   await presenter.getByRole('button',{name:'Next',exact:true}).click();
   ok(await presenter.getByRole('heading',{name:'Snap Down',exact:true}).isVisible(),'Day 2 presenter follows assigned exercise order');
   ok(await presenter.getByText('3 × 3 · Rest: 60 seconds',{exact:true}).isVisible(),'Day 2 presenter keeps assigned dose and rest');
   await presenter.getByRole('button',{name:'Close',exact:true}).click();
   await page.getByRole('link',{name:'← Back to Week'}).click();
   await page.locator('.ph-hub').getByRole('button',{name:'Day 3',exact:true}).click();
   await page.locator('.ph-hub').getByRole('link',{name:'View workout →',exact:true}).click();
   await fullScreen.click();
   const schoolWorkout=new URL(page.url()).hash;
   await presenter.getByRole('heading',{name:'Broad Jump + Stick',exact:true}).waitFor();
   for(const heading of ['Step-Up','Ankle Rock']){
    await presenter.getByRole('button',{name:'Play demo'}).click();
    await presenter.locator('iframe').waitFor();
    await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
    await presenter.getByRole('button',{name:'Next',exact:true}).click();
    await presenter.getByRole('heading',{name:heading,exact:true}).waitFor();
    ok(new URL(page.url()).hash===schoolWorkout,'video and Next stay on the school workout');
   }
   await presenter.getByRole('button',{name:'Previous',exact:true}).click();
   await presenter.getByRole('heading',{name:'Step-Up',exact:true}).waitFor();
   await presenter.getByRole('button',{name:'Close',exact:true}).click();
   ok(new URL(page.url()).hash===schoolWorkout,'closing stays on the school workout');
   await page.goto('http://127.0.0.1:4173/qa/'+slot+'#/hub/routines');
   await page.locator('.hub-card').filter({hasText:'ASIM Warm-Up'}).waitFor();checks++;
   ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'no viewport overflow');
  }
  ok(athleteCompletionCalls.length===0,'school athlete views neither load nor save completion');
  await page.goto('http://127.0.0.1:4173/qa/01#/hub/library');
  await page.getByRole('heading',{name:'Explore Exercise Library'}).waitFor();
  await paper(page.locator('.hub-card').first(),'library category');
  await readable(page.locator('.hub-card h3').first(),'library category heading');
  await page.getByRole('link',{name:/Warm-Up & Mobility Exercises/}).click();
  await page.locator('.hub-exercise-card-v3').first().waitFor();
  await paper(page.locator('.hub-exercise-card-v3').first(),'library exercise');
  await readable(page.locator('.hub-exercise-title').first(),'library exercise heading');
  await readable(page.locator('.hub-library-copy p').first(),'library exercise instructions');
  const athleteCrest=await page.locator('.du-school-identity img').getAttribute('src');
  await page.goto('http://127.0.0.1:4173/qa/director#/hub/staff');
  await page.getByRole('heading',{name:'Programme Overview',exact:true}).waitFor();checks++;
  const directorHub=page.locator('.ph-hub');
  ok(await directorHub.locator('.ph-education').count()===0,'director does not receive athlete or coach lessons');
  if(width===390||width===1440)await page.screenshot({path:`/tmp/du-performance-hub-director-${width}.png`,fullPage:true,animations:'disabled'});
  await paper(directorHub,'director Performance Hub');
  await readable(directorHub.locator('header h2'),'director programme title');
  ok(await directorHub.locator('a.ph-director-session').count()===3,'director Hub exposes exactly three assigned read-only sessions');
  ok(await directorHub.getByRole('button',{name:/Copy|Print|Present/}).count()===0,'director Hub cannot export or present');
  await page.getByRole('link',{name:'Detailed programme overview',exact:true}).click();
  ok(await page.locator('.saints-director-hero').evaluate(el=>getComputedStyle(el).backgroundColor==='rgb(255, 255, 255)'),'director overview uses white school paper');
  ok(await page.locator('.saints-director-kicker').evaluate(el=>getComputedStyle(el).color==='rgb(144, 26, 45)'),'director overview uses school scarlet');
  await page.locator('.saints-director-attendance summary').click();
  ok(await page.locator('.hub-main').innerText().then(t=>t.includes('St. George’s')&&t.includes('St. George’s Athlete 06')),'director school identity and roster');
  ok(await page.locator('.hub-main').innerText().then(t=>['Land','Spring','Project','Own','February','Weeks 2–4 remain unreleased'].every(x=>t.includes(x))),'director sees read-only development roadmap');
  ok(await page.locator('#school-send, #coachFeedbackForm, [data-completion-toggle]').count()===0,'director has no upload, feedback or completion mutation controls');
  ok(await page.locator('.du-school-identity img').getAttribute('src')===athleteCrest,'director and athlete use identical crest');
  await readable(page.locator('.saints-director-hero h2'),'director programme title');
  await paper(page.locator('.saints-roadmap li').first(),'director roadmap');
  const directorLinks=page.locator('a.saints-director-session');
  ok(await directorLinks.count()===3,'director can open all three published sessions');
  await directorLinks.first().click();
  await page.getByRole('heading',{name:'Movement foundations',exact:true}).waitFor();
  ok(await page.locator('.school-director-readonly').isVisible(),'director workout is explicitly read only');
  const directorPhase=page.locator('.hub-unified-phase').first();if(!await directorPhase.evaluate(e=>e.open))await directorPhase.locator(':scope > summary.hub-unified-phase-title').click();
  ok(await page.locator('.hub-unified-field').innerText().then(t=>t.includes('A-March')&&t.includes('1 × 20 m')&&t.includes('Walk-back recovery')),'director sees exact assigned movement, dose and rest');
  ok(await page.locator('[data-athlete-copy],[data-completion-toggle],#du-coach-command-root,#school-send,[data-att-save]').count()===0,'director workout exposes no coach/export/mutation actions');
  await page.getByRole('link',{name:/Back/}).click();
  await page.getByRole('heading',{name:'Programme Overview',exact:true}).waitFor();
  await page.goto('http://127.0.0.1:4173/qa/director#/hub/session/unassigned-fixture-day');
  await page.getByRole('heading',{name:'Page not found',exact:true}).waitFor();
  ok(await page.locator('.hub-unified-field').count()===0,'unassigned workout route fails closed');
  await page.goto('http://127.0.0.1:4173/qa/staff#/hub/staff');await page.getByRole('heading',{name:'Hi, Coach Dube',exact:true}).waitFor();checks++;
  const coachHub=page.locator('.ph-hub');
  const coachEducation=coachHub.locator('.ph-education[data-event="TJ"]');
  ok(await coachHub.locator('.hub-athlete-compact-intro + .hub-premium-standard + .ph-coach-feedback + .hub-premium-routines + .ph-coach-education + .ph-panel').count()===1,'coach follows approved intro, feedback, routines, toolkits and training order');
  await readable(coachHub.locator('.hub-athlete-compact-intro h2'),'coach programme title');
  await readable(coachHub.locator('.hub-premium-standard h2'),'coach mantra');
  ok(await coachHub.locator('.ph-coach-education + .ph-panel').count()===1,'My Toolkits precedes coaching plan');
  ok(await coachHub.getByRole('heading',{name:'My Toolkits',exact:true}).isVisible(),'short toolkit heading');
  ok(await coachHub.locator('.ph-standard-word').count()===4,'all four standards have aligned icons');
  ok(await coachHub.locator('a[href="#/hub/coach-feedback"]').count()===1,'one near-top feedback shortcut');
  ok(await coachHub.locator('#ph-attendance').count()===1,'one attendance register');
  ok(await coachHub.getByText('Team & Attendance',{exact:true}).isVisible(),'unified team register');
  ok(await coachHub.getByText('Athlete roster',{exact:true}).count()===0,'no duplicate roster');
  await coachHub.getByText('Team & Attendance',{exact:true}).click();
  await coachHub.locator('#schoolAttendanceRoot .att-compact-row').first().waitFor();
  ok(await coachHub.locator('#schoolAttendanceRoot .att-day-panel:not([hidden]) .att-compact-row').count()===6,'unified register retains all six synthetic athletes');
  await coachHub.getByText('Team & Attendance',{exact:true}).click();
  ok(await page.locator('.hub-topbar').evaluate(el=>getComputedStyle(el).backgroundColor)==='rgb(144, 26, 45)','Saints coach home header is scarlet');
  ok(await coachHub.getByRole('heading',{name:'Jumps Routines',exact:true}).isVisible(),'coach-specific routines');
  ok(await coachHub.locator('.ph-week-unavailable .ph-lock svg').count()===3,'unpublished weeks show locks');
  await coachHub.getByRole('button',{name:'W2 — unavailable'}).click();
  ok((await coachHub.locator('.ph-week-status').textContent()).includes('not available'),'locked week explains unavailable status');
  ok(await coachHub.locator('.ph-coach-actions button').count()===4,'four compact session actions');
  ok(await coachHub.locator('.ph-print-week').count()===1,'whole-week printing remains separate');
  ok(await coachHub.locator('.ph-coach-actions').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length===2),'coach actions use two columns');
  ok(await coachHub.locator('.ph-panel .ph-session-kind').count()===0,'coach summary removes redundant session kind');
  ok(await coachHub.locator('.ph-panel section > p').count()===0,'coach summary excludes duration and focus prose');
  const educationGroup=coachHub.locator('.ph-coach-education');
  ok(await educationGroup.locator(':scope > details').count()===3,'plyometrics and two assigned jump editions');
  await educationGroup.getByText('Plyometrics & Explosive Power',{exact:true}).click();
  ok(await educationGroup.locator('.ph-plyo-body').isVisible(),'shared plyometric education expands');
  await educationGroup.getByText('Plyometrics & Explosive Power',{exact:true}).click();
  await educationGroup.getByText('Long Jump · Specialist Coaching Toolkit',{exact:true}).click();
  ok(await educationGroup.locator('.ph-education[data-event="LJ"]').isVisible(),'long jump toolkit expands');
  if(width===390){
   await educationGroup.locator('.ph-education[data-event="LJ"]').getByRole('button',{name:/^Understand/}).click();
   const ljLesson=coachHub.locator('.ph-lesson');
   await ljLesson.frameLocator('iframe').locator('.event-title').waitFor();
   ok(await ljLesson.frameLocator('iframe').locator('body').evaluate(el=>getComputedStyle(el).backgroundColor)==='rgb(255, 255, 255)','long jump lesson inherits white theme');
   await ljLesson.getByRole('button',{name:'Close lesson'}).click();
   await ljLesson.waitFor({state:'detached'});
  }
  await educationGroup.getByText('Long Jump · Specialist Coaching Toolkit',{exact:true}).click();
  await educationGroup.getByText('Triple Jump · Specialist Coaching Toolkit',{exact:true}).click();
  assert.deepEqual(await coachEducation.locator('.ph-grid strong').allTextContents(),['Understand','Visualise','Apply','Competition','Develop','Reflect']);
  if(width===390||width===1440){
   await coachEducation.getByRole('button',{name:/^Apply/}).click();
   const lesson=coachHub.locator('.ph-lesson');
   await lesson.frameLocator('iframe').locator('#specialist-app .event-title').waitFor();
   const themedBody=lesson.frameLocator('iframe').locator('body');
   ok(await themedBody.getAttribute('data-school-theme')==='saints','assigned coach lesson receives school theme');
   ok(await themedBody.evaluate(el=>getComputedStyle(el).backgroundColor)==='rgb(255, 255, 255)','coach lesson background is white');
   ok(await lesson.frameLocator('iframe').locator('.event-title').evaluate(el=>getComputedStyle(el).color)==='rgb(144, 26, 45)','coach lesson heading is scarlet');
   const coachObservation=lesson.frameLocator('iframe').getByText('Observation and intervention',{exact:true});
   await coachObservation.waitFor();
   await coachObservation.click();
   ok(await lesson.frameLocator('iframe').getByText('Coach private',{exact:true}).isVisible(),'coach edition renders actual coach-only observation guidance');
   await lesson.getByRole('button',{name:'Close lesson'}).click();
   await lesson.waitFor({state:'detached'});
  }
  if(width===390||width===1440)await page.screenshot({path:`/tmp/du-performance-hub-coach-${width}.png`,fullPage:true,animations:'disabled'});
  await paper(coachHub,'coach Performance Hub');
  ok(await coachHub.getByRole('button',{name:'Present workout',exact:true}).isEnabled(),'coach Hub has direct presentation');
  ok(await coachHub.getByRole('button',{name:'Print workout',exact:true}).isEnabled(),'coach Hub has direct print');
  ok(await coachHub.getByRole('button',{name:'Print week',exact:true}).isEnabled(),'coach Hub retains whole-week print');
  ok(await coachHub.getByRole('button',{name:'Copy day',exact:true}).isEnabled(),'coach Hub has direct copy');
  await page.locator('#du-school-technique-review #school-send').waitFor();
  await page.locator('#school-stats').filter({hasText:'0 submitted this week · 0 reviewed · 0 waiting'}).waitFor();checks++;
  ok(await page.locator('#school-filters button').count()===3,'authenticated coach video review list loaded');
  await paper(page.locator('#du-school-technique-review>section'),'technique review');
  await readable(page.locator('#du-school-technique-review h3'),'technique review heading');
  await readable(page.locator('#school-send'),'technique review submit action');
  await page.getByRole('link',{name:'Coach workspace',exact:true}).click();
  const quick=page.locator('.school-cockpit-start');
  // Route changes mount Coach Command asynchronously; wait for the real workspace, not a fixed delay.
  await quick.waitFor({state:'visible'});
  ok(await quick.isVisible(),'prototype quick actions visible');
  ok(await quick.locator('.school-cockpit-metrics>div').count()===2,'two summary tiles');
  // A route change can leave the pointer over the new CTA. Verify both states explicitly.
  const openWorkout=quick.getByRole('button',{name:'Open workout',exact:true});
  await page.mouse.move(0,0);
  const baseColor=await openWorkout.evaluate(el=>getComputedStyle(el).backgroundColor);
  ok(baseColor==='rgb(144, 26, 45)','scarlet primary action: '+baseColor);
  await openWorkout.hover();
  const hoverColor=await openWorkout.evaluate(el=>getComputedStyle(el).backgroundColor);
  ok(hoverColor==='rgb(116, 18, 35)','deep scarlet hover action: '+hoverColor);
  await page.mouse.move(0,0);
  ok(await page.locator('.hub-main>.hub-wrap').evaluate(el=>getComputedStyle(el).backgroundColor==='rgb(255, 255, 255)'),'white cockpit surface');
  await page.locator('.hub-menu-button').click();ok(await page.locator('.hub-nav').isVisible(),'top-right menu opens');await page.locator('.hub-menu-button').click();
  ok(await quick.getByRole('button',{name:'Present',exact:true}).isEnabled(),'direct presenter available');
  ok(await quick.getByRole('button',{name:'Print',exact:true}).isEnabled(),'direct print available');
  ok(await quick.getByRole('button',{name:'Copy',exact:true}).isEnabled(),'direct copy available');
  ok(await page.locator('.ducc [data-athlete]').count()===6,'coach sees exactly six assigned athletes');
  ok(await page.locator('.ducc [data-day]').first().evaluate(el=>getComputedStyle(el).backgroundImage==='none'),'coach day cards use solid school colors');
  const coachDays=page.locator('.ducc [data-day]');
  ok(await coachDays.first().evaluate(el=>getComputedStyle(el).backgroundImage==='none'),'coach day cards retain solid school colors');
  ok(await page.locator('.ducc [data-day].selected').first().evaluate(el=>getComputedStyle(el).borderTopColor==='rgb(144, 26, 45)'),'selected coach day has the school scarlet outline');
  ok(await page.getByRole('heading',{name:'Hi, Coach Dube',exact:true}).evaluate(el=>getComputedStyle(el).fontFamily.includes('system-ui')),'coach heading uses the prototype sans-serif font');
  await page.locator('[data-att-week]').waitFor();
  await paper(page.locator('.du-att'),'coach attendance register');
  await readable(page.locator('.du-att .att-muted').first(),'attendance guidance');
  await readable(page.locator('.du-att .att-day-tabs button.active'),'selected attendance day');
  await readable(page.locator('.du-att .att-compact-row strong').first(),'attendance athlete name');
  await page.locator('[data-att-week]').selectOption('2');
  await page.locator('[data-att-week] option[value="2"][selected]').waitFor({state:'attached'});checks++;
  const dates={390:['2026-10-19','2026-10-21'],375:['2026-10-18','2026-10-20'],430:['2026-10-17','2026-10-19'],768:['2026-10-16','2026-10-18'],1440:['2026-10-15','2026-10-17']}[width];
  const person=width===390?'fixture-athlete-1':'fixture-athlete-2';
  await page.locator('[data-att-date="1"]').fill(dates[0]);
  const choose=async(day,status)=>{
   await page.locator('[data-att-daytab="'+day+'"]').click();
   const row=page.locator('[data-att-panel="'+day+'"] .att-compact-row').filter({has:page.locator('[data-athlete="'+person+'"]')});
   if(await row.locator('[data-att-status]').inputValue()!==status)await row.locator('[data-att-choice="'+status+'"]').click();
  };
  await choose(1,'present');
  await page.locator('[data-att-daytab="2"]').click();
  await page.locator('[data-att-date="2"]').fill(dates[1]);
  await choose(2,'present');
  let failOnce=true;
  await page.route('**/functions/v1/hub-data',async route=>{
   if(failOnce&&route.request().postDataJSON()?.action==='attendance-save'){failOnce=false;return route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({error:'Synthetic weak-Wi-Fi failure'})});}
   return route.fallback();
  });
  await page.locator('[data-att-save]').click();
  await page.getByRole('status').filter({hasText:'Not saved. Your edits are still here.'}).waitFor();checks++;
  ok(await page.locator('[data-att-status][data-athlete="'+person+'"][data-day="1"]').inputValue()==='present','failed save retains edits');
  await page.locator('[data-att-save]').click();
  await page.getByRole('status').filter({hasText:'Attendance saved.'}).waitFor();checks++;
  await page.reload();await page.locator('[data-att-week]').waitFor();
  await page.locator('[data-att-week]').selectOption('2');
  await page.locator('[data-att-week] option[value="2"][selected]').waitFor({state:'attached'});
  ok(await page.locator('[data-att-status][data-athlete="'+person+'"][data-day="2"]').inputValue()==='present','reconciliation persists after refresh');
  await page.goto('http://127.0.0.1:4173/qa/director#/hub/staff');
  await page.getByRole('link',{name:'Detailed programme overview',exact:true}).click();
  await page.locator('.saints-director-attendance summary').click();
  await page.locator('[data-att-week]').waitFor();await page.locator('[data-att-week]').selectOption('2');
  await page.locator('[data-att-week] option[value="2"][selected]').waitFor({state:'attached'});
  for(const day of [1,2]){
   await page.locator('[data-att-daytab="'+day+'"]').click();
   ok(await page.locator('[data-att-panel="'+day+'"] .att-compact-row').filter({hasText:width===390?'Athlete 01':'Athlete 02'}).innerText().then(t=>t.includes('Attended')&&t.includes(dates[day-1])),'director sees shared coach register and actual date');
  }
  ok(await page.locator('[data-att-save],[data-att-status]').count()===0,'director cannot change attendance');
  ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'attendance view fits viewport');
  await page.goto('http://127.0.0.1:4173/qa/staff#/hub/staff');
  await page.getByRole('link',{name:'Coach workspace',exact:true}).click();
  await page.locator('.ducc [data-action="workout"]').first().click();
  await page.getByRole('button',{name:'Copy complete workout',exact:true}).waitFor();checks++;
  ok(await page.locator('[data-completion-toggle]').count()===0,'staff stays read only');
  await page.evaluate(()=>{window.__copied='';Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async t=>{window.__copied=t}}});});
  await page.getByRole('button',{name:'Copy complete workout',exact:true}).click();
  ok(await page.evaluate(()=>['A-March','1 × 20 m','Walk-back recovery','AMDG'].every(t=>window.__copied.includes(t))&&!/Stay tall; controlled rhythm/.test(window.__copied)&&(window.__copied.match(/https:\/\//g)||[]).length===1),'coach copy contains the assigned dose, rest and one link');
  await page.locator('.ducc [data-action="back"]').click();
  await coachHub.getByRole('heading',{name:'My Toolkits',exact:true}).waitFor();
  await coachHub.getByRole('button',{name:'Day 2',exact:true}).click();
  await coachHub.getByRole('link',{name:'View coaching session →',exact:true}).click();
  await page.getByRole('heading',{name:'Full Workout',exact:true}).waitFor();
  const workoutBlocks=page.locator('.ducc .workout-section > h3');
  ok((await workoutBlocks.allTextContents()).join('|')==='Plyometric skills','Day 2 main workout shows skills only');
  ok(await page.getByRole('link',{name:'Open warm-up →'}).isVisible(),'assigned preparation link retained');
  await paper(page.locator('.ducc .workout-section').first(),'coach skills');
  await readable(workoutBlocks.first(),'coach skills heading');
  await readable(page.locator('.ducc .workout-section .row-name').first(),'coach movement name');
  await readable(page.locator('.ducc .workout-section .row-dose').first(),'coach movement dosage');
  await page.evaluate(()=>{window.__printSnapshot=null;window.print=()=>{const root=document.querySelector('.ducc');window.__printSnapshot=root.querySelector('.print-sheet').textContent;};});
  await page.locator('.ducc [data-action="print"]').click();
  await page.getByRole('button',{name:'Print or save PDF',exact:true}).click();
  ok(await page.evaluate(()=>['2 × 8','30 seconds','3 × 3','60 seconds'].every(t=>window.__printSnapshot.includes(t))&&!/Move smoothly|Stay balanced|Demo:/.test(window.__printSnapshot)),'print includes warm-up, skills, dose and rest');
  ok(await page.locator('.ducc .coaching-views [aria-current="true"]').textContent()==='Workout','print leaves Workout selected');
  ok(await page.locator('.print-sheet .print-brand').textContent()==='DU AIRLINES ELITE ACADEMY','print uses the academy name');
  ok(await page.locator('.print-sheet .du-school-identity').innerText().then(t=>t.includes('AMDG')),'print includes AMDG');
  ok(await page.locator('.print-sheet .du-school-identity img').evaluate(async img=>{await img.decode();return img.naturalWidth>0;}),'print crest decodes');
  await page.emulateMedia({media:'print'});
  ok(await page.locator('.hub-topbar').evaluate(e=>getComputedStyle(e).display==='none'),'print hides navigation');
  ok(await page.locator('#schoolAttendanceRoot').evaluate(e=>getComputedStyle(e).display==='none'),'print excludes register');
  ok(await page.locator('.hub-premium-routines').evaluate(e=>getComputedStyle(e).display==='none'),'print excludes routine navigation');
  await page.emulateMedia({media:'screen'});
  await page.getByRole('button',{name:'Back to workout',exact:true}).click();
  ok(await workoutBlocks.first().isVisible(),'closing print returns to the same skills workout');
  ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'coach Day 2 fits viewport');

  ok(errors.length===0,'no page errors: '+errors.join('; '));
  await context.close();
 }
 console.log('School identity browser QA: '+checks+' checks passed at 375px, 390px, 430px, 768px and 1440px. Synthetic backend; no live Supabase or video playback verification.');
 }finally{await browser.close();server.kill();}
})().catch(e=>{console.error(e);process.exit(1);});
