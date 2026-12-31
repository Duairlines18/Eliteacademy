import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { events } from './core.test.mjs';
import { createHandler,makePage } from './server.mjs';
import { approach,adjustment } from './core.mjs';
import { css,bootSource } from './ui.mjs';
import { makeQaApi } from './api-handler.mjs';
const phaseNames=['approach','hop','step','jump','landing'];
const phasePhotos=Object.fromEntries(phaseNames.map((name,i)=>[name,['UklGRhwAAABXRUJQVlA4TA8AAAAvA8AAAAcQ/Y/+ByKi/wEA','UklGRhwAAABXRUJQVlA4TA8AAAAvA8AAAAdQwIj+ByKi/wEA','UklGRhwAAABXRUJQVlA4TA8AAAAvA8AAAAcQ0f/+ByKi/wEA','UklGRhwAAABXRUJQVlA4TBAAAAAvA8AAAAfQ//5H/wMR0f8A','UklGRhwAAABXRUJQVlA4TBAAAAAvA8AAAAcQBSxg/wMR0f8A'][i]]));
const qaApi=makeQaApi({verify:async token=>token==='founder',events,phasePhotos});
const apiRequest=async (token,role)=>qaApi(new Request('https://example.test',{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify({role})}));
for(const token of [null,'customer']){const r=await apiRequest(token,'coach');assert.equal(r.status,token?403:401);assert.equal((await r.text()).includes('UklGR'),false);}
for(const role of ['coach','athlete']){const r=await apiRequest('founder',role);assert.equal(r.status,200);assert.equal(r.headers.get('cache-control'),'no-store');const data=await r.json();assert.deepEqual(data.events.find(x=>x.id==='TJ').phasePhotos,phasePhotos);assert.equal(data.events.filter(x=>x.id!=='TJ'&&x.phasePhotos).length,0);}

const html=makePage(css,bootSource,approach,adjustment,{url:'https://example.test',key:'fixture'});
const handler=createHandler({html,events,verifyFounder:async t=>t==='founder',legacy:async()=>new Response('<div id="app"></div>',{headers:{'content-type':'text/html'}})});
const server=createServer(async(req,res)=>{try{const chunks=[];for await(const c of req)chunks.push(c);const body=Buffer.concat(chunks);const r=await handler(new Request('http://127.0.0.1:'+server.address().port+req.url,{method:req.method,headers:req.headers,...(body.length?{body}: {})}));res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()));}catch(e){res.writeHead(500);res.end('Fixture error');}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({headless:true});
try{
 const page=await browser.newPage({viewport:{width:390,height:844}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({contentType:'application/javascript',body:"window.supabase={createClient:()=>({auth:{getSession:async()=>({data:{session:{access_token:'founder'}}}),onAuthStateChange:()=>{},signOut:async()=>{},signInWithPassword:async()=>({error:null})}})}"}));
 await page.route('https://fonts.googleapis.com/**',r=>r.fulfill({contentType:'text/css',body:''}));
 await page.goto('http://127.0.0.1:'+server.address().port+'/preview?toolkits=1');
 await page.locator('[data-event="100"]').waitFor();
 let links=0;
 for(const role of ['coach','athlete']){
   if(role==='athlete'){await page.locator('[data-role="athlete"]').click();await page.locator('[data-event="100"]').waitFor();}
   for(const id of ['100','200','400','LJ','TJ']){
     await page.locator('[data-event="'+id+'"]').click();
     if(id==='100')assert.equal(await page.locator('[data-go="visualise"]').count(),0);
     else{await page.locator('[data-go="visualise"]').click();if(['LJ','TJ'].includes(id)){await page.locator('[name="count"]').fill('8');assert.match(await page.locator('#contact-output').innerText(),/15 total contacts/);await page.locator('[name="error"]').fill('12');await page.locator('[name="shoe"]').fill('24');assert.match(await page.locator('#adjust-output').innerText(),/0.50/);}else assert.equal(await page.locator('#race-results').count(),1);await page.locator('#qa-back').click();await page.locator('[data-go="plan"]').waitFor();}
     await page.locator('[data-go="plan"]').click();await page.locator('.weekly-resource').first().waitFor();assert.equal(await page.locator('.weekly-resource').count(),8);
     for(let i=0;i<8;i++){await page.locator('.weekly-resource [data-go]').nth(i).click();await page.locator('h2').filter({hasText:'Path'}).waitFor();if(role==='athlete')assert.equal(await page.getByText('Coach observation & intervention').count(),0);links++;await page.locator('#qa-back').click();await page.locator('.weekly-resource').first().waitFor();}
     await page.locator('#qa-back').click();await page.locator('[data-go="plan"]').waitFor();await page.locator('#qa-back').click();await page.locator('[data-event="100"]').waitFor();
   }
 }
 assert.equal(links,80);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);assert.deepEqual(errors,[]);
 console.log('10 synthetic role views; 80 resource clicks; both jump simulators; mobile width and back navigation passed.');
 if(process.env.QA_SCREENSHOT_DIR){await page.screenshot({path:process.env.QA_SCREENSHOT_DIR+'/synthetic-catalogue.png',fullPage:true});}
}finally{await browser.close();await new Promise(r=>server.close(r))}

/* Test the actual deployed static renderer, not just the older Product Lab reference. */
const {readFileSync}=await import('node:fs');
const actual=await chromium.launch({headless:true});
try{
 const page=await actual.newPage({viewport:{width:390,height:844}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 let authorised=true;
 await page.route('**/*',async request=>{
   const url=new URL(request.request().url());
   if(url.hostname==='cdn.jsdelivr.net')return request.fulfill({contentType:'application/javascript',body:"window.supabase={createClient:()=>({auth:{getSession:async()=>({data:{session:{access_token:'founder'}}}),onAuthStateChange:()=>{},signOut:async()=>{},signInWithPassword:async()=>({error:null})}})}"});
   if(url.hostname==='fonts.googleapis.com')return request.fulfill({contentType:'text/css',body:''});
   if(url.pathname.endsWith('/functions/v1/specialist-toolkit-qa')){
     if(request.request().method()==='OPTIONS')return request.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-methods':'POST, OPTIONS','access-control-allow-headers':'authorization, apikey, content-type'}});
     if(!authorised)return request.fulfill({status:403,contentType:'application/json',body:'{}',headers:{'access-control-allow-origin':'*'}});
     const {role,action}=request.request().postDataJSON();
     assert.equal(action,'draft_catalogue');
     const projected=JSON.parse(JSON.stringify(events[role])).map(e=>({...e,role}));
     projected.push({id:'PLYO',title:'Plyometrics & Explosive Power',cue:'Control. React. Connect.',role,navigation:['understand','visualise','apply','competition','plan','reflect'].map(k=>[k])});
     const tj=projected.find(x=>x.id==='TJ');
     tj.phasePhotos=phasePhotos;
     tj.paths[5].video={verified:true,src:'https://untrusted.test/fake.mp4'};
     tj.paths[6].video={verified:true,src:'/assets/synthetic-qa.mp4',durationSeconds:45};
     return request.fulfill({contentType:'application/json',body:JSON.stringify({role,events:projected,draftPreview:true}),headers:{'access-control-allow-origin':'*'}});
   }
   const map={'/hub/specialist-toolkits/assigned.html':'hub/specialist-toolkits/assigned.html','/hub/specialist-toolkits/':'hub/specialist-toolkits/index.html','/hub/specialist-toolkits/preview.css':'hub/specialist-toolkits/preview.css','/hub/specialist-toolkits/preview.mjs':'hub/specialist-toolkits/preview.mjs','/hub/specialist-toolkits/lesson-core.mjs':'hub/specialist-toolkits/lesson-core.mjs','/qa/specialist-toolkits/core.mjs':'qa/specialist-toolkits/core.mjs'};
   const path=map[url.pathname];
   if(path)return request.fulfill({contentType:path.endsWith('.html')?'text/html':path.endsWith('.css')?'text/css':'application/javascript',body:readFileSync(path,'utf8')});
   return request.abort();
 });
 const url='https://preview.test/hub/specialist-toolkits/';
 await page.goto(url);await page.locator('[data-event="100"]').waitFor();
 assert.equal(await page.locator('body').getAttribute('data-founder-toolkit'),'');
 assert.equal(await page.locator('body').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(255, 255, 255)');
 assert.equal(await page.locator('body').evaluate(el=>getComputedStyle(el).getPropertyValue('--gold-soft').trim()),'#163e2d');
 let visits=0;
 for(const role of ['coach','athlete']){
   if(role==='athlete'){await page.locator('[data-role="athlete"]').click();await page.locator('[data-event="100"]').waitFor();}
   for(const id of ['100','200','400','LJ','TJ']){
     await page.locator('[data-event="'+id+'"]').click();
     await page.locator('.learning-grid').waitFor();
     assert.equal(await page.locator('.learning-tile').count(),6);
     if(id==='TJ'){assert.equal(await page.locator('.tj-hero,.tj-phase-photo,.event-visual').count(),0);}else{assert.equal(await page.locator('.event-visual svg').count(),1);assert.equal(await page.locator('.tj-hero').count(),0);}
     assert.equal(await page.locator('.week-tabs button').count(),4);
     assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
     if(process.env.QA_SCREENSHOT_DIR)await page.screenshot({path:process.env.QA_SCREENSHOT_DIR+'/actual-'+role+'-'+id+'.png',fullPage:true});
     if(id==='TJ'){
       assert.equal(await page.locator('.tj-flagship').count(),1);
       await page.getByText('Review & Improve',{exact:true}).waitFor();
       await page.locator('[data-go="understand"]').click();
       assert.equal(await page.locator('.tj-lesson').count(),5);
       const photos=page.locator('.tj-lesson .tj-phase-photo');
       assert.equal(await photos.count(),5);
       assert.ok(await photos.first().evaluate(el=>el.getBoundingClientRect().width>120));
       assert.equal(await page.locator('.tj-lesson .tj-phase-photo-wide').count(),2);
       for(let k=0;k<5;k++){const photo=photos.nth(k);await photo.evaluate(el=>el.decode());assert.equal(await photo.getAttribute('src'),'data:image/webp;base64,'+phasePhotos[phaseNames[k]]);}
       assert.equal(await page.locator('.tj-lesson .tj-media').count(),5);
       assert.equal(await page.locator('.tj-lesson details[open]').count(),0);
       await page.locator('.tj-lesson summary').first().click();
       assert.equal(await page.locator('.tj-lesson details[open]').count(),1);
       assert.equal(await page.getByText('Coach private',{exact:true}).count(),role==='coach'?5:0);
       await page.locator('#qa-back').click();await page.locator('.learning-grid').waitFor();
       await page.locator('[data-go="apply"]').click();
       assert.equal(await page.locator('.tj-paths button').count(),7);
       for(let k=0;k<7;k++){await page.locator('.tj-paths button').nth(k).click();assert.equal(await page.locator('.tj-media').count(),1);assert.equal(await page.locator('video').count(),0);if(k===6){await page.locator('.tj-video summary').click();await page.locator('.tj-player video[controls]').waitFor();assert.match(await page.locator('.tj-player video').getAttribute('src'),/synthetic-qa\.mp4$/);}else assert.equal(await page.locator('.tj-video').count(),0);await page.locator('#qa-back').click();await page.locator('.tj-paths').waitFor();}
       await page.locator('#qa-back').click();await page.locator('.learning-grid').waitFor();
       await page.locator('[data-go="competition"]').click();
       for(const title of ['Before competition','During competition','After competition'])await page.getByRole('heading',{name:title}).waitFor();
       await page.locator('.tj-check input').first().check();assert.equal(await page.locator('.tj-check input:checked').count(),1);
       await page.locator('#qa-back').click();await page.locator('.learning-grid').waitFor();
       await page.locator('[data-go="reflect"]').click();
       await page.locator('#tj-review [name="phase"]').selectOption('Hop');
       await page.locator('#tj-review [name="observation"]').fill('Synthetic observation');
       await page.locator('#tj-review [name="cue"]').selectOption('Cue one');
       await page.locator('#tj-review [name="next"]').fill('Synthetic next session');
       assert.match(await page.locator('#tj-review-summary').innerText(),/Synthetic next session/);
       assert.match(await page.locator('#tj-review-summary').innerText(),/Cue one/);
       await page.getByText(/Preview only — no feedback is saved/).waitFor();
       await page.locator('#qa-back').click();await page.locator('.learning-grid').waitFor();
     }else assert.equal(await page.locator('.tj-flagship').count(),0);
     await page.locator('[data-go="visualise"]').click();
     await page.locator('.event-visual svg').waitFor();
     if(['LJ','TJ'].includes(id)){await page.locator('[name="count"]').fill('8');assert.match(await page.locator('#contact-output').innerText(),/15 total contacts/);}
     if(id==='TJ'){
       for(let k=0;k<5;k++){await page.locator('[data-tj-phase="'+k+'"]').click();const photo=page.locator('#tj-phase-panel .tj-phase-photo');assert.equal(await photo.count(),1);await photo.evaluate(el=>el.decode());assert.equal(await photo.getAttribute('src'),'data:image/webp;base64,'+phasePhotos[phaseNames[k]]);assert.equal(await page.locator('[data-tj-phase="'+k+'"]').getAttribute('aria-pressed'),'true');}
       await page.locator('[name="foot"]').selectOption('R');await page.locator('[name="first"]').selectOption('L');await page.locator('[name="method"]').selectOption('all');await page.locator('[name="count"]').fill('9');
       assert.match(await page.locator('#contact-output').innerText(),/9 total contacts/);assert.match(await page.locator('#contact-output').innerText(),/Final contact differs/);
       await page.locator('.tj-details').filter({hasText:'Observe before adjusting'}).locator('summary').first().click();
       await page.getByText('Advanced measurement',{exact:true}).click();
       await page.locator('[name="error"]').fill('12');await page.locator('[name="shoe"]').fill('24');assert.match(await page.locator('#adjust-output').innerText(),/0.50/);
       await page.locator('#qa-back').click();await page.locator('.learning-grid').waitFor();await page.locator('[data-go="visualise"]').click();
       assert.equal(await page.locator('[name="count"]').inputValue(),'9');assert.equal(await page.locator('[name="foot"]').inputValue(),'R');assert.equal(await page.locator('[data-tj-phase="4"]').getAttribute('aria-pressed'),'true');
       assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
     }
     if(['200','400'].includes(id))await page.locator('#race-results').waitFor();
     await page.locator('#qa-back').click();await page.locator('.learning-grid').waitFor();
     await page.locator('[data-go="champions"]').click();await page.getByText('What to watch',{exact:true}).waitFor();
     assert.equal(await page.getByText('Learn from Zimbabwean championship experience').count(),1);
     await page.locator('#qa-back').click();await page.locator('.learning-grid').waitFor();
     await page.locator('[data-go="plan:0"]').click();await page.locator('.resource-tile').first().waitFor();
     for(let w=0;w<4;w++){
       await page.locator('[data-go="plan:'+w+'"]').click();
       assert.equal(await page.locator('.resource-tile').count(),2);
       for(let i=0;i<2;i++){
         await page.locator('.resource-tile').nth(i).click();
         await page.locator('h2').filter({hasText:'Path'}).waitFor();
         if(role==='athlete')assert.equal(await page.getByText('Coach observation & intervention').count(),0);
         visits++;
         await page.locator('#qa-back').click();await page.locator('.resource-tile').first().waitFor();
         assert.equal(await page.locator('[data-go="plan:'+w+'"]').getAttribute('aria-pressed'),'true');
       }
     }
     await page.locator('#qa-back').click();await page.locator('.learning-grid').waitFor();
     await page.locator('#qa-back').click();await page.locator('[data-event="100"]').waitFor();
   }
   for(const width of [390,1280]){
    await page.setViewportSize({width,height:844});
    for(const id of ['PLYO','800']){
     await page.locator('[data-event="'+id+'"]').click();
     await page.locator('.learning-grid').waitFor();
     assert.equal(await page.locator('.learning-tile').count(),6);
     const card=page.locator('.development-plan');
     await card.getByText('My Development Plan',{exact:true}).waitFor();
     assert.equal(await card.locator('.week-tabs button').count(),4);
     for(let w=0;w<4;w++){
      await card.locator('[data-go="plan:'+w+'"]').click();
      await page.getByRole('heading',{name:'Awaiting approved content',exact:true}).waitFor();
      assert.equal(await page.locator('[data-go="plan:'+w+'"]').getAttribute('aria-pressed'),'true');
      assert.equal(await page.locator('.hub-card .eyebrow').innerText(),'WEEK '+(w+1));
      assert.equal(await page.locator('.resource-tile').count(),0);
      const next=(w+1)%4;
      await page.locator('[data-go="plan:'+next+'"]').click();
      assert.equal(await page.locator('[data-go="plan:'+next+'"]').getAttribute('aria-pressed'),'true');
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
      await page.locator('#qa-back').click();await card.waitFor();
     }
     await card.locator('.plan-heading').click();
     assert.equal(await page.locator('[data-go="plan:0"]').getAttribute('aria-pressed'),'true');
     await page.locator('#qa-back').click();await card.waitFor();
     for(const section of ['understand','visualise','apply','competition','plan','reflect']){
      await page.locator('.learning-grid [data-go="'+section+'"]').click();
      if(id==='PLYO')await page.getByText(/Education companion/).waitFor();
      else await page.getByText(/Awaiting Coach Du/).waitFor();
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
      await page.locator('#qa-back').click();await page.locator('.learning-grid').waitFor();
     }
     await page.locator('#qa-back').click();await page.locator('[data-event="100"]').waitFor();
    }
   }
   await page.setViewportSize({width:390,height:844});
 }
 assert.equal(visits,80);assert.deepEqual(errors,[]);
 authorised=false;await page.goto(url);await page.locator('#qa-login').waitFor();assert.equal(await page.locator('[data-event]').count(),0);assert.equal(await page.locator('.tj-phase-photo,.tj-hero').count(),0);
 console.log('Actual static renderer: six events and 800m framework x two scenarios, 80 resources, PLYO/framework sections at phone and desktop widths, denied access and back navigation verified.');
 // The assigned lesson page contains no education at all when opened directly.
 // Only a single role-projected payload from the authenticated parent Hub may render.
 let assignedApiCalls=0;
 page.on('request',r=>{if(r.url().includes('/functions/v1/specialist-toolkit-qa'))assignedApiCalls++});
 const assignedUrl='https://preview.test/hub/specialist-toolkits/assigned.html';
 let assignedLessons=0;
 for(const role of ['athlete','coach']){
  for(const id of ['100','200','400','LJ','TJ']){
   const event=structuredClone(events[role].find(x=>x.id===id));
   for(const section of ['understand','visualise','apply','competition','plan','reflect']){
    await page.goto(assignedUrl);
    await page.waitForFunction(()=>typeof window.renderAssignedLesson==='function');
    assert.equal(await page.locator('#specialist-app > *').count(),0,'direct access serves no protected content');
    await page.evaluate(({event,role,section})=>window.renderAssignedLesson(event,role,section),{event,role,section});
    await page.locator('.event-title').waitFor();
    assert.equal(await page.locator('.event-title').textContent(),id==='TJ'?'Master the Art of Triple Jump':event.title);
    assert.equal(await page.locator('[data-event],[data-role],#qa-signout').count(),0,'assigned view cannot enumerate or switch roles');
    if(role==='athlete')assert.equal(await page.getByText('Coach private',{exact:true}).count(),0,'athlete never receives coach-private lesson projection');
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'assigned lesson fits phone viewport');
    assignedLessons++;
   }
  }
 }
 assert.equal(assignedLessons,60);
 assert.equal(assignedApiCalls,0,'assigned rendering cannot call the founder preview endpoint');
 assert.deepEqual(errors,[]);
 console.log('Assigned renderer: 60 synthetic event/role/section lesson opens; direct access empty; no catalogue, role switch or founder API access.');
}finally{await actual.close()}

// Exercise the same assigned renderer using the new protected projection.
await import('./tj-v22.browser.mjs');

await import('./lj-v22.browser.mjs');
