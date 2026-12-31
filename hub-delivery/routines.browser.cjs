'use strict';
// Browser-only fixtures: no real accounts, access codes, or backend writes.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium,webkit}=require('playwright');
const routeOnly=process.env.PRIVATE_ROUTE_WEBKIT==='1';
(async()=>{
 const {demoToolkit}=await import('../qa/specialist-toolkits/dashboard-fixture.mjs');
 const server=http.createServer((req,res)=>{try{let name=decodeURIComponent(req.url.split('?')[0]);if(name.endsWith('/'))name+='index.html';res.setHeader('Content-Type',/\.m?js$/.test(name)?'text/javascript':name.endsWith('.css')?'text/css':'text/html');res.end(fs.readFileSync(path.join(process.cwd(),name)));}catch{res.writeHead(404);res.end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base=`http://127.0.0.1:${server.address().port}`,browser=await (routeOnly?webkit:chromium).launch({headless:true});
 const exercises=[{id:'test',code:'TST01',title:'Test March',name:'Test March',description:'Ask Coach Du to confirm the movement sequence before you start. Use the order and positions your coach gives you.',coachingCues:'Avoid: Reaching too far. Stop if it hurts or you lose control.',category:['warm-up'],videoId:'abcdefghijk',videoUrl:'https://www.youtube.com/watch?v=abcdefghijk',active:true}];
 const sessions=[{id:'warm',day:'Game Warm-Up',title:'Standard Warm-Up',duration:'5 minutes',watch:'Follow the assigned prescription.',prescriptions:[{sectionTitle:'Routine movements',exerciseCode:'TST01',dosage:'2 x 8'}]},{id:'core',day:'Core Routine',title:'Core Control',prescriptions:[{sectionTitle:'Core',exerciseCode:'TST01',dosage:'2 x 6'}]},{id:'d1',day:'Day 1',title:'Scheduled Strength',prescriptions:[{sectionTitle:'Strength',exerciseCode:'TST01',dosage:'3 x 8'}]}];
 sessions.push({id:'d2',day:'Day 2',title:'Assigned Air Zim day',prescriptions:[{sectionTitle:'Air Zim Warm-Up',exerciseCode:'TST01',dosage:'1 x 3'},{sectionTitle:'Main',sectionOrder:1,exerciseCode:'TST01',dosage:'4 x 5'}]}, {id:'d3',day:'Day 3',title:'Modified rehabilitation',watch:'No running or jumping.',prescriptions:[{sectionTitle:'Core',exerciseCode:'TST01',dosage:'1 x 2'}]});
 let checks=0;const ok=(v,msg)=>{assert.ok(v,msg);checks++;};
 try{
 for(const width of (routeOnly?[390,1440]:[390,1440]))for(const [audience,role,variant] of (routeOnly?[['private-athlete','athlete','400'],['private-athlete','athlete','jumps'],['private-athlete','athlete','empty']]:[['parent','athlete'],['private-athlete','athlete','400'],['private-athlete','athlete','jumps'],['school','athlete'],['school','staff'],['professional','athlete']])){
  const assignedEvents=audience==='private-athlete'?(variant==='empty'?[]:variant==='jumps'?['LJ','TJ']:['400']):audience==='parent'?['400']:[];
  const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'}),page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await context.addInitScript(({audience,role,origin})=>{
   if(location.origin!==origin)return;
   localStorage.setItem('duAirlinesHubSessionV3',JSON.stringify(audience==='school'?{role,token:'test-fixture'}:{role,mode:'account',audience}));
   window.supabase={createClient:()=>({auth:{getSession:async()=>({data:{session:{access_token:'test-fixture'}}}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})}})};
  },{audience,role,origin:base});
  let completionWrites=0;const saved=new Map();
  await page.route('**/*',async route=>{
   const req=route.request(),url=req.url();if(url.startsWith(base))return route.continue();
   if(url.includes('/functions/v1/')){
    const body=req.postDataJSON()||{};let data={};
    if(body.action==='checkin-state')return route.fulfill({json:{checkins:{enabled:false}}});
   if(body.action==='profile')data={onboardingComplete:true,onboarding:audience==='private-athlete'?{sportPathway:'Track',primaryGoals:['Speed / acceleration'],trainingEnvironment:'Track / field',equipment:['Bodyweight only'],weeklyAvailability:'3 days',scheduleNotes:'Current weekly training schedule: Track twice\nCurrent pain / injury / restriction: None\nPrevious significant injuries: None'}:{}};
    if(body.action==='bootstrap')data={performanceHubPilot:true,contentStatus:'published',audience:audience==='school'?null:audience,cohort:{id:'test-school',name:'Test School',currentWeek:1},athlete:{displayName:'Test Athlete'},viewer:{firstName:'Test'},programme:{id:'test-programme',title:'Test Programme',school:'Test School',week:1,totalWeeks:6,sessions:variant==='empty'?sessions.filter(s=>s.id==='d1'):sessions},exercises,toolkits:assignedEvents.map(id=>demoToolkit(id,'athlete')),delivery:{model:'private-athlete',copyWorkout:true}};
    if(body.action==='library')data={exercises};
    if(body.action==='list')data={completions:[...saved.values()]};
    if(body.action==='set'){completionWrites++;const row={sessionKey:body.sessionKey,itemKey:body.itemKey,completed:body.completed};saved.set(row.sessionKey+'|'+row.itemKey,row);data={completion:row};}
    return route.fulfill({json:data});
   }
   return route.abort();
  });
  await page.goto(base+'/#/hub/'+(role==='staff'?'staff':'athlete'));
  const shortcut=page.locator('.hub-premium-routines a');
  if(audience==='parent')await page.locator('.ph-hub .qa14-checkin').waitFor();else await shortcut.waitFor();
  const brand=await page.locator('#hub-root').evaluate(el=>{
   const styles=getComputedStyle(el);
   return {background:styles.backgroundColor,body:styles.fontFamily};
  });
  ok(brand.background==='rgb(32, 71, 53)'&&brand.body.includes('Inter'),`${audience}/${role}: inherits academy green and Inter`);
  if(audience==='private-athlete'){
   const assertPrivateShell=async(label)=>{
    const shell=page.locator('#hub-root .hub-shell');
    ok(await shell.evaluate(el=>el.dataset.athleteTheme==='private'&&getComputedStyle(el).backgroundColor==='rgb(247, 246, 242)'),label+': private ivory shell');
    const menu=shell.getByRole('button',{name:'Menu',exact:true});
    ok(await menu.evaluate(el=>{const s=getComputedStyle(el);return s.color==='rgb(255, 255, 255)'&&s.backgroundColor==='rgb(20, 45, 36)'&&(!s.webkitTextFillColor||s.webkitTextFillColor==='rgb(255, 255, 255)');}),label+': readable Menu');
    await menu.click();
    const nav=shell.getByRole('navigation',{name:'Performance Hub'});
    const selected=nav.locator('a[aria-current="page"]');
    if(await selected.count())ok(await selected.evaluate(el=>{const s=getComputedStyle(el);return s.color==='rgb(255, 255, 255)'&&s.backgroundColor==='rgb(20, 45, 36)';}),label+': selected navigation contrast');
    ok(await nav.getByRole('button',{name:'Log Out'}).evaluate(el=>{const s=getComputedStyle(el);return s.color==='rgb(20, 45, 36)'&&s.backgroundColor==='rgb(255, 255, 255)';}),label+': readable Log Out');
    if(routeOnly)await page.screenshot({path:'/tmp/du-private-route-'+variant+'-'+width+'-'+label.replace(/[^a-z]+/gi,'-')+'.png',animations:'disabled'});
    await menu.click();
   };
   await assertPrivateShell('dashboard');
   await page.getByRole('button',{name:'Menu',exact:true}).click();
   await page.getByRole('navigation',{name:'Performance Hub'}).getByRole('link',{name:'Your Routines'}).click();
   await page.getByRole('heading',{name:'Your Routines',exact:true}).waitFor();
   await assertPrivateShell('routines after menu navigation');
   const routineSurface=variant==='empty'?page.locator('.hub-main .hub-note-card'):page.locator('.hub-main .hub-card').first();
   ok(await routineSurface.evaluate(el=>getComputedStyle(el).backgroundColor==='rgb(255, 255, 255)'),'routine or empty-state card white');
   await page.getByRole('button',{name:'Menu',exact:true}).click();
   await page.getByRole('navigation',{name:'Performance Hub'}).getByRole('link',{name:'My Week'}).click();
   await page.locator('.ph-hub').waitFor();
   await page.locator('.ph-hub a[href="#/hub/session/d1"]').click();
   await page.locator('.hub-athlete-session-title h1').waitFor();
   await assertPrivateShell('workout after dashboard navigation');
   ok(await page.locator('.hub-workout-toolbar').evaluate(el=>getComputedStyle(el).backgroundColor==='rgb(255, 255, 255)'),'workout toolbar white');
   await page.reload();
   await page.locator('.hub-athlete-session-title h1').waitFor();
   await assertPrivateShell('workout reload');
   await page.goto(base+'/#/hub/athlete');
   await page.locator('.ph-hub').waitFor();
   if(routeOnly){ok(errors.length===0,'WebKit route smoke: no browser errors '+errors);await context.close();console.log('Private WebKit route QA passed: '+variant+' '+width+'px');continue;}
  }
  if(audience==='parent'||audience==='private-athlete'){
   const day=page.locator('.ph-hub a[href="#/hub/session/d1"]');
   await day.waitFor();
   if(audience==='parent'){
    const hub=page.locator('.ph-hub');
    ok(await hub.locator('.hub-athlete-compact-intro + .hub-premium-standard + .qa14-checkin + .ph-parent-progress + .ph-panel + .ph-coach-education').count()===1,'parent uses approved greeting, standard, voluntary check-in, progress, workouts and assigned toolkit order');
    ok(await hub.locator('.hub-premium-routines').count()===0,'parent does not repeat the separate routine shortcut');
    const days=hub.getByRole('group',{name:'Training days'});
    ok(await hub.locator('.ph-live-routines a').count()===0,'Day 1 does not infer unassigned preparation');
    await days.getByRole('button',{name:'Day 2',exact:true}).click();
    const assignedWarmup=hub.locator('.ph-live-routines').getByRole('link',{name:'Air Zim Warm-Up',exact:true});
    ok(await assignedWarmup.isVisible(),'Day 2 exposes the assigned warm-up');
    ok((await assignedWarmup.getAttribute('href')).startsWith('#/hub/routines/day/d2/'),'warm-up route is scoped to the selected session');
    await days.getByRole('button',{name:'Day 1',exact:true}).click();
    assert.deepEqual(await hub.locator('.ph-education').evaluateAll(nodes=>nodes.map(el=>el.dataset.event).sort()),['400'],'parent sees only assigned toolkit');
    ok(await hub.getByRole('group',{name:'Training days'}).getByRole('button',{name:'Day 1',exact:true}).getAttribute('aria-pressed')==='true','parent starts with prescribed Day 1');
    ok(await hub.getByRole('button',{name:/copy|print/i}).count()===0,'parent receives neither copy nor coach print');
    ok(await hub.getByRole('button',{name:'Present workout',exact:true}).isVisible(),'parent presentation remains available');
   }
   if(audience==='private-athlete'){
    const hub=page.locator('.ph-hub');
    await hub.locator('.ph-coach-education details').first().waitFor();
    assert.deepEqual(await hub.locator('.ph-education').evaluateAll(nodes=>nodes.map(el=>el.dataset.event).sort()),[...assignedEvents].sort(),'only the independently assigned event toolkits appear');
    ok(await hub.locator('.hub-athlete-compact-intro + .hub-premium-standard + .ph-coach-feedback + .ph-coach-education + .hub-premium-routines').count()===1,'greeting, mantra, feedback, toolkits and routines appear in approved order');
    ok(await hub.locator('.hub-athlete-compact-intro').evaluate(el=>{const css=getComputedStyle(el);return css.backgroundImage==='none'&&css.backgroundColor==='rgb(255, 255, 255)';}),'private greeting uses approved ivory/white identity, not black gradient');
    ok(await hub.locator('.ph-weeks').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length===4),'week navigation uses four columns');
    ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'complete dashboard fits viewport');
    ok(await hub.locator('.ph-weeks').locator('a,button').count()===6,'whole assigned duration appears in week roadmap');
    await hub.getByRole('button',{name:'W2 — unavailable'}).click();
    ok(await hub.locator('.ph-week-status').textContent().then(t=>t.includes('not available yet')),'unavailable week never opens another prescription');
    ok(await hub.locator('.ph-coach-feedback + .ph-coach-education').count()===1,'assigned education follows reflection');
    ok(await hub.locator('.hub-premium-routines').evaluate(el=>Boolean(el.compareDocumentPosition(el.parentElement.querySelector('.ph-panel'))&Node.DOCUMENT_POSITION_FOLLOWING)),'training follows routines');
    for(const id of assignedEvents){
     const education=hub.locator(`.ph-education[data-event="${id}"]`),toolkitDisclosure=hub.locator('.ph-coach-education details').filter({has:page.locator(`.ph-education[data-event="${id}"]`)});
     ok(await toolkitDisclosure.evaluate(el=>!el.open),'assigned toolkit is collapsed on entry');
     await toolkitDisclosure.locator('summary').click();
     await education.waitFor();
     ok(await education.getByRole('heading',{name:({400:'400m',LJ:'Long Jump',TJ:'Triple Jump'})[id],exact:true}).isVisible(),`${id} development heading`);
     assert.deepEqual(await education.locator('.ph-grid strong').allTextContents(),['Understand','Visualise','Apply','Competition','Develop','Reflect']);
     for(const tile of await education.locator('.ph-grid button').all()){
      await tile.click();
      const lesson=hub.locator('.ph-lesson');
      await lesson.waitFor();
      const frame=lesson.frameLocator('iframe');
      await frame.locator('#specialist-app .event-title').waitFor();
      ok(await frame.locator('body').evaluate(el=>el.dataset.athleteTheme==='private'&&!el.dataset.schoolTheme&&getComputedStyle(el).backgroundColor==='rgb(255, 255, 255)'&&getComputedStyle(el).getPropertyValue('--lesson-accent').trim()==='#142d24'),`${id} assigned lesson inherits the shared light structure and private academy brand`);
      await lesson.getByRole('button',{name:'Close lesson'}).click();
      await lesson.waitFor({state:'detached'});
      ok(await tile.evaluate(el=>el===document.activeElement),'assigned lesson returns focus to its tile');
     }
    }
    await page.screenshot({path:`/tmp/du-performance-hub-private-athlete-${variant}-${width}.png`,fullPage:true,animations:'disabled'});
   }
   const privateHome=audience==='private-athlete'||audience==='parent';
   const primary=audience==='parent'?page.locator('.ph-hub').getByRole('button',{name:'Present workout',exact:true}):day;
   ok(await primary.evaluate((el,isPrivate)=>getComputedStyle(el).backgroundColor===(isPrivate?'rgb(20, 45, 36)':'rgb(40, 81, 62)'),privateHome),`${audience}: primary workout action uses role-specific academy green`);
   await primary.hover();
   if(audience==='parent')ok(await primary.evaluate(el=>getComputedStyle(el).color==='rgb(255, 255, 255)'),'parent primary workout action remains readable on hover');
   else ok(await primary.evaluate((el,isPrivate)=>{const css=getComputedStyle(el);return css.backgroundColor===(isPrivate?'rgb(32, 71, 53)':'rgb(49, 92, 71)')&&(!isPrivate||css.color==='rgb(255, 255, 255)')&&css.borderTopColor===(isPrivate?'rgb(130, 107, 56)':'rgb(199, 162, 90)');},privateHome),`${audience}: workout action has approved hover treatment`);
  }
  if(audience==='parent'){
   await page.getByRole('button',{name:'Menu',exact:true}).click();
   await page.getByRole('navigation',{name:'Performance Hub'}).getByRole('link',{name:'Your Routines',exact:true}).click();
  }else await shortcut.click();
  await page.locator('.hub-main h1').filter({hasText:'Your Routines'}).waitFor();
  ok(await page.locator('.hub-main .hub-card').count()===3,`${audience}/${role}: two standalone and one day-specific assigned routine`);
  ok(!await page.locator('.hub-main').innerText().then(t=>t.includes('Scheduled Strength')),`${audience}/${role}: no scheduled training in routines list`);
  await page.locator('.hub-card').filter({hasText:'Standard Warm-Up'}).click();
  await page.locator('.hub-main h1').filter({hasText:'Standard Warm-Up'}).waitFor();
  ok(await page.locator('[aria-label="Choose training day"], [aria-label="Training days"]').count()===0,`${audience}/${role}: no Day picker in routine`);
  ok(await page.locator('.hub-main').innerText().then(t=>t.includes('2 x 8')),`${audience}/${role}: assigned dose preserved`);
  ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${audience}/${role}/${width}: fits viewport`);
  const routineDisclosure=page.locator('[data-athlete-inline-demo]');
  ok(await routineDisclosure.count()===1,`${audience}/${role}: the standalone routine uses a compact movement dropdown`);
  ok(await routineDisclosure.evaluate(el=>!el.open),'routine technique is collapsed by default');
  const technique=routineDisclosure.getByText(/confirm the movement sequence/);
  const caution=routineDisclosure.getByText(/Stop if it hurts/);
  if(role==='athlete'){
   ok(await routineDisclosure.locator('..').locator(':scope > .hub-visible-coach-note, :scope > .hub-dose-help').count()===0,'collapsed warm-up row has no trailing guidance or dose explanation');
   ok(!(await technique.isVisible())&&!(await caution.isVisible()),'warm-up hides the full guidance in its collapsed row');
  }

  if(role==='staff'){
   const phase=page.locator('.hub-school-coach-phase');
   await phase.locator(':scope > summary').click();
  }
  await routineDisclosure.locator('summary').click();
  ok(await routineDisclosure.getByRole('button',{name:'Play Test March demonstration'}).isVisible(),'the assigned play control is inside the dropdown');
  if(role==='athlete'){
   ok(await technique.isVisible()&&await caution.isVisible(),'expanded warm-up retains the complete movement guidance and safety cue');
  }

  await routineDisclosure.locator('summary').click();

  if(audience==='parent'){
   const guidance=page.locator('.hub-parent-session-notes');
   ok(await guidance.count()===1,'standalone parent routine retains one guidance panel');
   await guidance.locator('summary').click();
   ok(await guidance.getByText('Follow the assigned prescription.',{exact:true}).isVisible(),'standalone routine retains its actual coaching guidance');
   ok(await page.getByRole('button',{name:'Guided Workout',exact:true}).count()===0,'standalone parent warm-up offers full-screen demos');
   await page.getByRole('button',{name:'Full-screen demos',exact:true}).click();
   const demo=page.getByRole('dialog',{name:'Exercise demos'});
   await demo.getByRole('heading',{name:'Test March',exact:true}).waitFor();
   await demo.getByRole('button',{name:'Mark Complete',exact:true}).click();
   await demo.getByRole('button',{name:'Undo complete',exact:true}).waitFor();
   await demo.getByRole('button',{name:'Close',exact:true}).click();
   await page.getByText('1/1 complete',{exact:true}).waitFor();
   ok(completionWrites===1,'routine completion uses existing persistence');
   ok(await page.locator('[aria-label="Choose training day"], [aria-label="Training days"]').count()===0,'completion keeps routine navigation');
  }else if(role==='athlete'){
   const launch=page.getByRole('button',{name:'Full-screen demos',exact:true});
   await launch.click();
   const demo=page.getByRole('dialog',{name:'Exercise demos'});
   await demo.getByRole('heading',{name:'Test March',exact:true}).waitFor();
   ok((await demo.innerText()).includes('2 x 8'),'standalone presentation uses the assigned routine dose');
   await demo.getByRole('button',{name:'Close',exact:true}).click();
   ok(await launch.evaluate(el=>el===document.activeElement),'closing returns focus to the routine control');
  }
  await page.getByRole('link',{name:'← Your Routines',exact:true}).click();await page.locator('.hub-card').first().waitFor();
  if(audience==='parent'){
   await page.locator('.hub-card').filter({hasText:'Core Control'}).click();
   await page.getByRole('button',{name:'Full-screen demos',exact:true}).click();
   const demo=page.getByRole('dialog',{name:'Exercise demos'});
   await demo.getByText('2 x 6',{exact:true}).waitFor();
   await demo.getByRole('button',{name:'Close',exact:true}).click();
   ok(await page.getByRole('heading',{name:'Core Control',exact:true}).isVisible(),'closing presentation keeps the parent in the selected core routine');
   await page.goBack();await page.locator('.hub-card').first().waitFor();
  }
  await page.goBack();await page.locator('.hub-main h1').filter({hasText:'Standard Warm-Up'}).waitFor();
  await page.reload();await page.getByRole('link',{name:'← Your Routines',exact:true}).waitFor();
  await page.goto(base+(role==='staff'?'/#/hub/current-week':'/#/hub/session/d1'));
  if(role==='staff'){await page.locator('.ducc [data-day]').first().waitFor();}
  else {
   await page.getByRole('link',{name:'← Back to Week',exact:true}).waitFor();
   ok(await page.locator('[aria-label="Choose training day"] a, [aria-label="Training days"] button').count()===0,'workout has no sibling day cards');
   if(audience==='parent'||audience==='private-athlete'){
    const heading=page.locator('.hub-athlete-session-title h1');
    ok(await heading.evaluate(el=>{const css=getComputedStyle(el),shell=el.closest('.hub-shell');return shell?.dataset.athleteTheme==='private'&&css.fontFamily.includes('system-ui')&&css.color==='rgb(32, 35, 33)'&&getComputedStyle(el.closest('.hub-athlete-session-title')).backgroundColor==='rgb(255, 255, 255)';}),`${audience}: workout title uses the shared Saints light-surface typography and academy ink`);
   }
  }
  if(role==='athlete'){
   await page.goto(base+'/#/hub/session/d2');await page.getByRole('link',{name:'Air Zim Warm-Up',exact:true}).click();
   await page.locator('.hub-main h1').filter({hasText:'Air Zim Warm-Up'}).waitFor();
   if(audience==='school'){
    ok(await page.locator('[data-completion-toggle],[data-workout-mode]').count()===0,'school routine is reference-only');
    ok((await page.locator('.hub-main').innerText()).includes('1 x 3'),'school routine keeps the assigned dose');
    ok(!(await page.locator('.hub-main').innerText()).includes('4 x 5'),'school warm-up excludes the main workout');
    ok(completionWrites===0,'school routine does not write completion');
   }else if(audience==='parent'){
    const launch=page.getByRole('button',{name:'Full-screen demos',exact:true});
    await launch.click();
    const demo=page.getByRole('dialog',{name:'Exercise demos'});
    await demo.getByText('1 of 1',{exact:true}).waitFor();
    ok((await demo.locator('.hub-private-dose').innerText()).includes('1 x 3'),'exact assigned Air Zim dose');
    ok(!(await demo.innerText()).includes('4 x 5'),'main workout stays separate');
    await demo.getByRole('button',{name:'Mark Complete',exact:true}).click();
    await demo.getByRole('button',{name:'Undo complete',exact:true}).waitFor();
    ok(saved.get('d2|p:0:0:TST01')?.completed===true,'Air Zim retains original completion identity');
    await page.reload();
    await launch.click();
    await demo.getByRole('button',{name:'Undo complete',exact:true}).waitFor();
    await demo.getByRole('button',{name:'Close',exact:true}).click();
   }else{
    await page.locator('[data-workout-mode="guided"]').click();await page.locator('.hub-guided-card').waitFor();
    ok(await page.locator('.hub-guided-step').innerText()==='1 of 1','Air Zim contains only its assigned movement');
    const completion=page.locator('[data-completion-toggle]');
    ok(await completion.getAttribute('data-session-key')==='d2'&&await completion.getAttribute('data-item-key')==='p:0:0:TST01','Air Zim retains original completion identity');
    ok((await page.locator('.hub-guided-meta').innerText()).includes('1 x 3'),'exact assigned Air Zim dose');
    ok(!(await page.locator('.hub-main').innerText()).includes('4 x 5'),'main workout stays separate');
    await completion.click();await page.waitForFunction(()=>document.querySelector('[data-completion-toggle]')?.dataset.completed==='true');
    await page.reload();await page.locator('[data-workout-mode="guided"]').click();
    ok(await completion.getAttribute('data-completed')==='true','Air Zim completion persists after reload');
   }
   await page.goto(base+'/#/hub/session/d3');await page.getByRole('link',{name:'← Back to Week',exact:true}).waitFor();
   ok(await page.locator('[aria-label="Training stages"]').count()===0,'rehabilitation day receives no inferred standard warm-up');
   const notes=page.locator(audience==='parent'?'.hub-parent-session-notes':'.hub-objective');
   if(audience==='parent'){
    ok(await notes.count()===1,'parent rehabilitation day has one consolidated guidance panel');
    const restriction=notes.getByText('No running or jumping.',{exact:true});
    ok(await restriction.count()===1,'the exact prescribed rehabilitation restriction is retained once');
    if(!(await notes.evaluate(el=>el.open)))await notes.locator('summary').click();
    ok(await restriction.isVisible(),'rehabilitation restriction is readable after expanding Coach guidance');
    ok(await page.getByText('Coach instructions',{exact:true}).count()===0,'parent rehabilitation day uses compact notes');
   }else ok((await notes.innerText()).includes('No running or jumping.'),'rehabilitation restrictions retained');
   await page.goto(base+'/#/hub/routines/day/someone-else/0');await page.getByRole('heading',{name:'Page not found',exact:true}).waitFor();
   ok(await page.locator('[data-completion-toggle]').count()===0,'foreign routine route reveals no prescription or progress');
  }
  ok(errors.length===0,`${audience}/${role}: no browser errors: ${errors}`);
  await context.close();console.log(`Routines browser QA passed: ${audience}/${role}${variant?' ('+variant+')':''} at ${width}px`);
 }
 console.log(`Routines browser QA: ${checks} checks passed.`);
 }finally{await browser.close();server.close();}
})().catch(error=>{console.error(error);process.exit(1);});
