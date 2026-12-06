'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const u=n=>'10000000-0000-4000-8000-'+String(n).padStart(12,'0');
const input={source_week_id:u(1),athlete_id:u(2),destination_week_id:u(3),qa_athlete_id:u(4),preview_label:'Week 13'};
(async()=>{
 const server=http.createServer((req,res)=>{try{let name=req.url.split('?')[0];if(name.endsWith('/'))name+='index.html';res.setHeader('Content-Type',/\.m?js$/.test(name)?'text/javascript':name.endsWith('.css')?'text/css':'text/html');res.end(fs.readFileSync(path.join(process.cwd(),name)));}catch{res.writeHead(404);res.end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+server.address().port,browser=await chromium.launch({headless:true});
 try{for(const width of [390,1440]){
  const context=await browser.newContext({viewport:{width,height:900},hasTouch:width<500});
  await context.addInitScript(()=>{let session=null;window.supabase={createClient:()=>({auth:{getSession:async()=>({data:{session}}),signInWithPassword:async()=>{session={access_token:'synthetic-coach-token'};return {error:null}},signOut:async()=>{session=null;return {error:null}}}})};});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));let reviewCalls=0,commits=0,verifies=0,qaFails=true;
  await page.route('**/*',async route=>{const req=route.request(),url=req.url();if(url.startsWith(base))return route.continue();if(url.includes('cdn.jsdelivr.net'))return route.fulfill({contentType:'application/javascript',body:''});if(!url.includes('/functions/v1/'))return route.abort();
   if(req.method()==='OPTIONS')return route.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST, OPTIONS'}});
   const body=req.postDataJSON(),headers={'access-control-allow-origin':'*'};assert.equal(req.headers().authorization,'Bearer synthetic-coach-token');
   if(body.action==='review_combined'){reviewCalls++;assert.deepEqual(body,{action:'review_combined',...input});return route.fulfill({headers,json:{athlete_name:'Synthetic athlete',phase:'Finishing gear',exercise_video_mappings:50,issues:[],live:{source_week_id:input.source_week_id,destination_week_id:input.destination_week_id,week_number:13,source_days:7,source_blocks:13,approval_revision:'a'.repeat(64)},qa:{qa_athlete_id:input.qa_athlete_id,preview_label:input.preview_label,preview_week_number:11,approval_revision:'b'.repeat(64)},plan:Array.from({length:7},(_,i)=>({day:'Day '+(i+1),title:'Training',blocks:[{title:'Main',content:{instruction:'48–52 seconds'}}]}))}});}
   if(body.action==='commit_combined'){commits++;assert.deepEqual(body,{action:'commit_combined',...input,live_revision:'a'.repeat(64),qa_revision:'b'.repeat(64)});return route.fulfill({headers,json:{live:{receipt_id:u(5)},qa:{receipt_id:u(6)}}});}
   if(body.receipt_id){verifies++;if(body.receipt_id===u(6)&&qaFails)return route.fulfill({headers,status:409,json:{message:'Pending'}});return route.fulfill({headers,json:{receipt_id:body.receipt_id,verified_at:'2026-12-06T00:00:00Z',days:7,blocks:13,exercise_video_mappings:50}});}
   return route.fulfill({headers,status:400,json:{}});
  });
  await page.goto(base+'/hub/publication/#'+new URLSearchParams(input));await page.locator('#login').waitFor();assert.equal(reviewCalls,0);assert.equal(commits,0);
  await page.locator('[name=email]').fill('coach@example.invalid');await page.locator('[name=password]').fill('synthetic-password');await page.locator('#login button').click();
  await page.locator('#review').waitFor();assert.match(await page.locator('#heading').innerText(),/Synthetic athlete · Week 13/);assert.equal(await page.locator('#publish').isDisabled(),true);assert.match(await page.locator('#summary').innerText(),/50 exercise demos/);
  await page.locator('#plan summary').first().click();assert.match(await page.locator('#plan details').first().innerText(),/48–52 seconds/);
  await page.locator('#confirm').check();await page.locator('#publish').click();await page.getByText('Publication committed. One or more delivery verifications need retry.').waitFor();
  assert.equal(commits,1);assert.equal(verifies,2);assert.match(await page.locator('#receipts').innerText(),/Committed; delivery verification outstanding/);
  qaFails=false;await page.locator('#verify').click();await page.getByText('Both destinations committed and delivery verified.').waitFor();assert.equal(commits,1);assert.equal(verifies,4);assert.match(await page.locator('#receipts').innerText(),/50 exercise demos/);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);assert.deepEqual(errors,[]);await context.close();
  console.log('Publication handoff '+width+'px: login, exact review, single combined commit, separate receipts and verification retry passed');
 }}finally{await browser.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1});
