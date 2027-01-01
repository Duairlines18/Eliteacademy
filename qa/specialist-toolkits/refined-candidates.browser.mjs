// Synthetic Founder Review acceptance test. No private rows, network media or customer data.
import assert from 'node:assert/strict';
import {readFileSync,mkdirSync} from 'node:fs';
import {chromium} from 'playwright';
import {fixture,fixtureRows} from './refined-candidates.test.mjs';
import {projectRefinedSprint,REFINED_PINS} from './refined-candidates.mjs';
import {candidate} from './horizontal-v221-fixture.mjs';
const browser=await chromium.launch({headless:true}),origin='https://refined-fixture.test';
const paths=new Set(['/hub-delivery/founder-review.js','/hub-delivery/founder-review.css','/hub-delivery/performance-hub.js','/hub-delivery/performance-hub.css','/hub/specialist-toolkits/assigned.html','/hub/specialist-toolkits/preview.css','/hub/specialist-toolkits/preview.mjs','/hub/specialist-toolkits/lesson-core.mjs','/qa/specialist-toolkits/core.mjs']);
const harness='<!doctype html><html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/hub-delivery/performance-hub.css"><link rel="stylesheet" href="/hub-delivery/founder-review.css"><body><main id="hub-root"></main><script src="/hub-delivery/performance-hub.js"></script><script src="/hub-delivery/founder-review.js"></script></body></html>';
try{
 for(const eventId of ['100','200','LJ','TJ'])for(const role of ['coach','athlete'])for(const width of [390,1280]){
  const version=REFINED_PINS[eventId].version,isSprint=['100','200'].includes(eventId);
  const e=isSprint?projectRefinedSprint(fixture(eventId),fixtureRows,role,eventId):{...candidate(eventId,role),learningGuidesVersion:version,refinedVersion:version};
  const page=await browser.newPage({viewport:{width,height:844}}),errors=[];
  page.on('pageerror',x=>errors.push(x.message));
  await page.route('**/*',async r=>{const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();if(u.pathname==='/harness')return r.fulfill({contentType:'text/html',body:harness});if(paths.has(u.pathname))return r.fulfill({contentType:u.pathname.endsWith('.html')?'text/html':u.pathname.endsWith('.css')?'text/css':'application/javascript',body:readFileSync(u.pathname.slice(1),'utf8')});return r.abort();});
  await page.goto(origin+'/harness');
  await page.evaluate(async({e,version})=>{
   window.calls=[];window.rejectFixture=true;
   await window.DuFounderReview.mount({host:document.querySelector('#hub-root'),current:()=>true,signOut:()=>{},auth:{onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})},request:async()=>({readOnly:true,subjects:[]}),requestToolkit:async body=>{window.calls.push(body);return {draftPreview:true,version:window.rejectFixture?'old':version,role:body.role,event:e}}});
  },{e,version});
  assert.equal(await page.locator('[data-refined-candidate]').count(),4);
  const launcher=page.locator('[data-refined-candidate="'+eventId+'"]'),open=()=>launcher.getByRole('button',{name:'Review '+role+' edition',exact:true}).click();
  await open();await launcher.getByText('Candidate unavailable. Published programmes remain unchanged.').waitFor();assert.equal(await page.locator('.ph-lesson').count(),0);
  await page.evaluate(()=>{window.rejectFixture=false});await open();
  assert.deepEqual(await page.evaluate(()=>window.calls),[{action:'refined_candidate',event:eventId,role},{action:'refined_candidate',event:eventId,role}]);
  const frame=page.frameLocator('.ph-lesson iframe');
  await frame.locator('.event-title').waitFor();
  const go=async key=>frame.locator('[data-go="'+key+'"]').first().click();
  const close=async()=>{await page.getByRole('button',{name:'Close lesson'}).click();};
  const check=async()=>{
   const guide=frame.locator('.hj-learning-guide').first();await guide.waitFor();
   assert.equal(await frame.locator('.hj-learning-guide[open]').count(),0);
   const summary=guide.locator('summary');await summary.focus();await summary.press('Enter');
   assert.equal(await guide.evaluate(el=>el.open),true);
   assert.equal(await guide.getByText('What to look for',{exact:true}).isVisible(),true);
   assert.equal(await guide.getByText('Remember this',{exact:true}).isVisible(),true);
   assert.equal(await guide.locator('.hj-guide-points b').count(),0);
   assert.ok(await frame.locator('html').evaluate(el=>el.scrollWidth<=innerWidth+1));
   await summary.press('Enter');assert.equal(await guide.evaluate(el=>el.open),false);
  };
  assert.equal(await frame.locator('.learning-grid .learning-tile').count(),6);
  assert.equal(await frame.locator('body').getAttribute('data-founder-toolkit'),'');
  await go('understand');await check();
  if(isSprint){
   assert.equal(await frame.locator('[data-learning-guide="SPR-SH-01"]').count(),1);assert.equal(await frame.locator('[data-learning-guide="SPR-SH-02"]').count(),0);
   await go('understand:start~no-block');assert.equal(await frame.locator('[data-learning-guide="SPR-SH-01"]').count(),0);assert.equal(await frame.locator('[data-learning-guide="SPR-SH-02"]').count(),1);
   for(const ph of e.sprint.phases.slice(1)){await go('understand:'+ph.id);await check();}
  }
  await close();await open();await go('visualise');await check();
  if(isSprint)for(const v of e.sprint.visual.lessons){await go('visualise:'+v.id);await check();}
  await close();await open();await go('apply');await go('resource:'+e.paths[0].id);await check();
  for(const key of ['competition','plan','reflect']){await close();await open();await go(key);assert.ok(await frame.locator('html').evaluate(el=>el.scrollWidth<=innerWidth+1));}
  if(process.env.QA_SCREENSHOT_DIR){mkdirSync(process.env.QA_SCREENSHOT_DIR,{recursive:true});await page.screenshot({path:process.env.QA_SCREENSHOT_DIR+'/refined-'+eventId+'-'+role+'-'+width+'.png'});}
  assert.deepEqual(errors,[]);await page.close();
 }
 console.log('Refined candidate acceptance: four events, two roles, two viewports.');
}finally{await browser.close();}
