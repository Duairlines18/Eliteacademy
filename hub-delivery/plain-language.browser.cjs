'use strict';
// Isolated browser fixtures only: no real accounts or backend writes.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
(async()=>{
 const {shapeBootstrap}=await import('../supabase/functions/_shared/hub-core.ts');
 const {shapeVerifiedAssessments}=await import('../supabase/functions/_shared/parent-core.ts');
 const verified={metric:'standing_vertical',value:20,unit:'in',date:'2020-09-21',status:'verified',published:true,source:'coach_assessment',privateNote:'fixture private note'};
 const assessments=shapeVerifiedAssessments({verified_assessments:[{...verified,value:18,date:'2020-09-01'},verified,{...verified,value:99,status:'draft'},{...verified,metric:'broad_jump',published:false},{...verified,metric:'three_step_vertical',source:'parent_report'},{...verified,metric:'private_metric'}]});
 assert.deepEqual(assessments,[{metric:'standing_vertical',value:20,unit:'in',date:'2020-09-21',baseline:18}]);
 assert.deepEqual(shapeVerifiedAssessments({}),[]);
 const server=http.createServer((req,res)=>{try{let name=decodeURIComponent(req.url.split('?')[0]);if(name.endsWith('/'))name+='index.html';res.setHeader('Content-Type',name.endsWith('.js')?'text/javascript':name.endsWith('.css')?'text/css':'text/html');res.end(fs.readFileSync(path.join(process.cwd(),name)));}catch{res.writeHead(404);res.end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base=`http://127.0.0.1:${server.address().port}`,browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE||undefined});
 const payload=shapeBootstrap({role:'athlete',cohort:{id:'test',name:'Test School',current_week:2},programme:{id:'test',name:'Test Foundation',duration_weeks:4},week:{week_number:2,status:'live',verification_status:'verified',published_at:'2026-11-09'},trainingDays:[{id:'d1',day_key:'Monday',title:'Monday — Running + Strength'}],blocks:[{training_day_id:'d1',sort_order:1,title:'Main session',content:{watch:'Stop if pain returns.',prescriptions:[{instruction:'4 × 20m at 80%; rest 2 minutes.'},{exerciseCode:'STR01',dosage:'2 × 8/leg',cues:'Only if pain-free. Keep your knees controlled.'},{instruction:'Record any pain after the session.'}]}}],exercises:[{id:'test',code:'STR01',name:'Split Squat',video_url:'https://www.youtube.com/shorts/fq72qz8JHtU',active:true}]});
 let checks=0;const ok=(value,message)=>{assert.ok(value,message);checks++;};
 try{
 for(const width of [390,1440])for(const variant of ['parent','private-athlete','school','professional','parent-volleyball']){
  const refined=variant==='parent-volleyball',audience=refined?'parent':variant;
  const day=payload.programme.sessions[0];
  const fixture=refined?{...payload,performanceHubPilot:true,programme:{...payload.programme,sport:'Volleyball',week:13,totalWeeks:13,weeklyObjective:'Redundant weekly focus',sessions:[{...day,requirement:'Mandatory',prescriptions:[{exerciseCode:'MOB999',sectionTitle:'My Du Airlines Warm-Up',sectionOrder:0,dosage:'8/side'},...day.prescriptions],itemSections:[{title:'Before you start',order:-1,items:['Stop painful exercise.']},...(day.itemSections||[])]}]},exercises:[...payload.exercises,{code:'MOB999',title:'Ankle Rock',active:true}]}:payload;
  const context=await browser.newContext({viewport:{width,height:900}}),page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await context.addInitScript(({audience,origin})=>{if(location.origin!==origin)return;localStorage.setItem('duAirlinesHubSessionV3',JSON.stringify(audience==='school'?{role:'athlete',token:'fixture'}:{role:'athlete',mode:'account',audience}));window.supabase={createClient:()=>({auth:{getSession:async()=>({data:{session:{access_token:'fixture'}}}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})}})};},{audience,origin:base});
  await page.route('**/*',async route=>{if(route.request().url().startsWith(base))return route.continue();if(route.request().url().includes('/functions/v1/')){const action=route.request().postDataJSON()?.action;return route.fulfill({json:action==='checkin-state'?{checkins:{enabled:false}}:action==='bootstrap'?{...fixture,audience:audience==='school'?null:audience,athlete:{displayName:'Test Athlete',...(refined?{assessments}:{})},delivery:{model:refined?'parent-managed':'private-athlete',copyWorkout:!refined}}:action==='profile'?{onboardingComplete:true,onboarding:{}}:action==='library'?{exercises:fixture.exercises}:{completions:[]}});}return route.abort();});
  await page.goto(base+'/#/hub/session/d1');
  const sheet=page.locator('.hub-athlete-one-sheet');await sheet.waitFor();
  const text=await sheet.innerText();
  if(refined){const guidance=sheet.locator('.hub-parent-guidance');ok(await guidance.count()===1,'guidance remains accessible');ok(!(await guidance.getByText('Stop painful exercise.').isVisible()),'guidance is compact');await guidance.locator('summary').click();ok(await guidance.getByText('Stop painful exercise.').isVisible(),'full safety note retained');await guidance.locator('summary').click();ok(await sheet.getByRole('heading',{name:'My Warm-Up',exact:true}).count()===1,'warm-up label refined');}
  ok(text.indexOf('4 × 20m')<text.indexOf('Split Squat'),`${audience}/${width}: running comes first`);
  ok(text.indexOf('Record any pain')>text.indexOf('Split Squat'),`${audience}/${width}: final instruction stays last`);
  const dropdown=sheet.locator('details[data-athlete-inline-demo]').filter({hasText:'Split Squat'});
  const cue=dropdown.locator('.hub-visible-coach-note').filter({hasText:'Only if pain-free'});
  ok(await sheet.locator('.hub-compact-movement > :is(.hub-visible-coach-note,.hub-dose-help,.hub-term-help)').count()===0,`${audience}/${width}: movement guidance stays inside the dropdown`);
  ok(!(await cue.isVisible()),`${audience}/${width}: collapsed row stays compact`);
  await dropdown.locator('summary').click();
  ok(await cue.isVisible(),`${audience}/${width}: assigned condition accessible`);
  await dropdown.getByRole('button',{name:'Play Split Squat demonstration'}).click();
  await dropdown.locator('iframe').waitFor();
  ok((await dropdown.locator('iframe').getAttribute('src')).includes('/embed/fq72qz8JHtU'),`${audience}/${width}: exact inline demo retained`);
  await dropdown.locator('summary').click();
  await dropdown.locator('iframe').waitFor({state:'detached'});
  ok(text.includes('2 × 8/leg')&&!text.includes('8 repetitions on each leg'),`${audience}/${width}: collapsed row shows the prescribed dose`);
  ok(text.includes('2 minutes'),`${audience}/${width}: rest is visible`);
  const effort=sheet.getByText(/percentage shows effort/);
  ok(!(await effort.isVisible()),`${audience}/${width}: collapsed running row keeps effort help inside`);
  const run=sheet.locator('details[data-athlete-inline-demo]').filter({hasText:'4 × 20m'});
  await run.locator('summary').click();
  ok(await effort.isVisible(),`${audience}/${width}: effort guidance remains available`);
  ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${audience}/${width}: no horizontal overflow`);
  if(audience==='school'||audience==='private-athlete'){
   await page.getByRole('button',{name:'Full-screen demos',exact:true}).click();
   const presenter=page.getByRole('dialog',{name:'Exercise demos'});
   await presenter.getByRole('button',{name:'Play demo'}).click();
   ok((await presenter.locator('iframe').getAttribute('src')).includes('/embed/fq72qz8JHtU'),`${audience}/${width}: exact demo retained`);
   await presenter.getByRole('button',{name:'Close',exact:true}).click();
  }
  if(audience==='parent'){
   await page.getByRole('button',{name:'Full-screen demos',exact:true}).click();
   const presenter=page.getByRole('dialog',{name:'Present workout',exact:true});
   if(refined){await presenter.getByRole('heading',{name:'Ankle Rock'}).waitFor();ok(await presenter.getByRole('heading',{name:'Stop painful exercise.'}).count()===0,'guidance is not an exercise slide');await presenter.getByRole('button',{name:'Next',exact:true}).click();}
   await presenter.getByRole('button',{name:'Next',exact:true}).click();
   await presenter.getByRole('heading',{name:'Split Squat'}).waitFor();
   ok((await presenter.innerText()).includes('2 × 8/leg'),`parent/${width}: full-screen dose preserved`);
   ok((await presenter.innerText()).includes('Only if pain-free'),`parent/${width}: full-screen condition visible`);
   await presenter.getByRole('button',{name:'Close',exact:true}).click();
  }
  if(refined){
   await page.goto(base+'/#/hub/athlete');const dashboard=page.locator('.ph-hub[data-parent-refined="true"]');await dashboard.waitFor();
   ok(await dashboard.locator('.ph-weeks > *').count()===3,'rolling selector shows three weeks');ok(await dashboard.locator('.ph-weeks [aria-current]').textContent()==='W13','published week unchanged');ok(await dashboard.locator('.ph-week-unavailable').count()===2,'unreleased weeks remain locked');
   ok(await dashboard.getByText('Mandatory',{exact:true}).count()===0,'redundant requirement removed');ok(await page.getByText('Redundant weekly focus',{exact:true}).count()===0,'redundant focus removed');
   await dashboard.getByRole('heading',{name:'My Progress'}).waitFor();
   const progress=dashboard.locator('.qa14-progress');
   const tile=progress.locator('.qa14-progress-tile');
   ok(await tile.count()===1,'only the verified assessment appears in the summary');
   ok(await tile.getByText('+11.1%',{exact:true}).isVisible(),'verified baseline improvement appears before expanding');
   const disclosure=progress.locator('details.qa14-disclosure');
   ok(!(await disclosure.evaluate(el=>el.open)),'full progression is collapsed on entry');
   await disclosure.locator('summary').click();
   const card=disclosure.locator('.qa14-progress-metric');
   ok(await card.count()===1,'missing or unauthorized assessments are not invented');
   ok(await card.getByRole('heading',{name:'Standing vertical',exact:true}).isVisible(),'verified assessment identity retained');
   ok(await card.getByText('Started: 18 in',{exact:true}).isVisible(),'actual baseline is visible after expanding');
   ok(await card.getByText('Now: 20 in',{exact:true}).isVisible(),'actual current result is visible after expanding');
   ok(await card.getByText('+11.1%',{exact:true}).isVisible(),'actual percentage improvement is retained');
   ok(await progress.getByText(/99 in|private metric|fixture private note/i).count()===0,'draft results and private fields never render');
   await dashboard.getByRole('link',{name:'Quick View',exact:true}).click();await page.locator('.hub-athlete-one-sheet').waitFor();
   await page.goto(base+'/#/hub/routines');
   const warmupLink=page.locator('a.hub-card[href="#/hub/routines/day/d1/0"]');await warmupLink.waitFor();ok((await warmupLink.innerText()).includes('My Warm-Up'),'assigned warm-up card resolves to scoped routine');
   await warmupLink.click();await page.waitForURL('**/#/hub/routines/day/d1/0');
   await page.locator('.hub-athlete-session-title h1').filter({hasText:'My Warm-Up'}).waitFor();
   const warmupSheet=page.locator('.hub-field-session .hub-athlete-one-sheet');await warmupSheet.getByText('Ankle Rock',{exact:true}).waitFor();
   ok(await warmupSheet.getByText('Split Squat',{exact:true}).count()===0,'warm-up route only displays assigned preparation');
  }
  ok(errors.length===0,`${variant}/${width}: no browser errors: ${errors}`);
  await context.close();
 }
 console.log(`Plain-language browser QA: ${checks} checks passed across parent, private athlete, school and professional at 390/1440px.`);
 }finally{await browser.close();server.close();}
})().catch(error=>{console.error(error);process.exit(1);});
