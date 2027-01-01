import {readFileSync} from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture,candidate} from './plyo-v1-fixture.mjs';
import {projectPlyometricsV1} from './plyo-v1-projection.mjs';
import {loadPlyometricsV1} from './plyo-v1-loader.mjs';
import {makeQaApi} from './api-handler.mjs';
test('versioned role projections and specialist isolation',()=>{
 for(const role of ['coach','athlete']){
  const c=candidate(role),d=c.plyo;
  assert.equal(c.plyoVersion,'1.0.0');assert.equal(d.phases.length,5);assert.equal(d.visual.length,5);assert.equal(d.profiles.length,7);assert.equal(c.paths.length,7);assert.equal(c.weeks.flatMap(w=>w.resources).length,8);assert.equal(Object.keys(c.learningGuides).length,9);
  assert.equal(Object.keys(d.exerciseLibrary).length,role==='coach'?35:34);
  assert.equal(JSON.stringify(c).includes('PLY21'),role==='coach');
  assert.ok(!JSON.stringify(c).includes('PRIVATE_FIXTURE'));
  assert.equal(d.exerciseLibrary.LJ01.media.verified,true);
  assert.equal(d.exerciseLibrary.TJ05.media.verified,undefined);
  for(const exercise of Object.values(d.exerciseLibrary))assert.match(exercise.media.watchUrl,/^https:\/\/youtu\.be\/[A-Za-z0-9_-]{11}$/);
  assert.equal(d.exerciseLibrary.TJ05.media.status,'linked-playback-not-independently-verified');
 }
});
test('invalid mappings, unsafe specialist references, unknown guides and unexpected counts fail closed',()=>{
 for(const edit of [x=>x.rows[0].id='wrong',x=>x.rows[0].video_url='https://example.invalid/video',x=>x.rows[0].video_url='https://youtu.be/a0000000001',x=>x.rows[0].video_url+='?extra=1',x=>x.d.phases[0].demonstrationExerciseCodes[0]='PLY21',x=>x.d.weeks[0].resources[0].exerciseExamples[0].code='PLY21',x=>x.d.phases[0].learningGuideIds=['unknown'],x=>x.d.phases[0].demonstrationExerciseCodes.pop()]){
  const x=fixture();edit(x);assert.throws(()=>projectPlyometricsV1(x.d,x.rows,'athlete',x.registry));
 }
 const x=fixture();x.registry.LJ01.rightsValidated=false;assert.equal(projectPlyometricsV1(x.d,x.rows,'coach',x.registry).plyo.exerciseLibrary.LJ01.media.verified,undefined);
});
test('restricted candidate gate runs before content read, validates role, returns no-store',async()=>{
 let reads=0;const handler=makeQaApi({verify:async t=>t==='founder',loadPlyometricsV1:async role=>{reads++;return candidate(role)}});
 const req=(token,role)=>handler(new Request('https://duairlineseliteacademy.com',{method:'POST',headers:{origin:'https://duairlineseliteacademy.com',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify({action:'plyometrics_candidate',role})}));
 assert.equal((await req(null,'coach')).status,401);assert.equal((await req('other-user','coach')).status,403);assert.equal((await req('founder','admin')).status,400);assert.equal(reads,0);
 for(const role of ['coach','athlete']){const res=await req('founder',role);assert.equal(res.status,200);assert.equal(res.headers.get('cache-control'),'no-store');const body=await res.json();assert.equal(body.role,role);assert.equal(body.draftPreview,true);}
 assert.equal(reads,2);
});

test('exact deployable SQL stays syntactically intact and version pinned',()=>{
 const entry=readFileSync(new URL('./edge-entry.ts',import.meta.url),'utf8');
 assert.match(entry,/import \{loadPlyometricsV1 as loadApprovedPlyometricsV1\} from '.\/plyo-v1-loader\.mjs'/);
 assert.match(entry,/const loadPlyometricsV1=\(role:string\)=>loadApprovedPlyometricsV1\(sql,role,/);
 const source=readFileSync(new URL('./plyo-v1-loader.mjs',import.meta.url),'utf8');
 const queries=[...source.matchAll(/await tx`([^`]+)`/g)].map(m=>m[1]);
 assert.equal(queries.length,2);
 assert.equal(queries[0],"select content->'approvedDesign' as design from product_lab_private.toolkit_versions where toolkit_key='plyometrics-explosive-power' and version='1.0.0' and md5((content->'approvedDesign')::text)='2419a69e8c2691d3fc72ae538101d740'");
 assert.equal(queries[1],"select id::text,code,name,active,video_id,video_url from public.exercises where active=true and (code in ('LJ01','TJ05','WU01','WU03','WU05','ANK01','POST01') or code ~ '^PLY(0[1-9]|1[0-9]|2[0-8])$')");
});

test('production loader uses valid fixed SQL and a read-only transaction',async()=>{
 const {d,rows,registry}=fixture();
 let reads=0;
 const sql={begin:async(mode,fn)=>{
  assert.equal(mode,'read only');
  return fn(async(parts,...params)=>{
   assert.equal(params.length,0);assert.equal(parts.length,1);
   const query=parts[0];reads++;
   if(query.includes('product_lab_private')){
    assert.match(query,/toolkit_key='plyometrics-explosive-power' and version='1[.]0[.]0' and md5/);
    return [{design:d}];
   }
   assert.equal(query,"select id::text,code,name,active,video_id,video_url from public.exercises where active=true and (code in ('LJ01','TJ05','WU01','WU03','WU05','ANK01','POST01') or code ~ '^PLY(0[1-9]|1[0-9]|2[0-8])$')");
   return rows;
  });
 }};
 await assert.rejects(()=>loadPlyometricsV1(sql,'admin'));
 assert.equal(reads,0);
 for(const role of ['coach','athlete']){
  const loaded=await loadPlyometricsV1(sql,role,registry);
  assert.deepEqual(loaded,candidate(role));
 }
 assert.equal(reads,4);
});
