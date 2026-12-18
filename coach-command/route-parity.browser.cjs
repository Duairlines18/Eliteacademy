'use strict';
// Synthetic authenticated coach records; no live athlete data or writes.
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const fs=require('node:fs/promises');
const path=require('node:path');
const {chromium,webkit}=require('playwright');
(async()=>{
 const server=spawn(process.execPath,['supabase/qa/school-browser-fixture.mjs'],{stdio:['ignore','pipe','inherit']});
 await new Promise((resolve,reject)=>{server.stdout.once('data',resolve);server.once('exit',code=>reject(Error('Fixture exited '+code)));});
 let browser;
 let checks=0;
 const evidence=process.env.DU_COACHING_EVIDENCE;
 if(evidence)await fs.mkdir(evidence,{recursive:true});
 async function verifyPrintPages(page,name,expected){
  await page.emulateMedia({media:'print'});
  const pdf=await page.pdf({path:evidence?path.join(evidence,name+'.pdf'):undefined,format:'A4',preferCSSPageSize:true});
  await page.emulateMedia({media:'screen'});
  // Chromium emits the page dictionaries outside its compressed content streams.
  assert.equal((pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length,expected,name+' pagination');
  checks++;
 }
 try{
  if(process.env.DU_COACH_PRINT_WEBKIT==='1'){
   browser=await webkit.launch({headless:true});
   const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
   await page.route('**/*',route=>new URL(route.request().url()).origin==='http://127.0.0.1:4173'?route.continue():route.abort());
   await page.goto('http://127.0.0.1:4173/qa/staff#/hub/staff');
   await page.getByRole('heading',{name:'Hi, Coach Dube',exact:true}).waitFor();
   await page.evaluate(()=>{window.__printCalls=0;window.print=()=>{window.__printCalls++;};});
   const preview=page.locator('.ducc .print-sheet');
   await page.getByRole('button',{name:'Print week',exact:true}).click();
   await preview.getByText('DU AIRLINES ELITE ACADEMY',{exact:true}).waitFor({state:'visible'});
   assert.equal(await preview.locator('.print-day').count(),3);
   const print=preview.getByRole('button',{name:'Print or save PDF',exact:true});
   await print.click();
   assert.equal(await page.evaluate(()=>window.__printCalls),1);
   await page.emulateMedia({media:'print'});
   assert.ok(await preview.isVisible());
   assert.equal(await print.isVisible(),false);
   await page.emulateMedia({media:'screen'});
   await preview.getByRole('button',{name:'Back to workout',exact:true}).click();
   assert.ok(await page.getByRole('heading',{name:'Hi, Coach Dube',exact:true}).isVisible());
   console.log('Coach print preview and print dispatch passed in WebKit at phone width.');
   return;
  }
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:JSON.parse(process.env.CHROMIUM_ARGS||'[]')});
  for(const [width,height] of [[320,740],[390,844],[768,1024],[1440,810]]){
   const page=await browser.newPage({viewport:{width,height}}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',r=>{
    const url=new URL(r.request().url());
    if(url.origin==='http://127.0.0.1:4173')return r.continue();
    if(url.origin==='https://www.youtube-nocookie.com')
      return r.fulfill({contentType:'text/html',body:'<!doctype html><button onclick="document.documentElement.requestFullscreen()">Full screen</button>'});
    return r.abort();
   });
   for(const route of ['staff','current-week','session/fixture-day-2']){
    await page.goto('http://127.0.0.1:4173/qa/staff#/hub/'+route);
    if(route==='staff'){
     const hub=page.locator('.ph-hub');
     await hub.getByRole('heading',{name:'Hi, Coach Dube',exact:true}).waitFor();
     assert.equal(await hub.getByRole('button',{name:/^Day [1-3]$/}).count(),3);checks++;
     await hub.getByRole('button',{name:'Day 2',exact:true}).click();
     assert.equal(await hub.getByRole('button',{name:'Day 2',exact:true}).getAttribute('aria-pressed'),'true');checks++;
     const link=hub.getByRole('link',{name:'View coaching session →',exact:true});
     assert.equal(await link.getAttribute('href'),'#/hub/session/fixture-day-2');checks++;
     await link.click();
     await page.getByRole('heading',{name:'Full Workout',exact:true}).waitFor();
     assert.ok((await page.locator('.ducc .workout-head').innerText()).includes('Capacity and control'));checks++;
     await page.goto('http://127.0.0.1:4173/qa/staff#/hub/staff');
     await hub.getByRole('heading',{name:'Hi, Coach Dube',exact:true}).waitFor();
     await page.getByRole('link',{name:'Coach workspace',exact:true}).click();
     assert.equal(new URL(page.url()).hash,'#/hub/current-week');checks++;
    }
    await page.locator('.ducc').waitFor({timeout:5000});
    // Hub startup schedules a second render after its account recovery check.
    await page.waitForTimeout(200);
    if(!route.startsWith('session/')){
     await page.getByRole('heading',{name:'Hi, Coach Dube',exact:true}).waitFor();
     assert.ok(await page.getByText('Synthetic browser test only.',{exact:true}).isVisible());checks++;
     assert.deepEqual(await page.locator('.ducc h1, .ducc .hub-premium-standard, .ducc .hub-parent-week-focus, .ducc .week-head').evaluateAll(nodes=>nodes.map(node=>node.tagName==='H1'?'heading':node.classList.contains('hub-premium-standard')?'standard':node.classList.contains('hub-parent-week-focus')?'focus':'days')),['heading','standard','focus','days']);
     if(evidence&&route==='staff'&&[390,1440].includes(width))
      await page.locator('.ducc').screenshot({path:path.join(evidence,'school-week-'+width+'.png')});
     await page.locator('.ducc [data-day="1"]').click();
    }
    await page.getByRole('heading',{name:'Full Workout',exact:true}).waitFor();
    assert.ok(await page.locator('.ducc').innerText().then(t=>t.includes('Capacity and control')),'requested day opens');checks++;
    await page.evaluate(()=>{Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async t=>window.__copied=t}})});
    await page.locator('.ducc [data-action="copy"]').first().click();
    const copied=await page.evaluate(()=>window.__copied);
    assert.match(copied,/^\*AMDG\*\n\*ST GEORGE’S COLLEGE\*\nDU AIRLINES ELITE ACADEMY\n/);checks++;
    if(route==='staff'&&width===390){
     await page.evaluate(()=>{navigator.clipboard.writeText=async()=>{throw Error('Clipboard unavailable')};});
     await page.locator('.ducc [data-action="copy"]').click();
     assert.equal(await page.getByRole('textbox',{name:'Workout text to copy'}).inputValue(),copied);checks++;
     await page.evaluate(()=>{navigator.clipboard.writeText=async t=>window.__copied=t;});
    }
    assert.match(copied,/WARM-UP\n1\. A-March — 2 × 8 · Rest: 30 seconds/);checks++;
    assert.match(copied,/Snap Down — 3 × 3 · Rest: 60 seconds/);checks++;
    assert.doesNotMatch(copied,/How to do it|Watch for|Move smoothly|Stay balanced/);assert.equal((copied.match(/https:\/\//g)||[]).length,1);assert.match(copied,/#\/hub\/session\//);checks++;
    const selector=page.getByRole('group',{name:'Coaching view'});
    const workout=selector.getByText('Workout',{exact:true});
    const present=selector.getByRole('button',{name:'Present Workout',exact:true});
    const sections=page.locator('.ducc .workout-section');
    assert.equal(await workout.getAttribute('aria-current'),'true');checks++;
    const rows=sections.locator('.row-heading');
    const rowText=await rows.allTextContents();
    assert.equal(rowText.length,1);
    assert.match(rowText[0],/Snap Down.*3 × 3.*60 seconds/);
    assert.ok(await page.getByRole('link',{name:'Open warm-up →'}).isVisible());
    assert.equal(await page.locator('.ducc .learn-card[open], .ducc iframe').count(),0);
    assert.deepEqual(await selector.locator(':scope > *').allTextContents(),['Workout','Present Workout']);checks++;
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));checks+=5;
    if(evidence&&route==='staff'){
     await page.locator('.ducc').screenshot({path:path.join(evidence,'workout-'+width+'.png')});
     if(width===1440)await fs.writeFile(path.join(evidence,'Copy-Workout.txt'),copied+'\n');
    }
    const cards=sections.locator('.learn-card');
    const detail=cards.last();
    assert.equal(await cards.evaluateAll(nodes=>nodes.every(el=>!el.open)),true);checks++;
    assert.equal(await detail.locator('.learn-guidance').isVisible(),false);checks++;
    assert.doesNotMatch((await sections.allInnerTexts()).join(' '),/Stop if pain increases/,'collapsed Workout keeps drill guidance inside the row');checks++;
    await detail.locator('summary').focus();
    await page.keyboard.press('Enter');
    assert.equal(await detail.evaluate(el=>el.open),true);checks++;
    assert.equal(await cards.count(),1);checks++;
    assert.match(await detail.locator('.learn-guidance').innerText(),/Stay balanced\./);
    assert.match(await detail.locator('.learn-guidance').innerText(),/Watch for Stop if pain increases\./);checks++;
    assert.match(await detail.locator('.learn-guidance').innerText(),/Drop quickly into a shallow landing\./);checks+=2;
    const playDemo=detail.getByRole('button',{name:'Play Snap Down demonstration'});
    assert.ok(await playDemo.evaluate(el=>el.compareDocumentPosition(el.closest('.learn-body').querySelector('.learn-guidance'))&Node.DOCUMENT_POSITION_FOLLOWING));checks++;
    if(evidence&&route==='staff')await page.locator('.ducc').screenshot({path:path.join(evidence,'exercise-details-'+width+'.png')});
    await playDemo.click();
    assert.match(await detail.locator('iframe').getAttribute('src'),/Dv6blgFNo28/);checks++;
    if(route==='staff'){
     await detail.frameLocator('iframe').getByRole('button',{name:'Full screen'}).waitFor();
     await page.waitForLoadState('networkidle');
     const state=await detail.evaluate(el=>({hash:location.hash,top:window.scrollY}));
     await page.evaluate(()=>{
      const originalNow=Date.now;
      Date.now=()=>originalNow()+61_000;
      window.dispatchEvent(new Event('focus'));
      document.dispatchEvent(new Event('visibilitychange'));
      window.dispatchEvent(new PopStateEvent('popstate'));
      Date.now=originalNow;
     });
     await page.waitForLoadState('networkidle');
     assert.equal(await detail.locator('iframe').count(),1,'returning focus keeps the selected coach workout and playing demo');
     assert.equal(new URL(page.url()).hash,state.hash);
     const afterFocus=await page.evaluate(()=>window.scrollY);
     assert.ok(Math.abs(afterFocus-state.top)<=2,`returning focus keeps the coach workout scroll (${state.top} → ${afterFocus})`);
     checks+=3;
    }
    assert.equal(await detail.evaluate(el=>el.open),true);checks++;
    await detail.locator('summary').click();
    await detail.locator('iframe').waitFor({state:'detached'});checks++;
    await detail.locator('summary').click();
    assert.equal(await detail.evaluate(el=>el.open),true);checks++;
    await page.locator('.ducc [data-action="copy"]').click();
    assert.equal(await page.evaluate(()=>window.__copied),copied);checks++;
    await page.evaluate(()=>{window.__printCalls=0;window.print=()=>{window.__printCalls++;};});
    const preview=page.locator('.ducc .print-sheet');
    const printNow=preview.getByRole('button',{name:'Print or save PDF',exact:true});
    const closePrint=preview.getByRole('button',{name:'Back to workout',exact:true});
    await page.locator('.ducc [data-action="print"]').click();
    assert.equal(await page.locator('.print-day').count(),1);checks++;
    assert.ok((await page.locator('.print-day').textContent()).includes('Capacity and control'));checks++;
    assert.ok(await preview.getByText('DU AIRLINES ELITE ACADEMY',{exact:true}).isVisible());checks++;
    assert.equal(await page.evaluate(()=>window.__printCalls),0);checks++;
    await printNow.click();
    assert.equal(await page.evaluate(()=>window.__printCalls),1);checks++;
    const printDay=await page.locator('.print-day').textContent();
    assert.match(printDay,/A-March — 2 × 8 · Rest: 30 seconds.*Snap Down — 3 × 3 · Rest: 60 seconds/);checks++;
    assert.doesNotMatch(printDay,/How to do it|Watch for|Move smoothly|Stay balanced|Demo:/);checks++;
    if(route==='staff'&&width===1440)await verifyPrintPages(page,'Print-Day',1);
    await closePrint.click();
    assert.ok(await page.locator('.ducc [data-action="print"]').evaluate(e=>e===document.activeElement));checks++;
    await page.locator('.ducc [data-action="print-week"]').click();
    assert.equal(await page.locator('.print-day').count(),3);checks++;
    if(route==='staff'&&width===1440)await verifyPrintPages(page,'Print-Week',1);
    await page.emulateMedia({media:'print'});
    assert.equal(await preview.isVisible(),true);
    assert.equal(await printNow.isVisible(),false);checks++;
    assert.equal(await page.locator('.ducc main').isVisible(),false);
    assert.equal(await page.locator('#schoolAttendanceRoot').isVisible(),false);
    assert.equal(await page.locator('.hub-shell > :not(.hub-main), .hub-wrap > :not(#du-coach-command-root)').evaluateAll(nodes=>nodes.every(node=>getComputedStyle(node).display==='none')),true);checks+=4;
    await page.emulateMedia({media:'screen'});
    await closePrint.click();
    await page.locator('.ducc [data-action="present"]').click();
    await page.getByRole('region',{name:'Workout presentation'}).waitFor();
    assert.equal(await page.locator('.ducc .roster').count(),0);checks++;
    const presenter=page.getByRole('region',{name:'Workout presentation'});
    assert.equal(await presenter.locator('.presentation-progress').textContent(),'1 of 2');checks++;
    assert.ok(await presenter.getByRole('button',{name:'Previous',exact:true}).isDisabled());checks++;
    await presenter.getByText('Export',{exact:true}).click();
    await presenter.getByRole('button',{name:'Copy complete workout',exact:true}).click();
    assert.equal(await page.evaluate(()=>window.__copied),copied);checks++;
    await presenter.getByRole('button',{name:'Print this day',exact:true}).click();
    assert.equal(await page.locator('.print-day').textContent(),printDay);checks++;
    await closePrint.click();
    await presenter.getByRole('button',{name:'Print week',exact:true}).click();
    assert.equal(await page.locator('.print-day').count(),3);checks++;
    await page.keyboard.press('Escape');
    await presenter.getByText('Export',{exact:true}).click();
    await page.keyboard.press('ArrowRight');
    assert.equal(await presenter.locator('.presentation-progress').textContent(),'2 of 2');checks++;
    const projection=await presenter.innerText();
    for(const value of ['3 × 3','60 seconds','Stay balanced.','Drop quickly into a shallow landing.'])assert.ok(projection.includes(value),value);
    assert.ok(!(await presenter.locator('.presentation-guidance').innerText()).includes('Practise balanced landings.'));
    assert.ok(await page.locator('.ducc .presentation').evaluate(el=>el.scrollWidth<=el.clientWidth));checks+=6;
    if(evidence&&route==='staff')await page.screenshot({path:path.join(evidence,'projector-'+width+'.png')});
    const detailToggle=presenter.getByText('Coach Details',{exact:true});
    await detailToggle.click();
    assert.ok(await presenter.getByText('Practise balanced landings.',{exact:false}).isVisible());checks++;
    await detailToggle.click();
    assert.match(await presenter.locator('.presentation-stage img').getAttribute('src'),/Dv6blgFNo28\/hqdefault\.jpg$/);checks++;
    await presenter.getByRole('button',{name:'Play Snap Down demonstration',exact:true}).click();
    const video=presenter.locator('.presentation-stage iframe');
    assert.match(await video.getAttribute('src'),/Dv6blgFNo28\?autoplay=1&playsinline=1$/);checks++;
    assert.ok(await video.evaluate(e=>e.clientHeight>e.clientWidth&&e.clientWidth>=200));checks++;
    assert.match(await presenter.getByRole('link',{name:'open it on YouTube'}).getAttribute('href'),/shorts\/Dv6blgFNo28$/);checks++;
    assert.equal(await video.evaluate(e=>e.allowFullscreen),true);checks++;
    const player=presenter.frameLocator('.presentation-stage iframe');
    await player.getByRole('button',{name:'Full screen'}).click();
    await page.waitForFunction(()=>document.fullscreenElement?.matches('.presentation-stage iframe'));checks++;
    await page.evaluate(()=>document.exitFullscreen());
    await presenter.getByRole('button',{name:'Previous',exact:true}).click();
    assert.equal(await video.count(),0);checks++;
    assert.equal(await presenter.locator('.presentation-progress').textContent(),'1 of 2');checks++;
    await page.keyboard.press('ArrowRight');
    assert.equal(await presenter.locator('.presentation-progress').textContent(),'2 of 2');checks++;
    await page.keyboard.press('ArrowLeft');
    assert.ok(await presenter.getByRole('heading',{name:'A-March',exact:true}).isVisible());checks++;
    await page.keyboard.press('Escape');
    await page.getByRole('heading',{name:'Full Workout',exact:true}).waitFor();
    assert.ok((await page.locator('.ducc .workout-head').innerText()).includes('Capacity and control'));checks++;
    assert.equal(await workout.getAttribute('aria-current'),'true');checks++;
    assert.equal(await detail.evaluate(el=>el.open),true);checks++;
    assert.equal(await present.evaluate(el=>el===document.activeElement),true);checks++;
    if(route==='staff'){
     await page.locator('.ducc [data-day="2"]').click();
     assert.ok((await page.locator('.ducc .workout-head').innerText()).includes('OPTIONAL EXTRA'));checks++;
     assert.equal(await workout.getAttribute('aria-current'),'true');checks++;
     const recovery=sections.locator('.workout-row').last();
     assert.match(await recovery.innerText(),/Walk easily for 2 minutes/);checks++;
     assert.equal(await recovery.locator('[data-play-demo]').count(),0);checks++;
     await page.locator('.ducc [data-action="present"]').click();
     const workoutRoute=new URL(page.url()).hash;
     await page.evaluate(()=>{
      const originalNow=Date.now;
      Date.now=()=>originalNow()+61_000;
     });
     for(const [heading,tokens] of [
      ['Sprint technique',['3 × 40 m at 75%','Walk back.']],
      ['Jump technique',['Broad Jump + Stick','2 × 3','60 seconds']],
      ['Strength',['Step-Up','2 × 6 per side','45 seconds']],
      ['Mobility',['Ankle Rock','1 × 8 per side']],
      ['Recovery',['Walk easily for 2 minutes.']],
     ]){
      assert.equal((await page.locator('.presentation-block').textContent()).split(' · ')[0],heading);checks++;
      const slide=await page.locator('.presentation').innerText();
      for(const token of tokens){assert.ok(slide.includes(token),token);checks++;}
      if(heading==='Strength'){
       await presenter.getByRole('button',{name:'Play Step-Up demonstration'}).click();
       await presenter.locator('iframe').waitFor();
       await page.evaluate(()=>{
        window.dispatchEvent(new Event('focus'));
        document.dispatchEvent(new Event('visibilitychange'));
       });
       await page.waitForTimeout(200);
       assert.equal(await presenter.locator('.presentation-progress').textContent(),'3 of 5');
       assert.equal(await presenter.locator('iframe').count(),1);
       checks+=2;
      }
      assert.equal(new URL(page.url()).hash,workoutRoute);checks++;
      if(heading==='Recovery'){assert.ok(slide.includes('No video for this exercise.'));checks++;}
      const next=page.locator('.presentation [data-action="next-slide"]');
      if(await next.isEnabled())await next.click();
     }
     const previous=presenter.getByRole('button',{name:'Previous',exact:true});
     await previous.click();
     await previous.click();
     assert.equal(await presenter.locator('.presentation-progress').textContent(),'3 of 5');checks++;
     await page.locator('.ducc [data-action="exit-present"]').click();
     assert.ok((await page.locator('.ducc .workout-head').innerText()).includes('Optional technique and recovery'));checks++;
    }
    await page.locator('.ducc [data-day="0"]').click();
    assert.ok((await page.locator('.ducc .workout-head').innerText()).includes('Movement foundations'));checks++;
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'fits viewport');checks++;
    await page.locator('.ducc [data-action="back"]').click();
    await page.locator('.ph-hub').getByRole('heading',{name:'Hi, Coach Dube',exact:true}).waitFor();checks++;
    assert.equal(new URL(page.url()).hash,'#/hub/staff');checks++;
   }
   await page.goto('http://127.0.0.1:4173/qa/01#/hub/session/fixture-day-1');
   await page.locator('.hub-athlete-one-sheet').waitFor();
   assert.equal(await page.locator('.ducc').count(),0,'athlete route keeps its own view');checks++;
   if(evidence&&width===390)
    await page.locator('.hub-main').screenshot({path:path.join(evidence,'athlete-workout-390.png')});
   if(width===1440){
    await page.goto('http://127.0.0.1:4173/qa/staff#/hub/staff');
    await page.getByRole('link',{name:'Coach workspace',exact:true}).click();
    await page.locator('.ducc').waitFor();
    await page.waitForTimeout(200);
    // Exercise counts match the three published Saints days. Use synthetic doses and names.
    await page.evaluate(()=>{
     const exercises=Array.from({length:17},(_,i)=>({code:'test-'+i,title:'Single-leg jump and balance variation '+(i+1)}));
     const sessions=[17,17,11].map((count,i)=>({day:'Day '+(i+1),title:'Plyometrics and Stability',requirement:i===2?'Optional':'',prescriptions:exercises.slice(0,count).map((exercise,j)=>({
      exerciseCode:exercise.code,sectionTitle:['Warm-up','Jump technique','Stability'][Math.floor(j/6)],sectionOrder:Math.floor(j/6),
      dosage:'3 × 6 each side at 75%',rest:'60 seconds between sets',
     }))}));
     window.DuCoachCommand.mount(document.getElementById('du-coach-command-root'),{
      role:'staff',cohort:{name:'Synthetic school cohort',currentWeek:1},programme:{sessions},exercises,
     });
     window.print=()=>{};
    });
    await page.locator('.ducc [data-day="1"]').click();
    await page.locator('.ducc [data-action="print"]').click();
    assert.equal(await page.locator('.print-day li').count(),17);checks++;
    await verifyPrintPages(page,'Print-Day-17-rows',1);
    await page.locator('.ducc [data-action="close-print"]').click();
    await page.locator('.ducc [data-action="print-week"]').click();
    assert.equal(await page.locator('.print-day li').count(),45);checks++;
    await verifyPrintPages(page,'Print-Week-45-rows',1);
    await page.setViewportSize({width:1440,height:810});
    await page.evaluate(()=>{
     const exercise={code:'long-jump',title:'Single-Leg Broad Jump and Stick with Controlled Two-Foot Landing',videoUrl:'https://www.youtube.com/watch?v=Dv6blgFNo28'};
     const dosage='3 rounds of 6 repetitions at 75% effort with a deliberate three-second pause on each landing';
     window.DuCoachCommand.mount(document.getElementById('du-coach-command-root'),{
      role:'staff',cohort:{id:'wide-test',name:'Long-content fixture'},exercises:[exercise],
      programme:{sessions:[{id:'wide-test',title:'Projector layout test',prescriptions:[
       {exerciseCode:'long-jump',dosage,rest:'90 seconds between rounds',sectionTitle:'Main session',cues:'Hold each landing.'},
      ]}]},
     },{initialSessionId:'wide-test'});
    });
    await page.getByRole('button',{name:'Present Workout',exact:true}).click();
    const widePresenter=page.getByRole('region',{name:'Workout presentation'});
    assert.equal(await widePresenter.locator('.presentation-progress').textContent(),'1 of 1');checks++;
    assert.ok(await widePresenter.getByRole('button',{name:'Next',exact:true}).isDisabled());checks++;
    const wideBounds=await widePresenter.evaluate(e=>({width:e.clientWidth,scrollWidth:e.scrollWidth,height:e.clientHeight,scrollHeight:e.scrollHeight,layout:e.querySelector('.presentation-layout').getBoundingClientRect().height}));
    assert.ok(wideBounds.scrollWidth<=wideBounds.width&&wideBounds.scrollHeight<=wideBounds.height,JSON.stringify(wideBounds));checks++;
    for(const [width,height,columns] of [[390,844,1],[844,390,2],[768,1024,1],[1024,768,2],[1440,810,2]]){
     await page.setViewportSize({width,height});
     const layout=widePresenter.locator('.presentation-layout');
     assert.equal(await layout.evaluate(e=>getComputedStyle(e).gridTemplateColumns.split(' ').length),columns);checks++;
     assert.ok(await widePresenter.evaluate(e=>e.scrollWidth<=e.clientWidth));checks++;
     assert.equal(await widePresenter.locator('.dose').textContent(),'3 rounds of 6 repetitions at 75% effort with a deliberate three-second pause on each landing · Rest: 90 seconds between rounds');checks++;
    }
    await widePresenter.getByRole('button',{name:/Play Single-Leg Broad Jump/}).click();
    const widePlayer=widePresenter.locator('.presentation-stage iframe');
    assert.ok(await widePlayer.evaluate(e=>e.clientWidth>e.clientHeight));checks++;
    await widePresenter.getByRole('button',{name:'Exit presentation'}).click();
    await page.getByRole('heading',{name:'Full Workout',exact:true}).waitFor();
    assert.equal(await widePlayer.count(),0);checks++;

    await page.evaluate(()=>{
     const exercises=[{code:'ankle',title:'Ankle Rock'},{code:'step',title:'Step-Up',description:'Use a stable box.'}];
     window.DuCoachCommand.mount(document.getElementById('du-coach-command-root'),{
      role:'staff',cohort:{id:'mapped',name:'Reviewed demonstrations fixture'},exercises,
      programme:{sessions:[{id:'mapped',title:'Legacy instruction rows',itemSections:[{
       title:'Mobility and strength',items:['Ankle Rock, then Step-Up.','Walk easily for 2 minutes.'],
       videoLinks:[{itemIndex:0,title:'Ankle Rock',url:'https://www.youtube.com/shorts/6Dlac5mxD6k'},
        {itemIndex:0,title:'Step-Up',url:'https://www.youtube.com/shorts/Tdn9-s7-YPc'}],
      }]}]},
     },{initialSessionId:'mapped'});
    });
    const mappedCard=page.locator('.learn-card').first();
    await mappedCard.locator('summary').click();
    await mappedCard.getByRole('button',{name:'Step-Up',exact:true}).click();
    await mappedCard.getByRole('button',{name:'Play Step-Up demonstration'}).click();
    assert.match(await mappedCard.locator('iframe').getAttribute('src'),/Tdn9-s7-YPc/);checks++;
    await page.getByRole('button',{name:'Present Workout',exact:true}).click();
    assert.match(await widePresenter.locator('.presentation-stage img').getAttribute('src'),/6Dlac5mxD6k/);checks++;
    assert.equal(await widePresenter.locator('.presentation-guidance').count(),0);checks++;
    await widePresenter.getByRole('button',{name:'Step-Up',exact:true}).click();
    assert.equal(await widePresenter.getByRole('button',{name:'Step-Up',exact:true}).getAttribute('aria-pressed'),'true');checks++;
    await widePresenter.getByRole('button',{name:'Play Step-Up demonstration'}).click();
    assert.match(await widePlayer.getAttribute('src'),/Tdn9-s7-YPc/);checks++;
    await widePresenter.getByRole('button',{name:'Next',exact:true}).click();
    assert.ok(await widePresenter.getByText('No video for this exercise.').isVisible());checks++;
    assert.equal(await widePlayer.count(),0);checks++;

   }
   assert.deepEqual(errors,[]);checks++;
   await page.close();
  }
  console.log(checks+' coach route parity checks passed at phone, tablet and laptop widths.');
 }finally{if(browser)await browser.close();server.kill();}
})().catch(e=>{console.error(e);process.exit(1)});
