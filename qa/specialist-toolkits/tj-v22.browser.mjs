// Exercise the real native lesson dialog and static renderer, using no private copy or media.
import assert from 'node:assert/strict';
import {readFileSync,mkdirSync} from 'node:fs';
import {chromium} from 'playwright';
import {projected,phaseIds,visualIds,pathIds,codes} from './tj-v22-fixture.mjs';
const browser=await chromium.launch({headless:true});
const origin='https://tj-fixture.test';
const staticPaths=new Set(['/hub-delivery/performance-hub.js','/hub-delivery/performance-hub.css','/hub/specialist-toolkits/assigned.html','/hub/specialist-toolkits/preview.css','/hub/specialist-toolkits/preview.mjs','/hub/specialist-toolkits/lesson-core.mjs','/qa/specialist-toolkits/core.mjs']);
const harness='<!doctype html><html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/hub-delivery/performance-hub.css"><body><main id="hub-root"><section class="hub-shell"><div class="ph-hub"><button id="open">Open fixture toolkit</button></div></section></main><script src="/hub-delivery/performance-hub.js"></script></body></html>';
let count=0;
try{
 for(const role of ['coach','athlete'])for(const theme of ['saints','institution'])for(const width of [390,1280]){
  const e=projected(role);
  const page=await browser.newPage({viewport:{width,height:844}});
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
  await page.locator('#open').click();
  const frame=page.frameLocator('.ph-lesson iframe');
  await frame.locator('.event-title').waitFor();
  assert.equal(await frame.locator('body').getAttribute('data-school-theme'),theme);assert.equal(await frame.locator('body').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(255, 255, 255)');
  assert.equal(await frame.locator('body').evaluate(el=>getComputedStyle(el).getPropertyValue('--lesson-accent').trim()||getComputedStyle(el).getPropertyValue('--gold-soft').trim()),theme==='saints'?'#901a2d':'#245d86');
  const noClip=async()=>{
   assert.ok(await frame.locator('html').evaluate(el=>el.scrollWidth<=innerWidth+1),'lesson fits iframe');
   const boxes=await page.evaluate(()=>{const a=document.querySelector('.ph-lesson-toolbar').getBoundingClientRect(),b=document.querySelector('.ph-lesson iframe').getBoundingClientRect();return {toolbar:a.bottom,top:b.top,bottom:b.bottom,height:innerHeight};});
   assert.ok(boxes.top>=boxes.toolbar-1&&boxes.bottom<=boxes.height+1,'toolbar and iframe do not overlap or clip');
  };
  const shot=async(name)=>{if(process.env.QA_SCREENSHOT_DIR){mkdirSync(process.env.QA_SCREENSHOT_DIR,{recursive:true});await page.screenshot({path:process.env.QA_SCREENSHOT_DIR+'/tj-v22-'+role+'-'+theme+'-'+width+'-'+name+'.png'});}};
  const back=async()=>frame.locator('#qa-back').click();
  assert.deepEqual(await frame.locator('.learning-tile strong').allTextContents(),['Understand','Visualise','Apply','Competition','Develop','Reflect']);
  assert.equal(await frame.locator('.development-plan .week-tabs button').count(),4);
  await noClip();await shot('home');
  await frame.locator('.learning-grid [data-go="understand"]').click();
  for(let i=0;i<5;i++){
   const lesson=frame.locator('.tj-lesson');
   assert.equal(await lesson.count(),1);
   assert.equal(await lesson.getAttribute('data-phase'),phaseIds[i]);
   assert.equal(await frame.locator('[role="progressbar"]').getAttribute('aria-valuenow'),String(i+1));
   assert.equal(await lesson.locator('.tj-phase-row li').count(),3);
   assert.equal(await lesson.locator('.tj-phase-photo').count(),1);
   await lesson.locator('.tj-phase-photo').evaluate(img=>img.decode());
   assert.equal(await lesson.locator('.tj-details[open]').count(),0);
   assert.equal(await lesson.locator('.tj-pending').count(),1);
   assert.equal(await lesson.locator('.tj-reserved-video').count(),2);
   assert.equal(await lesson.locator('.tj-reserved-video button,.tj-reserved-video a,.tj-reserved-video iframe,.tj-reserved-video video').count(),0);
   assert.equal(await lesson.locator('.tj-phase-photo').evaluate(el=>getComputedStyle(el).objectFit),'contain');
   assert.equal(await lesson.locator('.tj-video,video,iframe').count(),0);
   await lesson.getByText('Advanced Technical Guidance',{exact:true}).click();
   assert.equal(await lesson.locator('.tj-details[open]').count(),1);
   await lesson.getByText('Why It Matters',{exact:true}).click();
   assert.equal(await lesson.locator('.tj-details[open]').count(),2);
   await noClip();if(i===0||i===4)await shot(phaseIds[i]);
   if(i<4)await frame.getByRole('button',{name:'Next Phase'}).click();
  }
  await frame.getByRole('button',{name:'Previous Phase'}).click();
  assert.equal(await frame.locator('.tj-lesson').getAttribute('data-phase'),'jump');
  await frame.getByRole('button',{name:'Next Phase'}).click();
  await frame.getByRole('button',{name:'Continue to Visualise'}).click();
  assert.equal(await frame.locator('.tj-v22-lessons button').count(),5);
  await frame.getByRole('button',{name:'Right take-off'}).click();
  assert.deepEqual(await frame.locator('.tj-contacts span').evaluateAll(els=>els.map(x=>x.firstChild.textContent)),['R','R','L','Both']);
  for(const id of visualIds){
   await frame.locator('.tj-v22-lessons [data-go="visualise:'+id+'"]').click();
   assert.equal(await frame.locator('.tj-visual-lesson').getAttribute('data-visual-lesson'),id);
   assert.equal(await frame.locator('#approach-form,#mark-form,#contact-output,#adjust-output,input[type=number]').count(),0);
   assert.equal(await frame.getByText(/Approach Simulator|Pigeon Step Conversion/i).count(),0);
   if(id==='airplane'){assert.equal(await frame.locator('.tj-pending').count(),2);assert.equal(await frame.locator('.tj-reserved-video').count(),1);}else assert.ok(await frame.locator('.tj-reserved-video').count()>=1);
   if(id==='mark'){assert.equal(await frame.locator('.tj-visual-lesson summary').filter({hasText:'Fixture scenario'}).count(),4);await frame.getByText('Fixture scenario over',{exact:true}).click();assert.equal(await frame.getByText('Fixture action',{exact:true}).first().isVisible(),true);}
   await noClip();if(id==='mark')await shot('visualise');
  }
  await frame.getByRole('button',{name:'Continue to Apply'}).click();
  assert.equal(await frame.locator('.tj-paths button').count(),7);
  const seen=new Set();
  for(const id of pathIds){
   await frame.locator('.tj-paths [data-go="resource:'+id+'"]').click();
   const path=frame.locator('.tj-v22-path');
   assert.equal(await path.getAttribute('data-pathway'),id);assert.equal(await path.locator('.tj-reserved-video').count(),2);
   assert.equal(await path.getByRole('heading',{name:'Supporting exercises',exact:true}).count(),1);
   assert.equal(await path.getByRole('heading',{name:'Apply to triple jump',exact:true}).count(),1);
   assert.equal(await path.getByText(role==='coach'?'Coach observation':'My development check',{exact:true}).count(),1);
   const progress=path.locator('.tj-details').filter({hasText:'How to progress'}).first();
   assert.equal(await progress.evaluate(el=>el.open),false);
   await progress.locator('summary').first().click();
   for(const card of await path.locator('.tj-exercise').all()){
    const code=await card.getAttribute('data-exercise-code');seen.add(code);
    await card.locator('summary').click();
    assert.equal(await card.locator('.tj-pending').isVisible(),true);
    assert.equal(await card.locator('.tj-video,iframe,video').count(),0);
   }
   await noClip();if(id===pathIds[0])await shot('apply');
   await back();await frame.locator('.tj-paths').waitFor();
  }
  assert.deepEqual([...seen].sort(),[...codes].sort());
  await back();await frame.locator('.tj-v22-lessons').waitFor();
  await back();await frame.locator('.tj-lesson').waitFor();
  await back();await frame.locator('.learning-grid').waitFor();
  await frame.locator('.learning-grid [data-go="understand"]').click();
  assert.equal(await frame.locator('.tj-lesson').getAttribute('data-phase'),'approach','new Understand visit resets');
  await back();
  await frame.locator('.learning-grid [data-go="competition"]').click();
  assert.equal(await frame.locator('.tj-check input').count(),9);
  await frame.locator('.tj-check input').first().check();
  await shot('competition');await back();
  await frame.locator('.learning-grid [data-go="competition"]').click();
  assert.equal(await frame.locator('.tj-check input').first().isChecked(),true);
  await back();
  await frame.locator('.learning-grid [data-go="plan"]').click();
  assert.equal(await frame.locator('.tj-week-tabs button').count(),4);
  let resources=0;
  for(let i=0;i<4;i++){
   await frame.locator('.tj-week-tabs [data-go="plan:'+i+'"]').click();
   assert.equal(await frame.locator('.resource-tile').count(),2);
   for(let j=0;j<2;j++){
    const link=frame.locator('.resource-tile').nth(j);
    const id=e.weeks[i].resources[j].pathwayId;
    assert.equal(await link.getAttribute('data-go'),'resource:'+id);
    await link.click();assert.equal(await frame.locator('.tj-v22-path').getAttribute('data-pathway'),id);resources++;
    await back();assert.equal(await frame.locator('.tj-week-tabs [data-go="plan:'+i+'"]').getAttribute('aria-pressed'),'true');
   }
  }
  assert.equal(resources,8);
  await back();await frame.locator('.learning-grid [data-go="reflect"]').click();
  await frame.locator('#tj-review [name="phase"]').selectOption('Hop');
  await frame.locator('#tj-review [name="observation"]').fill('Synthetic observation');
  await frame.locator('#tj-review [name="cue"]').selectOption('Fixture cue one');
  await frame.locator('#tj-review [name="next"]').fill('Synthetic next step');
  assert.match(await frame.locator('#tj-review-summary').innerText(),/Synthetic next step/);
  await page.getByRole('button',{name:'Close lesson'}).click();
  await page.locator('.ph-lesson').waitFor({state:'detached'});
  assert.equal(await page.locator('#open').evaluate(el=>el===document.activeElement),true);
  assert.equal(edgeCalls,0,'assigned renderer cannot retrieve founder-only content');
  assert.deepEqual(errors,[]);
  count++;
  await page.close();
 }
 console.log('TJ v2.2: '+count+' role/theme/viewport scenarios, five phases, five visual lessons, seven paths, 15 mappings, eight weekly links, nine checklist items, focus and modal clipping checks passed. Screenshots use synthetic fixtures only.');
}finally{await browser.close();}
