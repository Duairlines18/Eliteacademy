'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium,webkit}=require('playwright');
(async()=>{
 const {makePreviewApi}=await import('../supabase/functions/founder-parent-400m-preview/handler.mjs');
 let reads=0;
 const api=makePreviewApi({verify:async token=>token==='founder-fixture',payload:{legacy:true},loadDashboard:async()=>{reads++;return {readOnly:true};}});
 const call=(token,body)=>api(new Request('https://fixture.invalid',{method:'POST',headers:{...(token?{authorization:'Bearer '+token}:{}),'content-type':'application/json',origin:'https://duairlineseliteacademy.com'},body:JSON.stringify(body)}));
 assert.equal((await call(null,{action:'dashboard'})).status,401);
 assert.equal((await call('ordinary-parent',{action:'dashboard'})).status,403);
 assert.equal((await call('founder-fixture',{action:'dashboard',athleteId:'other'})).status,400);
 assert.equal((await call('founder-fixture',{action:'feedback'})).status,400);
 assert.equal(reads,0);
 assert.equal((await call('founder-fixture',{action:'eligibility'})).status,200);
 assert.equal(reads,0);
 assert.equal((await call('founder-fixture',{action:'dashboard'})).status,200);
 assert.equal(reads,1);
 console.log('Founder endpoint authorization and input isolation passed');
 const scripts=['hub-delivery/delivery.js','hub-delivery/performance-hub.js','hub-delivery/founder-parent-400m-preview.js'];
 for(const engine of [chromium,webkit]){
  const browser=await engine.launch({headless:true});
  try{for(const width of [390,1440]){
   const page=await browser.newPage({viewport:{width,height:900}}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.setContent('<div id="hub-root"><div class="hub-shell"><header><nav class="hub-nav"><a href="#/hub/athlete">My Week</a><a href="#/hub/routines">Your Routines</a><a href="#/hub/feedback">Feedback</a></nav></header><main class="hub-main"><div class="hub-wrap"><p>Ordinary parent content</p></div></main></div></div>');
   for(const script of scripts)await page.addScriptTag({path:path.resolve(script)});
   await page.evaluate(async()=>{
    const main=document.querySelector('.hub-main .hub-wrap');
    const data={readOnly:true,contentStatus:'published',athlete:{displayName:'Fixture athlete'},programme:{title:'400m programme',week:1,totalWeeks:4,sessions:Array.from({length:5},(_,i)=>({id:'day'+i,title:'Training '+(i+1),day:'Day '+(i+1)}))},exercises:[],toolkits:[{id:'400',title:'400m toolkit',navigation:[['understand']]}]};
    const options={main,isCurrent:()=>true,normalize:s=>({sections:[{title:'Main',items:[{title:'Prescribed '+s.title,dosage:'30 min'}]}]}),standardHtml:'<section class="hub-premium-standard"><h2>Standard</h2></section>',routinesHtml:'<section class="hub-premium-routines"><h2>Routines</h2><a href="#/hub/routines">Routines</a></section>',focusHtml:()=>'',trainingSessions:p=>p.sessions,assignedRoutines:()=>[]};
    await Du400Preview.mountShared({...options,load:async()=>({eligible:false})});
    if(!main.textContent.includes('Ordinary parent content'))throw Error('Ordinary parent changed');
    window.reviewCalls=[];
    await Du400Preview.mountShared({...options,load:async action=>{reviewCalls.push(action);return action==='eligibility'?{eligible:true}:data;}});
   });
   await page.locator('[data-founder-shared-preview] .ph-hub[data-athlete-layout=private]').waitFor();
   assert.equal(await page.getByRole('button',{name:/^Day [1-5]$/}).count(),5);
   assert.equal(await page.getByText('My Toolkits',{exact:true}).count(),1);
   await page.getByRole('button',{name:'Day 5'}).click();
   await page.getByRole('link',{name:'View workout'}).click();
   await page.getByText('Prescribed Training 5',{exact:true}).waitFor();
   assert.equal(await page.evaluate(()=>location.hash),'');
   await page.getByRole('link',{name:'Feedback',exact:true}).click();
   await page.getByText(/Athlete feedback and completion history are not accessed/).waitFor();
   assert.deepEqual(await page.evaluate(()=>reviewCalls),['eligibility','dashboard']);
   assert.deepEqual(errors,[]);
   await page.close();
   console.log(engine.name()+' '+width+'px shared preview passed');
  }}finally{await browser.close();}
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
