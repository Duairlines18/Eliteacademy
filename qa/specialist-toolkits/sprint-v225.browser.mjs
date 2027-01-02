import assert from 'node:assert/strict';
import {readFileSync,mkdirSync} from 'node:fs';
import {chromium} from 'playwright';
const candidate=role=>({id:'100',role,sprintVersion:'2.2.7',title:'Master the Art of the 100m',cue:'Run',navigation:[['understand','Understand'],['visualise','Visualise'],['apply','Apply'],['competition','Competition'],['plan','Develop'],['reflect','Reflect']],weeks:[1,2,3,4].map(week=>({week,focus:'Focus',title:'Week '+week})),paths:[{id:'test',title:'Test pathway',practice:'Practice',measure:'Measure',exercises:['ACC05'],learningGuideIds:['example']}],learningGuides:{example:{title:'Example learning guide',keyPoints:['Fixture key point'],whatToLookFor:'Fixture observation',remember:'Fixture cue',exerciseCodes:[],existingMediaSlotIds:[]}},sprint:{phases:['start','drive','transition','maintenance'].map(id=>({id,title:id,range:'Range',objective:'Objective',cues:['Cue'],remember:'Remember',learningGuideIds:['example'],advanced:'Advanced',glossary:'Glossary'})),starts:['block','no-block'].map(id=>({id,title:id,label:'Four-point crouch start',equipment:'Equipment',setup:['Setup'],execution:['Execute'],observe:['Observe'],note:'Note'})),startRules:'Rules',startSafety:'Safety',exerciseLibrary:{ACC05:{name:'Acceleration',media:{status:'pending'}}},visual:{startComparison:{note:'Note',frames:['Set'],techniques:['Four-point']},topics:['Acceleration'],lessons:[{id:'visual-1',title:'Fixture visual lesson',learningGuideIds:['example']},{id:'visual-7',title:'Study the Greats',learningGuideIds:['example']}],analogies:[],studyStatus:'Pending'},competition:{before:['Prepare'],during:['Run'],after:['Recover']},reflect:{prompts:['Reflect'],metrics:['Measure'],decisionRule:'Retest'}}});
const browser=await chromium.launch({headless:true}),origin='https://plyo-fixture.test';
const paths=new Set(['/hub-delivery/founder-review.js','/hub-delivery/founder-review.css','/hub-delivery/performance-hub.js','/hub-delivery/performance-hub.css','/hub/specialist-toolkits/assigned.html','/hub/specialist-toolkits/preview.css','/hub/specialist-toolkits/preview.mjs','/hub/specialist-toolkits/lesson-core.mjs','/hub/specialist-toolkits/performance-tools.mjs','/hub/specialist-toolkits/performance-tools-core.mjs','/qa/specialist-toolkits/core.mjs']);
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
    requestToolkit:async body=>{window.fixtureCalls.push(body);return {draftPreview:true,version:'2.2.7',role:body.role,performanceTools:{version:'1.5.0',notice:'Synthetic review',eventTools:{'100':['steps','race']},quickStart:{'100':{definition:'Fixture basics',cues:['Push'],observe:'Observe',apply:'Apply'}},ladder:[4,4,4,4.5,5,5,5.5,6,6.5,7,7,7,7],sprint:['Push','Rise','Transition','Execute']},event:window.badCandidate?{...e,role:role==='coach'?'athlete':'coach'}:e}}
   });
  },{e,role});
  const launcher=page.locator('[data-sprint-candidate]');
  assert.equal(await launcher.count(),1);
  assert.equal(await launcher.getByRole('button').count(),2);
  assert.deepEqual(await page.evaluate(()=>window.fixtureCalls),[{action:'founder-list'}]);
  const open=()=>launcher.getByRole('button',{name:'Review '+role+' edition',exact:true}).click();
  await open();
  await launcher.getByText('Candidate unavailable. Published programmes remain unchanged.').waitFor();
  assert.equal(await page.locator('.ph-lesson').count(),0);
  await page.evaluate(()=>{window.badCandidate=false});
  await open();
  assert.deepEqual(await page.evaluate(()=>window.fixtureCalls.slice(1)),[{action:'sprint_candidate',role},{action:'sprint_candidate',role}]);
  const frame=page.frameLocator('.ph-lesson iframe');
  await frame.locator('.event-title').waitFor();
  const go=async key=>frame.locator('[data-go="'+key+'"]').first().click(),back=async()=>frame.locator('#qa-back').click();
  const shot=async name=>{if(process.env.QA_SCREENSHOT_DIR){mkdirSync(process.env.QA_SCREENSHOT_DIR,{recursive:true});await page.screenshot({path:process.env.QA_SCREENSHOT_DIR+'/sprint-v225-'+role+'-'+width+'-'+name+'.png'});}};
  assert.equal(await frame.locator('.learning-grid .learning-tile').count(),6);assert.equal(await frame.locator('body').getAttribute('data-founder-toolkit'),'');assert.equal(await frame.locator('body').evaluate(el=>getComputedStyle(el).getPropertyValue('--lesson-accent').trim()),'#163e2d');await shot('founder-launch');
  await go('understand');await frame.getByRole('heading',{name:'Learn in 5 minutes'}).waitFor();await frame.getByText('Example learning guide',{exact:true}).click();await frame.getByText('Fixture key point',{exact:true}).waitFor();await go('understand:start~no-block');await frame.getByText('Four-point crouch start',{exact:true}).waitFor();
  for(const phase of ['drive','transition','maintenance'])await go('understand:'+phase);
  await go('visualise');await frame.getByRole('heading',{name:'Study the Greats'}).waitFor();
  await page.getByRole('button',{name:'Close lesson'}).click();await open();await go('apply');await frame.getByRole('button',{name:'DU Acceleration Ladder'}).click();await frame.getByRole('button',{name:'Cone 13',exact:true}).click();await frame.getByText('72.5 steps from start',{exact:false}).waitFor();await frame.getByRole('button',{name:'Close tool'}).click();await go('resource:test');await frame.getByText('Demonstration pending.').waitFor();await frame.getByText('Example learning guide',{exact:true}).waitFor();
  for(const key of ['competition','plan','reflect']){await page.getByRole('button',{name:'Close lesson'}).click();await open();await go(key);assert.ok(await frame.locator('html').evaluate(el=>el.scrollWidth<=innerWidth+1));}
  assert.deepEqual(errors,[]);await page.close();
 }
}finally{await browser.close();}
