import assert from 'node:assert/strict';
import {readFileSync,mkdirSync} from 'node:fs';
import {chromium} from 'playwright';
import {candidate} from './plyo-v1-fixture.mjs';
const browser=await chromium.launch({headless:true}),origin='https://plyo-fixture.test';
const paths=new Set(['/hub-delivery/founder-review.js','/hub-delivery/founder-review.css','/hub-delivery/performance-hub.js','/hub-delivery/performance-hub.css','/hub/specialist-toolkits/assigned.html','/hub/specialist-toolkits/preview.css','/hub/specialist-toolkits/preview.mjs','/hub/specialist-toolkits/lesson-core.mjs','/qa/specialist-toolkits/core.mjs']);
const harness='<!doctype html><html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/hub-delivery/performance-hub.css"><link rel="stylesheet" href="/hub-delivery/founder-review.css"><body><main id="hub-root"></main><script src="/hub-delivery/performance-hub.js"></script><script src="/hub-delivery/founder-review.js"></script></body></html>';
try{
 for(const role of ['coach','athlete'])for(const width of [390,1280]){
  const e=candidate(role),page=await browser.newPage({viewport:{width,height:844}}),errors=[];
  page.on('pageerror',x=>errors.push(x.message));
  await page.route('**/*',async r=>{const u=new URL(r.request().url());if(u.hostname==='www.youtube-nocookie.com')return r.fulfill({contentType:'text/html',body:'<p>Synthetic media frame only</p>'});if(u.origin!==origin)return r.abort();if(u.pathname==='/harness')return r.fulfill({contentType:'text/html',body:harness});if(paths.has(u.pathname))return r.fulfill({contentType:u.pathname.endsWith('.html')?'text/html':u.pathname.endsWith('.css')?'text/css':'application/javascript',body:readFileSync(u.pathname.slice(1),'utf8')});return r.abort();});
  await page.goto(origin+'/harness');
  await page.evaluate(async({e,role})=>{
   window.fixtureCalls=[];window.badCandidate=true;
   await window.DuFounderReview.mount({
    host:document.querySelector('#hub-root'),current:()=>true,signOut:()=>{},
    auth:{onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})},
    request:async body=>{window.fixtureCalls.push(body);return {readOnly:true,subjects:[]}},
    requestToolkit:async body=>{window.fixtureCalls.push(body);return {draftPreview:true,version:'1.0.0',role:body.role,event:window.badCandidate?{...e,role:role==='coach'?'athlete':'coach'}:e}}
   });
  },{e,role});
  const launcher=page.locator('[data-plyo-candidate]');
  assert.equal(await launcher.count(),1);
  assert.equal(await launcher.getByRole('button').count(),2);
  assert.deepEqual(await page.evaluate(()=>window.fixtureCalls),[{action:'founder-list'}]);
  const open=()=>launcher.getByRole('button',{name:role==='coach'?'Review Plyometrics · Coach':'Review Plyometrics · Athlete',exact:true}).click();
  await open();
  await launcher.getByText('Plyometrics candidate unavailable. Published review remains unchanged.').waitFor();
  assert.equal(await page.locator('.ph-lesson').count(),0);
  await page.evaluate(()=>{window.badCandidate=false});
  await open();
  assert.deepEqual(await page.evaluate(()=>window.fixtureCalls.slice(1)),[{action:'plyometrics_candidate',role},{action:'plyometrics_candidate',role}]);
  const frame=page.frameLocator('.ph-lesson iframe');
  await frame.locator('.event-title').waitFor();
  const go=async key=>frame.locator('[data-go="'+key+'"]').first().click(),back=async()=>frame.locator('#qa-back').click();
  const shot=async name=>{if(process.env.QA_SCREENSHOT_DIR){mkdirSync(process.env.QA_SCREENSHOT_DIR,{recursive:true});await page.screenshot({path:process.env.QA_SCREENSHOT_DIR+'/plyo-v1-'+role+'-'+width+'-'+name+'.png'});}};
  assert.equal(await frame.locator('.learning-grid .learning-tile').count(),6);assert.equal(await frame.locator('body').getAttribute('data-school-theme'),'institution');assert.equal(await frame.locator('body').evaluate(el=>el.style.getPropertyValue('--lesson-accent')),'#163e2d');await shot('founder-launch');
  await go('understand');assert.equal(await frame.locator('[data-phase="landing"]').count(),1);
  const g=frame.locator('.hj-learning-guide').first();assert.equal(await g.evaluate(el=>el.open),false);await g.locator('summary').click();assert.equal(await g.locator('.hj-guide-points b').count(),0);assert.equal(await g.locator('.hj-guide-points li>span').first().evaluate(el=>getComputedStyle(el).color),'rgb(22, 62, 45)');await shot('guide');
  const ex=frame.locator('[data-exercise-code="LJ01"]').first();await ex.locator('summary').first().click();await ex.locator('.tj-video summary').click();const player=ex.locator('iframe');await player.waitFor();assert.equal(await player.evaluate(el=>el.allowFullscreen),true);await shot('media-frame');
  const linked=frame.locator('[data-exercise-code="TJ05"]').first();await linked.locator('summary').first().click();await linked.locator('.tj-linked-video summary').click();
  const watch=linked.locator('[data-exercise-video-link]');assert.equal(await watch.getAttribute('href'),e.plyo.exerciseLibrary.TJ05.media.watchUrl);assert.equal(await watch.getAttribute('target'),'_blank');assert.equal(await linked.locator('iframe').count(),0);await shot('stored-video-link');
  for(const p of e.plyo.phases.slice(1)){await go('understand:'+p.id);assert.equal(await frame.locator('[data-phase="'+p.id+'"]').count(),1);}
  await go('visualise');for(const v of e.plyo.visual){await go('visualise:'+v.id);assert.equal(await frame.locator('[data-visual-lesson="'+v.id+'"]').count(),1);}
  await go('visualise:event');for(const p of e.plyo.profiles){await go('visualise:event-'+p.id);assert.equal(await frame.locator('[data-sport-profile="'+p.id+'"]').count(),1);}
  await go('apply');for(const p of e.paths){await go('resource:'+p.id);assert.equal(await frame.locator('[data-pathway="'+p.id+'"]').count(),1);assert.equal(await frame.locator('[data-exercise-code="PLY21"]').count(),role==='coach'&&p.id==='ply-advanced'?1:0);await back();}
  await back();await back();await back(); // return to event from Apply/Visualise/Understand
  // Reopen from the host to guarantee the event root.
  await page.getByRole('button',{name:'Close lesson'}).click();await open();await frame.locator('.event-title').waitFor();
  await go('plan');for(let i=0;i<4;i++){await go('plan:'+i);for(const s of e.weeks[i].resources){await go('resource:'+s.id);assert.equal(await frame.locator('[data-session-resource="'+s.id+'"]').count(),1);assert.equal(await frame.locator('[data-exercise-code="PLY21"]').count(),0);await back();}}
  await shot('develop');assert.ok(await frame.locator('html').evaluate(el=>el.scrollWidth<=innerWidth+1));assert.deepEqual(errors,[]);await page.close();
 }
 console.log('Plyometrics V1 synthetic mobile/desktop role, guide, media frame and navigation checks passed. Actual footage not tested.');
}finally{await browser.close();}
