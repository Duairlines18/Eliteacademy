// Native Hub dialog, synthetic data only. Artifacts never contain real athletes or private educational copy.
import assert from 'node:assert/strict';
import {readFileSync,mkdirSync} from 'node:fs';
import {chromium} from 'playwright';
import {projected,phaseIds,visualIds,flightIds,pathIds,codes,pending} from './lj-v22-fixture.mjs';
const browser=await chromium.launch({headless:true});
const origin='https://lj-fixture.test';
const staticPaths=new Set(['/hub-delivery/performance-hub.js','/hub-delivery/performance-hub.css','/hub/specialist-toolkits/assigned.html','/hub/specialist-toolkits/preview.css','/hub/specialist-toolkits/preview.mjs','/hub/specialist-toolkits/lesson-core.mjs']);
const harness='<!doctype html><html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/hub-delivery/performance-hub.css"><body><main id="hub-root"><section class="hub-shell"><div class="ph-hub"><button id="open">Open fixture toolkit</button></div></section></main><script src="/hub-delivery/performance-hub.js"></script></body></html>';
let count=0;
try{
 for(const role of ['coach','athlete'])for(const theme of ['saints','institution'])for(const width of [390,1280]){
  const e=projected(role),page=await browser.newPage({viewport:{width,height:844}});
  const errors=[];let edgeCalls=0;
  page.on('pageerror',x=>errors.push(x.message));
  await page.route('**/*',async r=>{
   const url=new URL(r.request().url());
   if(url.pathname.includes('/functions/v1/')){edgeCalls++;return r.abort();}
   if(url.origin!==origin)return r.abort();
   if(url.pathname==='/harness')return r.fulfill({contentType:'text/html',body:harness});
   if(staticPaths.has(url.pathname))return r.fulfill({contentType:url.pathname.endsWith('.html')?'text/html':url.pathname.endsWith('.css')?'text/css':'application/javascript',body:readFileSync(url.pathname.slice(1),'utf8')});
   return r.abort();
  });
  await page.goto(origin+'/harness');
  await page.evaluate(({e,role,theme})=>{
   const shell=document.querySelector('.hub-shell'),host=document.querySelector('.ph-hub'),trigger=document.getElementById('open');
   shell.dataset.schoolTheme=theme;
   shell.style.setProperty('--school-accent',theme==='saints'?'#901a2d':'#245d86');
   shell.style.setProperty('--school-soft',theme==='saints'?'#fff3f3':'#edf5fb');
   shell.style.setProperty('--school-line','#dddddd');
   host.dataset[role==='coach'?'coachLayout':'athleteLayout']='saints';
   trigger.onclick=()=>window.DuPerformanceHub.openAssignedLesson(host,e,role,6,trigger);
  },{e,role,theme});
  await page.locator('#open').click();const frame=page.frameLocator('.ph-lesson iframe');
  await frame.locator('.event-title').waitFor();
  assert.equal(await frame.locator('.event-title').innerText(),'Master the Art of Long Jump');
  assert.equal(await frame.locator('body').getAttribute('data-school-theme'),theme);
  assert.equal(await frame.locator('body').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(255, 255, 255)');
  assert.equal(await frame.locator('body').evaluate(el=>getComputedStyle(el).getPropertyValue('--lesson-accent').trim()||getComputedStyle(el).getPropertyValue('--gold-soft').trim()),theme==='saints'?'#901a2d':'#245d86');
  const noClip=async()=>{
   assert.ok(await frame.locator('html').evaluate(el=>el.scrollWidth<=innerWidth+1),'lesson fits iframe');
   const boxes=await page.evaluate(()=>{const a=document.querySelector('.ph-lesson-toolbar').getBoundingClientRect(),b=document.querySelector('.ph-lesson iframe').getBoundingClientRect();return {toolbar:a.bottom,top:b.top,bottom:b.bottom,height:innerHeight};});
   assert.ok(boxes.top>=boxes.toolbar-1&&boxes.bottom<=boxes.height+1,'toolbar and iframe do not overlap or clip');
   assert.equal(await frame.locator('#approach-form,#mark-form,input[type=number],#adjust-output').count(),0);
  };
  const shot=async name=>{if(process.env.QA_SCREENSHOT_DIR){mkdirSync(process.env.QA_SCREENSHOT_DIR,{recursive:true});await page.screenshot({path:process.env.QA_SCREENSHOT_DIR+'/lj-v22-'+role+'-'+theme+'-'+width+'-'+name+'.png'});}};
  const go=async key=>frame.locator('[data-go="'+key+'"]').first().click();
  const back=async()=>frame.locator('#qa-back').click();
  assert.equal(await frame.locator('.learning-grid .learning-tile').count(),6);
  await noClip();await shot('home');
  await go('understand');
  for(let i=0;i<phaseIds.length;i++){
   const lesson=frame.locator('.tj-lesson');assert.equal(await lesson.getAttribute('data-phase'),phaseIds[i]);
   assert.equal(await lesson.locator('.tj-phase-photo').count(),0);assert.equal(await lesson.locator('.lj-photo-fallback').count(),1);
   assert.equal(await lesson.locator('.tj-v22-phase ul li').count(),3);
   assert.equal(await lesson.locator('.tj-pending').count(),1);assert.equal(await lesson.locator('.tj-reserved-video').count(),2);
   assert.equal(await lesson.locator('.tj-reserved-video a,.tj-reserved-video button,.tj-reserved-video iframe,.tj-reserved-video video').count(),0);
   assert.equal(await frame.locator('[role=progressbar]').getAttribute('aria-valuenow'),String(i+1));
   await noClip();if(i===1)await shot('understand');
   if(i<4)await go('understand:'+phaseIds[i+1]);
  }
  await go('visualise');assert.equal(await frame.locator('.tj-v22-lessons button').count(),7);
  for(const id of visualIds){
   await go('visualise:'+id);
   assert.equal(await frame.locator('.tj-visual-lesson').getAttribute('data-visual-lesson'),id);
   if(id==='penultimate'||id==='takeoff'){
    assert.match(await frame.locator('.lj-final-contacts span').first().innerText(),/^R/);
    await go('visualise:'+id+'-R');assert.match(await frame.locator('.lj-final-contacts span').first().innerText(),/^L/);
    if(id==='penultimate')await shot('penultimate');
   }
   if(id==='flight'){
    for(const flight of flightIds){await go('visualise:flight-'+flight);assert.equal(await frame.locator('[data-flight-technique]').getAttribute('data-flight-technique'),flight);assert.equal(await frame.locator('[data-flight-technique] .tj-reserved-video').count(),2);await noClip();}
    await shot('flight');
   }
   if(id==='mark')assert.equal(await frame.locator('.tj-visual-lesson summary').filter({hasText:'Fixture scenario'}).count(),4);
   await noClip();
  }
  await go('apply');assert.equal(await frame.locator('.tj-paths [data-go]').count(),8);
  assert.equal(await frame.locator('[data-provisional-code]').count(),6);
  assert.deepEqual((await frame.locator('[data-provisional-code]').evaluateAll(es=>es.map(e=>e.dataset.provisionalCode))).sort(),[...pending].sort());
  const seen=new Set();
  for(const id of pathIds){
   await go('resource:'+id);const path=frame.locator('.tj-v22-path');assert.equal(await path.getAttribute('data-pathway'),id);
   for(const code of await path.locator('[data-exercise-code]').evaluateAll(es=>es.map(e=>e.dataset.exerciseCode)))seen.add(code);
   assert.equal(await path.locator('.lj-provisional .tj-video,.lj-provisional iframe,.lj-provisional video').count(),0);
   assert.equal(await path.getByText('Coach observation guidance',{exact:true}).count(),role==='coach'?1:0);
   assert.equal(await path.locator('.tj-reserved-video').count(),2);
   await noClip();if(id===pathIds[0])await shot('apply');await back();
  }
  assert.deepEqual([...seen].sort(),[...codes].sort());
  await back();await back();await back(); // Apply -> Visualise -> Understand -> Home
  await go('competition');assert.equal(await frame.locator('[data-tj-check]').count(),9);await frame.locator('[data-tj-check]').first().check();await noClip();await shot('competition');await back();
  await go('plan');let links=0;
  for(let i=0;i<4;i++){await go('plan:'+i);for(let j=0;j<2;j++){const link=frame.locator('.resource-tile').nth(j),id=e.weeks[i].resources[j].pathwayId;assert.equal(await link.getAttribute('data-go'),'resource:'+id);await link.click();assert.equal(await frame.locator('.tj-v22-path').getAttribute('data-pathway'),id);links++;await back();}await noClip();}
  assert.equal(links,8);await back();await go('reflect');await frame.locator('#tj-review [name=phase]').selectOption('Penultimate');await frame.locator('#tj-review [name=observation]').fill('Synthetic observation');await frame.locator('#tj-review [name=cue]').selectOption('Fixture cue one');await frame.locator('#tj-review [name=next]').fill('Synthetic next step');assert.match(await frame.locator('#tj-review-summary').innerText(),/Synthetic next step/);
  await page.getByRole('button',{name:'Close lesson'}).click();await page.locator('.ph-lesson').waitFor({state:'detached'});assert.equal(await page.locator('#open').evaluate(el=>el===document.activeElement),true);
  assert.equal(edgeCalls,0,'assigned renderer cannot request restricted content');assert.deepEqual(errors,[]);count++;await page.close();
 }
 console.log('LJ v2.2: '+count+' role/theme/viewport scenarios; five phases, seven visual lessons, four flight styles, eight pathways, eight active mappings, six provisional resources, eight original links, nine checklist items, read-only reflection and responsive checks passed.');
}finally{await browser.close();}
