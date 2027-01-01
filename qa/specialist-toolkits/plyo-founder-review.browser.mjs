// Test the real Founder Review launch path, with synthetic authorised responses only.
import assert from 'node:assert/strict';
import {readFileSync,mkdirSync} from 'node:fs';
import {chromium} from 'playwright';
import {candidate} from './plyo-v1-fixture.mjs';
const browser=await chromium.launch({headless:true}),origin='https://founder-plyo.test';
const paths=new Set(['/hub-delivery/founder-review.js','/hub-delivery/performance-hub.js','/hub-delivery/performance-hub.css','/hub/specialist-toolkits/assigned.html','/hub/specialist-toolkits/preview.css','/hub/specialist-toolkits/preview.mjs','/hub/specialist-toolkits/lesson-core.mjs','/qa/specialist-toolkits/core.mjs']);
const harness='<!doctype html><html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/hub-delivery/performance-hub.css"><body><main id="root"></main><script src="/hub-delivery/performance-hub.js"></script><script src="/hub-delivery/founder-review.js"></script></body></html>';
try{
 for(const width of [390,1280]){
  const page=await browser.newPage({viewport:{width,height:844}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',async route=>{const u=new URL(route.request().url());if(u.origin!==origin)return route.abort();if(u.pathname==='/harness')return route.fulfill({contentType:'text/html',body:harness});if(paths.has(u.pathname))return route.fulfill({contentType:u.pathname.endsWith('.html')?'text/html':u.pathname.endsWith('.css')?'text/css':'application/javascript',body:readFileSync(u.pathname.slice(1),'utf8')});return route.abort();});
  await page.goto(origin+'/harness');
  await page.evaluate(async editions=>{
   window.calls=[];window.mode='ok';window.active=true;
   await window.DuFounderReview.mount({host:document.querySelector('#root'),request:async q=>{window.calls.push(q);if(window.mode==='denied')throw Error('Denied');return {readOnly:true,subjects:[]};},requestToolkit:async q=>{window.calls.push(q);if(window.mode==='bad-role')return {draftPreview:true,version:'1.0.0',role:q.role,event:editions[q.role==='coach'?'athlete':'coach']};return {draftPreview:true,version:'1.0.0',role:q.role,event:editions[q.role]};},current:()=>window.active,signOut:()=>{},auth:{onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})},shared:{}});
  },{coach:candidate('coach'),athlete:candidate('athlete')});
  const card=page.locator('[data-plyo-candidate]');
  assert.equal(await card.count(),1);assert.match(await card.innerText(),/Plyometrics & Explosive Power/);
  const shot=async name=>{if(process.env.QA_SCREENSHOT_DIR){mkdirSync(process.env.QA_SCREENSHOT_DIR,{recursive:true});await page.screenshot({path:process.env.QA_SCREENSHOT_DIR+'/plyo-founder-'+width+'-'+name+'.png'});}};
  await shot('home');
  for(const role of ['coach','athlete']){
   await card.getByRole('button',{name:'Review '+role+' edition'}).click();
   const frame=page.frameLocator('.ph-lesson iframe');
   await frame.locator('.event-title').waitFor();
   assert.equal(await frame.locator('body').getAttribute('data-founder-toolkit'),'');
   assert.equal(await frame.locator('body').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(255, 255, 255)');
   assert.equal(await frame.locator('.learning-grid .learning-tile').count(),6);
   await frame.locator('[data-go="understand"]').click();
   assert.equal(await frame.locator('[data-phase="landing"]').count(),1);
   assert.equal(await frame.locator('.hj-guide-points li>span').first().evaluate(el=>getComputedStyle(el).color),'rgb(22, 62, 45)');
   await shot(role);
   await page.getByRole('button',{name:'Close lesson'}).click();
   await page.locator('.ph-lesson').waitFor({state:'detached'});
   assert.equal(await page.locator('.ph-lesson').count(),0);
   assert.equal(await card.getByRole('button',{name:'Review '+role+' edition'}).evaluate(el=>el===document.activeElement),true);
  }
  assert.deepEqual(await page.evaluate(()=>window.calls),[{action:'founder-list'},{action:'plyometrics_candidate',role:'coach'},{action:'plyometrics_candidate',role:'athlete'}]);
  await page.evaluate(()=>window.mode='bad-role');
  await card.getByRole('button',{name:'Review coach edition'}).click();
  await card.getByRole('status').filter({hasText:'Candidate unavailable'}).waitFor();
  assert.equal(await page.locator('.ph-lesson').count(),0);
  await page.evaluate(()=>window.mode='denied');
  await page.getByRole('button',{name:'Founder Review',exact:true}).click();
  await page.getByText('Review unavailable').waitFor();
  assert.equal(await card.count(),0);
  assert.deepEqual(errors,[]);await page.close();
 }
 console.log('Founder Review actual launcher: both roles, mobile/desktop, no assignment dependency, theme, failed role and denied access checks passed.');
}finally{await browser.close();}
