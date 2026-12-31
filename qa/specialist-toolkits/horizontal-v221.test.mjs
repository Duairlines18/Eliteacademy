import test from 'node:test';
import assert from 'node:assert/strict';
import {addHorizontalLearningGuides} from './horizontal-v221-projection.mjs';
import {base,design,candidate,mappings} from './horizontal-v221-fixture.mjs';
import {makeQaApi} from './api-handler.mjs';
const roles=['coach','athlete'];
test('54 lesson references, 18 unique guides, unchanged base presentation, both roles',()=>{
 for(const role of roles){
  const all=new Set();
  for(const event of ['TJ','LJ']){
   const before=base(event,role),after=candidate(event,role),section=event.toLowerCase();
   assert.equal(after.learningGuidesVersion,'2.2.1');
   assert.equal(Object.keys(after.learningGuides).length,event==='TJ'?10:13);
   let links=0;
   for(const [key,rows] of Object.entries(mappings[event]))for(const lesson of (key==='pathways'?after.paths:after[section][key])){
    assert.deepEqual(lesson.learningGuideIds,rows[lesson.id]);links+=lesson.learningGuideIds.length;
    const original=(key==='pathways'?before.paths:before[section][key]).find(x=>x.id===lesson.id);
    const {learningGuideIds,...rest}=lesson;assert.deepEqual(rest,original);
   }
   assert.equal(links,event==='TJ'?20:34);Object.keys(after.learningGuides).forEach(x=>all.add(x));
   assert.deepEqual(after.weeks,before.weeks);assert.deepEqual(after.phasePhotos,before.phasePhotos);
   assert.ok(!JSON.stringify(after.learningGuides).includes('PRIVATE_FIXTURE'));
   for(const guide of Object.values(after.learningGuides)){assert.equal(guide.videos[0].verified,undefined);assert.equal(guide.videos[0].status,'pending-approved-media');}
  }
  assert.equal(all.size,18);
  for(let i=1;i<=5;i++){const id='SHARED-0'+i,a=candidate('TJ',role).learningGuides[id],b=candidate('LJ',role).learningGuides[id];for(const key of ['title','keyPoints','whatToLookFor','remember','videoAssetKey'])assert.deepEqual(a[key],b[key]);}
 }
});
test('canonical recordings require rights, content and playback; multiple recordings and event-specific aliases are safe',()=>{
 const approved={id:'recording-one',title:'Founder fixture',youtubeId:'a1234567890',attribution:'Synthetic',rightsValidated:true,contentValidated:true,playbackValidated:true};
 const registry={'horizontal-jumps/SHARED-01':[approved,{...approved,id:'recording-two',youtubeId:'b1234567890'},{...approved,id:'no-rights',rightsValidated:false},{...approved,id:'wrong-alias',legacySlotId:'lj-phase-approach'},{...approved,id:'bad-url',youtubeId:'bad',src:'https://untrusted.test/video.mp4'}]};
 assert.deepEqual(candidate('TJ','coach',registry).learningGuides['SHARED-01'].videos.map(x=>x.id),['recording-one','recording-two']);
 assert.deepEqual(candidate('LJ','athlete',registry).learningGuides['SHARED-01'].videos.map(x=>x.id),['recording-one','recording-two','wrong-alias']);
});
test('invalid guide references, duplicate links and missing guides fail closed',()=>{
 for(const edit of [d=>d.phases[0].learningGuideIds.push('unknown'),d=>d.phases[0].learningGuideIds.push(d.phases[0].learningGuideIds[0]),d=>delete d.learningGuides.items['SHARED-01'],d=>d.learningGuides.items['SHARED-01'].videoAssetKey='wrong']){
  const d=design('TJ');edit(d);assert.throws(()=>addHorizontalLearningGuides(base('TJ','coach'),d));
 }
});
test('candidate API denies before private guide loading and retains actual role/version',async()=>{
 let reads=0;
 const handler=makeQaApi({verify:async token=>token==='founder',loadTripleJumpV22:async role=>{reads++;return candidate('TJ',role)},loadLongJumpV22:async role=>{reads++;return candidate('LJ',role)}});
 const req=(token,role,action)=>handler(new Request('https://duairlineseliteacademy.com',{method:'POST',headers:{origin:'https://duairlineseliteacademy.com',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify({role,action})}));
 for(const action of ['triple_jump_candidate','long_jump_candidate']){
  assert.equal((await req(null,'coach',action)).status,401);
  assert.equal((await req('other-user','athlete',action)).status,403);
  assert.equal((await req('founder','admin',action)).status,400);
 }
 assert.equal(reads,0);
 for(const role of roles)for(const action of ['triple_jump_candidate','long_jump_candidate']){
  const response=await req('founder',role,action),body=await response.json();assert.equal(response.status,200);assert.equal(response.headers.get('cache-control'),'no-store');assert.equal(body.version,'2.2.1');assert.equal(body.event.role,role);assert.equal(body.draftPreview,true);assert.ok(!JSON.stringify(body.event.learningGuides).includes('PRIVATE_FIXTURE'));
 }
 assert.equal(reads,4);
});
