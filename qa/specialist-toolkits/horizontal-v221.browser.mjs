// Native iframe review with synthetic educational text, no customer or Product Lab data.
import assert from 'node:assert/strict';
import {readFileSync,mkdirSync} from 'node:fs';
import {chromium} from 'playwright';
import {candidate,mappings} from './horizontal-v221-fixture.mjs';
const browser=await chromium.launch({headless:true});
const origin='https://hj-fixture.test';
const staticPaths=new Set(['/hub-delivery/performance-hub.js','/hub-delivery/performance-hub.css','/hub/specialist-toolkits/assigned.html','/hub/specialist-toolkits/preview.css','/hub/specialist-toolkits/preview.mjs','/hub/specialist-toolkits/lesson-core.mjs','/qa/specialist-toolkits/core.mjs']);
const harness='<!doctype html><html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/hub-delivery/performance-hub.css"><body><main id="hub-root"><section class="hub-shell"><div class="ph-hub"><button id="open">Open fixture toolkit</button></div></section></main><script src="/hub-delivery/performance-hub.js"></script></body></html>';
let count=0;
try{
 for(const event of ['TJ','LJ'])for(const role of ['coach','athlete'])for(const width of [390,1280]){
  const e=candidate(event,role),m=mappings[event],page=await browser.newPage({viewport:{width,height:844}});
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
  const accent=role==='coach'?'#163e2d':'#901a2d';
  await page.evaluate(({e,role,accent})=>{
   const shell=document.querySelector('.hub-shell'),host=document.querySelector('.ph-hub'),trigger=document.getElementById('open');
   shell.dataset.schoolTheme=role==='coach'?'institution':'saints';
   shell.style.setProperty('--school-accent',accent);
   shell.style.setProperty('--school-soft','#f4f8f5');
   shell.style.setProperty('--school-line','#dddddd');
   host.dataset[role==='coach'?'coachLayout':'athleteLayout']='saints';
   trigger.onclick=()=>window.DuPerformanceHub.openAssignedLesson(host,e,role,6,trigger);
  },{e,role,accent});
  await page.locator('#open').click();
  const frame=page.frameLocator('.ph-lesson iframe');
  await frame.locator('.event-title').waitFor();
  assert.equal(await frame.locator('.learning-grid .learning-tile').count(),6);
  assert.equal(await frame.locator('.hj-learning-guide').count(),0);
  const go=async key=>frame.locator('[data-go="'+key+'"]').first().click();
  const back=async()=>frame.locator('#qa-back').click();
  const shot=async name=>{if(process.env.QA_SCREENSHOT_DIR){mkdirSync(process.env.QA_SCREENSHOT_DIR,{recursive:true});await page.screenshot({path:process.env.QA_SCREENSHOT_DIR+'/hj-v221-'+event+'-'+role+'-'+width+'-'+name+'.png'});}};
  const seen=new Set();
  const check=async(ids,screenshot=false)=>{
   const expected=[...new Set(ids)],guides=frame.locator('.hj-learning-guide');
   assert.deepEqual(await guides.evaluateAll(es=>es.map(el=>el.dataset.learningGuide)),expected);
   assert.equal(await frame.locator('.hj-learning-guide[open]').count(),0);
   for(const id of expected){
    seen.add(id);
    const guide=frame.locator('[data-learning-guide="'+id+'"]'),summary=guide.locator('summary');
    assert.equal(await guide.locator('.hj-guide-body').isVisible(),false);
    await summary.focus();await summary.press('Enter');
    assert.equal(await guide.evaluate(el=>el.open),true);
    assert.equal(await guide.locator('.hj-guide-body').isVisible(),true);
    assert.equal(await guide.locator('.hj-guide-points li').count(),2);
    assert.equal(await guide.getByText('Fixture <b>literal</b>',{exact:true}).isVisible(),true);
    assert.equal(await guide.locator('.hj-guide-points b').count(),0);
    assert.equal(await guide.getByText('What to look for',{exact:true}).isVisible(),true);
    assert.equal(await guide.getByText('Remember this',{exact:true}).isVisible(),true);
    assert.equal(await guide.locator('.tj-pending').count(),1);
    assert.equal(await guide.locator('.tj-pending button,.tj-pending a,.tj-pending iframe,.tj-pending video,.tj-video').count(),0);
    assert.equal(await guide.locator('.hj-guide-points li>span').first().evaluate(el=>getComputedStyle(el).color),role==='coach'?'rgb(22, 62, 45)':'rgb(144, 26, 45)');
    assert.ok(await frame.locator('html').evaluate(el=>el.scrollWidth<=innerWidth+1),'expanded guide fits viewport');
    if(screenshot&&id===expected[0])await shot('expanded');
    await summary.press('Enter');assert.equal(await guide.evaluate(el=>el.open),false);
   }
  };
  await go('understand');await shot('collapsed');
  const phases=e[event.toLowerCase()].phases;
  for(let i=0;i<phases.length;i++){if(i)await go('understand:'+phases[i].id);await check(m.phases[phases[i].id],i===0);}
  await go('visualise');
  for(const topic of e[event.toLowerCase()].visual){
   await go('visualise:'+topic.id);
   if(topic.id==='movement'){
    for(const ph of phases){await go('visualise:movement-'+ph.id+(event==='TJ'?'-L':''));await check([...m.phases[ph.id],...m.visual.movement]);}
   }else if(topic.id==='flight'){
    for(const f of e.lj.flights){await go('visualise:flight-'+f.id);await check([...m.flights[f.id],...m.visual.flight]);}
   }else await check(m.visual[topic.id]);
  }
  await go('apply');
  for(const path of e.paths){await go('resource:'+path.id);await check(m.pathways[path.id]);await back();}
  assert.equal(seen.size,event==='TJ'?10:13);
  await page.getByRole('button',{name:'Close lesson'}).click();
  assert.equal(edgeCalls,0);assert.deepEqual(errors,[]);count++;await page.close();
 }
 console.log('Horizontal v2.2.1: '+count+' role/viewport scenarios; all stored lesson mappings, selected phase/flight combinations, collapsed defaults, keyboard, escaping, pending media and theme checks passed.');
}finally{await browser.close();}
