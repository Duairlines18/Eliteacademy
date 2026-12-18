'use strict';
const assert=require('node:assert/strict'),{spawn}=require('node:child_process'),{chromium,webkit,firefox,devices}=require('playwright');
(async()=>{
 const server=spawn(process.execPath,['supabase/qa/school-browser-fixture.mjs'],{stdio:['ignore','pipe','inherit'],env:{...process.env,SAINTS_QA_BOTH_TOOLKITS:'1'}});
 await new Promise((resolve,reject)=>{server.stdout.once('data',resolve);server.once('exit',code=>reject(Error('Fixture exited '+code)));});
 const profiles=[
  ['android-chrome',chromium,{...devices['Pixel 7']}],
  ['iphone-safari',webkit,{...devices['iPhone 13']}],
  ['ipad-safari',webkit,{...devices['iPad (gen 7)']}],
  ['desktop-chromium',chromium,{viewport:{width:1440,height:900}}],
  ['desktop-webkit',webkit,{viewport:{width:1366,height:768}}],
  ['desktop-firefox',firefox,{viewport:{width:1366,height:768}}],
  ['compact-android',chromium,{...devices['Pixel 7'],viewport:{width:320,height:640}}]
 ];
 const selected=profiles.filter(([name])=>!process.env.SAINTS_QA_PROFILE||process.env.SAINTS_QA_PROFILE===name);
 assert.ok(selected.length,'known browser profile');
 let checks=0;
 try{
  for(const [profile,engine,options] of selected){
   const browser=await engine.launch({headless:true});
   try{
    const context=await browser.newContext({...options,reducedMotion:'reduce'});
    const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:4173/')?r.continue():r.abort());
    await page.goto('http://127.0.0.1:4173/qa/staff#/hub/staff');
    const hub=page.locator('.ph-hub');await hub.getByRole('heading',{name:'My Toolkits',exact:true}).waitFor();
    const fits=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1);
    assert.ok(await fits(),profile+' coach home fits viewport');
    for(const [id,label] of [['PLYO','Plyometrics & Explosive Power'],['LJ','Long Jump · Specialist Coaching Toolkit'],['TJ','Triple Jump · Specialist Coaching Toolkit']]){
     const group=hub.locator('.ph-coach-education');
     await group.getByText(label,{exact:true}).click();
     const card=group.locator('.ph-education[data-event="'+id+'"]');
     assert.deepEqual(await card.locator('.ph-grid strong').allTextContents(),['Understand','Visualise','Apply','Competition','Develop','Reflect']);
     for(const name of ['Understand','Visualise','Apply','Competition','Develop','Reflect']){
      const trigger=card.getByRole('button',{name:new RegExp('^'+name)});await trigger.click();
      const dialog=hub.locator('.ph-lesson'),frame=dialog.frameLocator('iframe');
      await frame.locator('.event-title').waitFor({timeout:15000});
      assert.ok(await frame.locator('#specialist-app').innerText().then(t=>t.trim().length>30),id+' '+name+' content');
      assert.ok(await dialog.locator('iframe').evaluate(el=>el.getBoundingClientRect().height>300),'lesson viewport has real height');
      assert.equal(await frame.locator('body').getAttribute('data-school-theme'),'saints');
      assert.ok(await frame.locator('html').evaluate(el=>el.scrollWidth<=el.clientWidth+1),profile+' '+id+' '+name+' fits lesson viewport');
      if(id==='LJ'&&name==='Apply'){
       await frame.getByRole('button',{name:/Path Foundation/}).first().click();
       await frame.getByRole('heading',{name:'Foundation',exact:true}).waitFor();
       await frame.getByRole('button',{name:'‹ Back',exact:true}).click();
       await frame.getByRole('heading',{name:'Exercises with a purpose',exact:true}).waitFor();
       assert.equal(new URL(page.url()).hash,'#/hub/staff');checks++;
      }
      await dialog.getByRole('button',{name:'Close lesson'}).click();await dialog.waitFor({state:'detached'});
      assert.ok(await trigger.isVisible(),'close returns to correct toolkit');checks+=4;
     }
     await group.getByText(label,{exact:true}).click();
    }
    await hub.getByText('Long Jump · Specialist Coaching Toolkit',{exact:true}).click();
    await page.route('**/preview.mjs*',r=>r.abort());
    await hub.locator('.ph-education[data-event="LJ"]').getByRole('button',{name:/^Understand/}).click();
    let dialog=hub.locator('.ph-lesson');
    await dialog.getByText('Lesson could not load. Please retry.',{exact:true}).waitFor({timeout:16000});
    await page.unroute('**/preview.mjs*');
    await dialog.getByRole('button',{name:'Retry lesson'}).click();
    await dialog.frameLocator('iframe').locator('.event-title').waitFor({timeout:15000});
    await dialog.getByRole('button',{name:'Close lesson'}).click();await dialog.waitFor({state:'detached'});checks+=2;
    await hub.getByRole('button',{name:'Day 2',exact:true}).click();
    await hub.getByRole('link',{name:'View coaching session →',exact:true}).click();
    await page.getByRole('heading',{name:'Full Workout',exact:true}).waitFor();
    assert.deepEqual(await page.locator('.ducc .workout-section > h3').allTextContents(),['Plyometric skills']);
    assert.equal(await page.locator('.ducc .roster').count(),0);
    assert.ok(await fits(),profile+' workout fits viewport');
    await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async t=>window.__copied=t}}));
    await page.getByRole('button',{name:'Copy complete workout',exact:true}).click();
    assert.match(await page.evaluate(()=>window.__copied),/A-March — 2 × 8 · Rest: 30 seconds/);
    assert.match(await page.evaluate(()=>window.__copied),/Snap Down — 3 × 3 · Rest: 60 seconds/);
    await page.getByRole('link',{name:'Open warm-up →'}).click();
    await page.getByRole('heading',{name:'Mobility & Activation Warm-Up',exact:true}).waitFor();
    await page.getByRole('button',{name:'Copy warm-up',exact:true}).click();
    const warm=await page.evaluate(()=>window.__copied);
    assert.match(warm,/A-March — 2 × 8 · Rest: 30 seconds/);assert.doesNotMatch(warm,/Snap Down/);
    await page.getByRole('link',{name:'Continue to workout →',exact:true}).click();
    await page.getByRole('heading',{name:'Full Workout',exact:true}).waitFor();
    await page.getByRole('button',{name:'← Coach home',exact:true}).click();
    await hub.getByRole('heading',{name:'My Toolkits',exact:true}).waitFor();
    assert.equal(new URL(page.url()).hash,'#/hub/staff');assert.equal(await page.locator('.ducc .roster').count(),0);
    assert.equal(await hub.locator('#ph-attendance').count(),1);
    await hub.getByRole('link',{name:'Open Jumps Routines →',exact:true}).click();
    await page.waitForURL(url=>url.hash==='#/hub/routines');
    await page.getByRole('heading',{name:'Jumps Routines',exact:true,level:1}).waitFor();
    const warmCard=page.locator('.hub-grid a.hub-card').filter({has:page.getByRole('heading',{name:'Mobility & Activation Warm-Up',exact:true,level:3})}).filter({hasText:'Day 2'});
    await warmCard.waitFor({state:'visible'});
    assert.ok(await fits(),profile+' routines list fits viewport');
    await warmCard.click();
    await page.getByRole('heading',{name:'Mobility & Activation Warm-Up',exact:true,level:1}).waitFor();
    await page.getByRole('button',{name:'Copy warm-up',exact:true}).click();
    await page.waitForFunction(()=>document.querySelector('#saintsPreparationStatus')?.textContent==='Warm-up copied.');
    assert.equal(await page.evaluate(()=>window.__copied),warm,'same prescribed warm-up reached from routines and workout');
    assert.equal(errors.length,0,errors.join('; '));checks+=12;
    assert.ok(await fits(),profile+' routines fit viewport');
    console.log(profile+': toolkit, workout, retry, navigation, copy and responsive checks passed');
    await context.close();
    // Independent athlete session: no reuse of coach cookies, storage or grants.
    const ac=await browser.newContext({...options,reducedMotion:'reduce'});
    try{
     const ap=await ac.newPage(),ae=[];ap.on('pageerror',e=>ae.push(e.message));
     await ap.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:4173/')?r.continue():r.abort());
     await ap.goto('http://127.0.0.1:4173/qa/01#/hub/athlete');
     const ah=ap.locator('.ph-hub'),afits=()=>ap.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1);
     await ah.getByRole('heading',{name:'My Toolkits',exact:true}).waitFor();
     assert.equal(await ah.getAttribute('data-athlete-layout'),'saints');
     assert.equal(await ah.locator('.hub-athlete-compact-intro + .hub-premium-standard + .ph-coach-feedback + .hub-premium-routines + .ph-coach-education + .ph-panel').count(),1);
     assert.equal(await ah.getByRole('link',{name:/Athlete check-in/}).getAttribute('href'),'#/hub/feedback');
     assert.deepEqual(await ah.locator('.ph-coach-education .ph-education').evaluateAll(els=>els.map(el=>el.dataset.event)),['PLYO','LJ','TJ'],'both assigned jump athlete editions and companion plyometrics appear');
     assert.equal(await ah.getByRole('button',{name:/^Print/}).count(),0);
     assert.equal(await ah.locator('#ph-attendance,.ducc .roster').count(),0);
     assert.ok(await afits(),profile+' athlete dashboard fits');
     for(const [id,label] of [['PLYO','Plyometrics & Explosive Power'],['LJ','Long Jump · Specialist Athlete Toolkit'],['TJ','Triple Jump · Specialist Athlete Toolkit']]){
      await ah.getByText(label,{exact:true}).click();
      const card=ah.locator('.ph-education[data-event="'+id+'"]');
      assert.deepEqual(await card.locator('.ph-grid strong').allTextContents(),['Understand','Visualise','Apply','Competition','Develop','Reflect']);
      for(const name of ['Understand','Visualise','Apply','Competition','Develop','Reflect']){
       const trigger=card.getByRole('button',{name:new RegExp('^'+name)});await trigger.click();
       const dialog=ah.locator('.ph-lesson'),frame=dialog.frameLocator('iframe');
       await frame.locator('.event-title').waitFor({timeout:15000});
       assert.equal(await frame.locator('body').getAttribute('data-school-theme'),'saints');
       assert.doesNotMatch(await frame.locator('#specialist-app').textContent(),/Coach private|Observation and intervention|Coach observation & intervention/);
       assert.ok(await frame.locator('html').evaluate(el=>el.scrollWidth<=el.clientWidth+1),profile+' athlete lesson fits');
       await dialog.getByRole('button',{name:'Close lesson'}).click();await dialog.waitFor({state:'detached'});assert.ok(await trigger.isVisible());checks+=4;
      }
      await ah.getByText(label,{exact:true}).click();
     }
     await ap.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async t=>window.__copied=t}}));
     await ah.getByRole('button',{name:'Day 2',exact:true}).click();
     await ah.getByRole('button',{name:'Copy Workout',exact:true}).click();
     const combined=await ap.evaluate(()=>window.__copied);
     assert.match(combined,/A-March — 2 × 8 · Rest: 30 seconds/);
     assert.match(combined,/Snap Down — 3 × 3 · Rest: 60 seconds/);
     assert.ok(combined.indexOf('A-March')<combined.indexOf('Snap Down'),'warm-up before skills in combined copy');
     await ah.getByRole('link',{name:'View workout →',exact:true}).click();
     await ap.getByRole('heading',{name:'Day 2 · Capacity and control',exact:true}).waitFor();
     assert.equal(await ap.locator('[data-completion-toggle],#du-coach-command-root').count(),0);
     const warmup=ap.locator('.hub-school-workout .hub-athlete-warmup');
     assert.equal(await warmup.count(),1,'distinct warm-up in assigned workout');
     assert.ok(await warmup.getByText('A-March',{exact:true}).isVisible());
     await warmup.locator('summary').first().click();
     await ap.locator('.hub-school-workout .hub-athlete-warmup:not([open])').waitFor({state:'visible'});
     await warmup.getByText('A-March',{exact:true}).waitFor({state:'hidden'});
     assert.equal(await warmup.evaluate(el=>el.open),false,'warm-up collapses independently');
     assert.ok(await ap.getByText('Snap Down',{exact:true}).isVisible(),'main skills remain visible');
     await ap.locator('[data-athlete-copy]').click();
     const sheetCopy=await ap.evaluate(()=>window.__copied);
     assert.match(sheetCopy,/A-March — 2 × 8 · Rest: 30 seconds/);
     assert.match(sheetCopy,/Snap Down — 3 × 3 · Rest: 60 seconds/);
     assert.ok(sheetCopy.indexOf('A-March')<sheetCopy.indexOf('Snap Down'));
     const scarlet=async locator=>assert.equal(await locator.evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(144, 26, 45)');
     await scarlet(ap.locator('.hub-topbar'));
     await scarlet(ap.locator('.hub-private-view-options [aria-pressed="true"]'));
     await scarlet(ap.locator('[data-athlete-copy]'));
     await ap.getByRole('button',{name:'Full-screen demos',exact:true}).click();
     const demos=ap.getByRole('dialog',{name:'Exercise demos'});
     await scarlet(demos.getByRole('button',{name:'Close',exact:true}));
     await scarlet(demos.getByRole('button',{name:'Next',exact:true}));
     await demos.getByRole('button',{name:'Close',exact:true}).click();
     await demos.waitFor({state:'detached'});
     await ap.getByRole('link',{name:'← Back to Week'}).click();
     await ah.getByRole('heading',{name:'My Toolkits',exact:true}).waitFor();
     await ah.getByRole('link',{name:'Open My Routines →',exact:true}).click();
     await ap.getByRole('heading',{name:'My Routines',exact:true,level:1}).waitFor();
     const aw=ap.locator('.hub-grid a.hub-card').filter({has:ap.getByRole('heading',{name:'Mobility & Activation Warm-Up',exact:true,level:3})}).filter({hasText:'Day 2'});
     await aw.click();await ap.getByRole('heading',{name:'Mobility & Activation Warm-Up',exact:true,level:1}).waitFor();
     await ap.getByRole('button',{name:'Copy warm-up',exact:true}).click();
     await ap.waitForFunction(()=>document.querySelector('#saintsAthletePreparationStatus')?.textContent==='Warm-up copied.');
     const copied=await ap.evaluate(()=>window.__copied);assert.match(copied,/A-March — 2 × 8 · Rest: 30 seconds/);assert.doesNotMatch(copied,/Snap Down/);
     await ap.getByRole('link',{name:'Return to Today’s Workout →'}).click();await ap.getByRole('heading',{name:'Day 2 · Capacity and control',exact:true}).waitFor();
     assert.ok(await afits(),profile+' athlete workout fits');assert.deepEqual(ae,[]);checks+=12;
     console.log(profile+': athlete journey and role isolation passed');
    }finally{await ac.close();}
   }finally{await browser.close();}
  }
  console.log('Saints journey QA: '+checks+' cross-browser profile checks passed on synthetic authorised records.');
 }finally{server.kill();}
})().catch(e=>{console.error(e);process.exit(1);});
