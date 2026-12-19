'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const u=n=>'10000000-0000-4000-8000-'+String(n).padStart(12,'0');
(async()=>{
 const server=http.createServer((req,res)=>{try{let name=req.url.split('?')[0];if(name.endsWith('/'))name+='index.html';res.setHeader('Content-Type',/\.m?js$/.test(name)?'text/javascript':name.endsWith('.css')?'text/css':'text/html');res.end(fs.readFileSync(path.join(process.cwd(),name)));}catch{res.writeHead(404);res.end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+server.address().port,browser=await chromium.launch({headless:true});
 try{for(const width of [390,1440]){
  const context=await browser.newContext({viewport:{width,height:900},hasTouch:width<500});
  await context.addInitScript(()=>{window.supabase={createClient:()=>({auth:{getSession:async()=>({data:{session:{access_token:'synthetic-coach-token'}}})}})};});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  const e={code:'EX1',name:'Synthetic Movement',video_url:'https://www.youtube.com/watch?v=abcdefghijk',active:true};
  const target={target_type:'athlete',target_id:u(1),recipient:'Synthetic athlete',programme_id:u(2),programme:'Synthetic programme',current_week:12,week_number:13,week_id:u(3),phase:'Draft',status:'draft',published_at:null,days:0,is_qa:false};
  const qa={...target,target_id:u(4),programme_id:u(5),week_id:u(6),recipient:'QA Preview',is_qa:true,current_week:10,week_number:13};
  let draft={...target,revision:'a'.repeat(64),snapshot:{week:{id:target.week_id},days:[]},issues:[]},saved=0,commits=0,verifies=0,qaFail=true;
  const manifest={version:1,organizationId:u(20),cohortId:u(21),programmeId:u(22),branding:{version:1,name:'Synthetic School',motto:'Build with purpose',secondaryMotto:'',crestKey:u(20)+'/crest.png',palette:{accent:'#174078',onAccent:'#ffffff',paper:'#ffffff',ink:'#162434',deep:'#10274b',onDeep:'#ffffff',soft:'#e1ebff',line:'#a1b2c7'}},durationWeeks:4,startDate:'2027-01-04',endDate:'2027-01-31',expectedCoachedSessionsPerWeek:2,weeks:[{number:1,phase:'Foundation',days:[{trainingDayId:u(23),kind:'coached'}]}],toolkits:[{editionId:u(24),coachOnly:false}]};
  const {previewInstitutionalDraft}=await import('../../supabase/functions/_shared/institutional-config.mjs');
  let institutionRevision=0,institutionWrites=0,institutionDenied=true,staleCrest=false;
  await page.route('**/*',async route=>{
   const req=route.request(),url=req.url();if(url.startsWith(base))return route.continue();
   if(url.includes('cdn.jsdelivr.net'))return route.fulfill({contentType:'application/javascript',body:''});
   if(!url.includes('/functions/v1/'))return route.abort();
   if(req.method()==='OPTIONS')return route.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST, OPTIONS'}});
   const body=req.postDataJSON(),headers={'access-control-allow-origin':'*'};assert.equal(req.headers().authorization,'Bearer synthetic-coach-token');
   if(url.endsWith('/institutional-hub')){
    if(institutionDenied)return route.fulfill({headers,status:403,json:{error:'Administrator access required'}});
    assert.deepEqual(body.manifest,manifest);
    const summary=previewInstitutionalDraft(body.manifest);
    if(body.action==='preview'&&staleCrest)return route.fulfill({headers,status:409,json:{error:'Approved institutional crest required'}});
    if(['preview','preview_disable'].includes(body.action))return route.fulfill({headers,json:{action:body.action,revision:institutionRevision,summary}});
    assert.ok(['activate','disable'].includes(body.action));assert.equal(body.revision,institutionRevision);institutionWrites++;institutionRevision++;
    return route.fulfill({headers,json:{action:body.action,revision:institutionRevision,summary}});
   }
   if(body.action==='programming_catalog')return route.fulfill({headers,json:{targets:[target,qa],exercises:[e]}});
   if(body.action==='review_programming_draft')return route.fulfill({headers,json:draft});
   if(body.action==='save_programming_draft'){
    saved++;assert.equal(body.week_id,target.week_id);assert.equal(body.expected_revision,draft.revision);assert.equal(body.replace,false);
    assert.equal(body.programme.days[0].blocks[1].content.video_links[0].video_url,e.video_url);
    draft={...draft,phase:body.programme.phase,days:2,revision:'b'.repeat(64),snapshot:{week:{id:target.week_id},days:body.programme.days.map(d=>({day:{day_key:d.day,title:d.title},blocks:d.blocks}))}};
    return route.fulfill({headers,json:draft});
   }
   if(body.action==='review_assigned_week_and_qa'){assert.equal(body.target_id,target.target_id);assert.equal(body.qa_athlete_id,qa.target_id);return route.fulfill({headers,json:{issues:[],live:{revision:'c'.repeat(64)},qa:{approval_revision:'d'.repeat(64),preview_week_number:11,source_snapshot:draft.snapshot}}});}
   if(body.action==='commit_assigned_week_and_qa'){commits++;assert.equal(body.live_revision,'c'.repeat(64));assert.equal(body.qa_revision,'d'.repeat(64));return route.fulfill({headers,json:{live:{receipt_id:u(7)},qa:{receipt_id:u(8)}}});}
   if(body.receipt_id){verifies++;if(body.receipt_id===u(8)&&qaFail)return route.fulfill({headers,status:409,json:{message:'Pending'}});return route.fulfill({headers,json:{receipt_id:body.receipt_id,verified_at:'2026-12-06T00:00:00Z',days:2,blocks:3,exercise_video_mappings:1}});}
   return route.fulfill({headers,status:400,json:{message:'Unexpected action'}});
  });
  await page.goto(base+'/hub/programming/');await page.locator('#workspace').waitFor();await page.locator('#target').selectOption(['athlete',target.target_id,target.week_id].join(':'));
  await page.getByText('Saved draft loaded. Review or paste new content.').waitFor();assert.equal(await page.locator('#publish').isDisabled(),true);
  await page.locator('#paste').fill('Programme: Synthetic week\nMonday — Run\nRun: 30 minutes easy.\nBlock: Mobility\nExercise: EX1 | 2 × 8 | 45 sec | Stay tall.\nTuesday — Rhythm\nRun: 8 × 300m in 48–52 sec.');
  await page.locator('#preview').click();await page.locator('#pastePreview').waitFor();
  assert.match(await page.locator('#pasteTitle').innerText(),/1 exercise demos/);
  await page.locator('#pastePlan summary').first().click();assert.equal(await page.locator('#pastePlan a').first().getAttribute('href'),e.video_url);
  await page.locator('#save').click();await page.getByText('Draft saved and read back. Publication has not occurred.').waitFor();assert.equal(saved,1);assert.equal(commits,0);
  await page.locator('#reviewPublish').click();await page.getByText('Exact destination and saved content reviewed. Approve to publish.').waitFor();assert.equal(await page.locator('#publish').isDisabled(),true);
  await page.locator('#approve').check();await page.locator('#publish').click();await page.getByText('Publication committed; retry outstanding verification only.').waitFor();assert.equal(commits,1);assert.equal(verifies,2);
  qaFail=false;await page.locator('#verify').click();await page.getByText('All selected destinations committed and verified.').waitFor();assert.equal(commits,1);assert.equal(verifies,4);
  await page.locator('#institutionalReview summary').click();
  await page.locator('#institutionManifest').fill(JSON.stringify(manifest));
  await page.locator('#institutionPreview').click();
  await page.getByText('Administrator access required',{exact:true}).waitFor();
  assert.equal(await page.locator('#institutionCommit').isDisabled(),true);assert.equal(institutionWrites,0);
  institutionDenied=false;await page.locator('#institutionPreview').click();
  await page.locator('#institutionApproval').waitFor();
  assert.match(await page.locator('#institutionSummary').innerText(),/Synthetic School/);
  assert.equal(await page.locator('#institutionCommit').isDisabled(),true);
  await page.locator('#institutionConfirm').check();
  await page.locator('#institutionManifest').fill(JSON.stringify(manifest,null,2));
  assert.equal(await page.locator('#institutionCommit').isDisabled(),true);assert.equal(institutionWrites,0);
  await page.locator('#institutionPreview').click();await page.locator('#institutionApproval').waitFor();
  await page.locator('#institutionConfirm').check();await page.locator('#institutionCommit').click();
  await page.getByText('Enrollment revision 1 confirmed. No programme publication occurred.',{exact:true}).waitFor();
  assert.equal(institutionWrites,1);assert.equal(commits,1);assert.equal(await page.locator('#institutionCommit').isDisabled(),true);
  staleCrest=true;
  await page.locator('#institutionPreview').click();
  await page.getByText('Approved institutional crest required',{exact:true}).waitFor();
  await page.locator('#institutionAction').selectOption('disable');
  await page.locator('#institutionPreview').click();
  await page.locator('#institutionApproval').waitFor();
  assert.match(await page.locator('#institutionSummary').innerText(),/Disable enrollment/);
  assert.equal(institutionWrites,1);
  await page.locator('#institutionConfirm').check();
  await page.locator('#institutionCommit').click();
  await page.getByText('Enrollment revision 2 confirmed. No programme publication occurred.',{exact:true}).waitFor();
  assert.equal(institutionWrites,2);assert.equal(commits,1);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);assert.deepEqual(errors,[]);await context.close();
  console.log('Programming workspace '+width+'px: paste, canonical demo, separate draft save, exact approval, combined commit and verification retry passed');
 }}finally{await browser.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1});
