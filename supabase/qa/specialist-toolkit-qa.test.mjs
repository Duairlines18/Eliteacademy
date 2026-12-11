import test from 'node:test';
import assert from 'node:assert/strict';
import {projectToolkit,approachCount,pigeonStepConversion,handleToolkitPreview} from '../functions/_shared/specialist-toolkit-qa.mjs';

const fixture=id=>({version:'2.1.0',prototype_html:'private',contributorSlots:[{url:'private'}],experiences:[{id,title:'Synthetic event',quickLesson:{intro:'Example',parts:[['Part','Example']],quiz:['Q','A']},navigation:['understand','visualise','apply','champions','competition','reflect','plan'].filter(k=>id!=='100'||k!=='visualise').map(k=>[k,k,k]),sessions:Array.from({length:4},()=>({title:'Example',resources:Array.from({length:2},()=>({title:'Example',pathwayId:'p',review:'Coach only'}))}))}],movementPathways:[{id:'p',title:'Example',observe:'Coach only',video:{url:'private'}}],modules:[{name:'Example',coach:'Coach only',faults:[{check:'Coach only'}]}],compactRevision:{approach:{methods:[['same','Same'],['all','All'],['rhythm','Rhythm']]}}});

test('five event types and two roles: stable resource IDs, filtered content, no raw HTML or media',()=>{
 for(const id of ['100','200','400','LJ','TJ'])for(const role of ['coach','athlete']){
  const v=projectToolkit(fixture(id),id,role),json=JSON.stringify(v);
  assert.equal(v.weeks.flatMap(w=>w.resources).length,8);
  assert.equal(new Set(v.weeks.flatMap(w=>w.resources.map(r=>r.id))).size,8);
  assert.equal(v.navigation.at(-1)[0],'plan');
  assert.equal(v.navigation.some(n=>n[0]==='visualise'),id!=='100');
  assert.equal(json.includes('private'),false);
  assert.equal(json.includes('Coach only'),role==='coach');
 }
});
test('approach methods, foot parity, invalid inputs and unit conversion',()=>{
 for(const first of ['L','R'])for(const takeoff of ['L','R'])for(let n=1;n<=20;n++){
  const same=approachCount('same',n,first,takeoff);
  assert.equal(same.contacts,2*n-(first===takeoff?1:0));
  assert.equal(same.finalFoot,takeoff);
  for(const method of ['all','rhythm']){
   const v=approachCount(method,n,first,takeoff);
   assert.equal(v.contacts,n);
   assert.equal(v.finalFoot,n%2?first:first==='L'?'R':'L');
  }
 }
 assert.equal(pigeonStepConversion(15,30),0.5);
 assert.throws(()=>pigeonStepConversion(15,0));
 assert.throws(()=>approachCount('same',0,'L','R'));
});
test('preview handler fails closed and does not read source for denied users',async()=>{
 let reads=0;const request=(role='coach')=>new Request('https://example.test',{method:'POST',body:JSON.stringify({eventId:'100',role})});
 const ports={verifiedUser:async()=>null,isFounderQa:async()=>false,loadPrivateSource:async()=>{reads++;return fixture('100')}};
 assert.equal((await handleToolkitPreview(request(),ports)).status,401);
 assert.equal((await handleToolkitPreview(request(),{...ports,verifiedUser:async()=>({id:'other'})})).status,403);
 const owner={...ports,verifiedUser:async()=>({id:'qa'}),isFounderQa:async()=>true};
 assert.equal((await handleToolkitPreview(request('admin'),owner)).status,400);
 assert.equal(reads,0);
 const response=await handleToolkitPreview(request(),owner);
 assert.equal(response.status,200);
 assert.equal(response.headers.get('cache-control'),'private, no-store');
 assert.equal(reads,1);
});
test('bad versions, missing pathways and incorrect role are rejected',()=>{
 assert.throws(()=>projectToolkit({...fixture('100'),version:'old'},'100','coach'));
 assert.throws(()=>projectToolkit({...fixture('100'),movementPathways:[]},'100','coach'));
 assert.throws(()=>projectToolkit(fixture('100'),'100','admin'));
});
