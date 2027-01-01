import test from 'node:test';
import assert from 'node:assert/strict';
import {makeQaApi} from './api-handler.mjs';
import {REFINED_PINS,readRefinedDesign,projectRefinedSprint} from './refined-candidates.mjs';
const codes=['ACC01','ACC02','ACC05','SPR01','SPR02','SPR03','SPR04','SPR05','PLY03','PLY07'];
export const fixtureRows=codes.map(code=>({id:'fixture-'+code,code,name:code,active:true,video_id:code==='ACC05'?null:'abcdefghijk',video_url:code==='ACC05'?null:'https://www.youtube.com/watch?v=abcdefghijk'}));
export function fixture(id){
 const ids=['SPR-SH-01','SPR-SH-02','SPR-SH-03',...Array.from({length:REFINED_PINS[id].count-3},(_,i)=>'FIX-'+i)];
 const learningGuides={items:Object.fromEntries(ids.map(id=>[id,{id,title:id,keyPoints:['Fixture <b>literal</b>','Second cue'],whatToLookFor:'Observe',remember:'One cue',exerciseCodes:['ACC01'],existingMediaSlotIds:['fixture-demo'],suggestedScript:'PRIVATE MARKER',videoAssetKey:'private/fixture'}]))};
 const phases=(id==='100'?['start','drive','transition','maintenance']:['start','bend','exit','finish']).map((id,i)=>({id,title:id,range:'Range',objective:'Objective',remember:'Remember',advanced:'Depth',cues:['Cue'],look:['Look'],exercises:['ACC01'],learningGuideIds:i===0?ids.slice(0,3):[ids[i+2]]}));
 const starts=['block','no-block'].map((id,i)=>({id,title:id,label:'Four-point crouch start',objective:'Objective',equipment:'Equipment',note:'Note',remember:'Remember',setup:['Setup'],execution:['Execute'],observe:['Observe'],learningGuideIds:[ids[i],ids[2]]}));
 const paths=Array.from({length:7},(_,i)=>({id:'path-'+i,title:'Path '+i,measure:'Measure',practice:'Practice',exercises:['ACC05'],learningGuideIds:i===0?ids.slice(0,3):[ids[(i+3)%ids.length]]}));
 const lessons=Array.from({length:7},(_,i)=>({id:'visual-'+(i+1),title:'Visual '+(i+1),learningGuideIds:[ids[(i+3)%ids.length]]}));
 return {title:'Fixture '+id,tagline:'Run',privateRecordingGuide:{secret:'PRIVATE MARKER'},mediaIntegration:{slots:[{id:'fixture-demo',title:'Approved slot title',private:'PRIVATE MARKER'}]},learningGuides,phases,startTechniques:{items:starts,rules:'Rules',safety:'Safety'},pathways:paths,visual:{lessons,analogies:[],studyTheGreats:{private:'PRIVATE MARKER'}},competition:{before:['Prepare'],during:['Run'],after:['Recover']},weeks:[1,2,3,4].map(week=>({week,focus:'Focus'})),reflect:{coach:['Observe'],athlete:['Reflect'],metrics:['Measure'],decisionRule:'Retest'}};
}
test('four exact candidates reject unauthorized requests before loading and fail closed on wrong version or role',async()=>{
 let calls=0,wrong=false;
 const api=makeQaApi({verify:async t=>t==='founder',loadRefinedCandidate:async(id,role)=>{calls++;return {id,role,refinedVersion:wrong?'old':REFINED_PINS[id].version,learningGuidesVersion:REFINED_PINS[id].version}}});
 const req=(token,id='100',role='coach')=>new Request('https://fixture.test',{method:'POST',headers:token?{authorization:'Bearer '+token}:{},body:JSON.stringify({action:'refined_candidate',event:id,role})});
 assert.equal((await api(req())).status,401);assert.equal((await api(req('other'))).status,403);assert.equal((await api(req('founder','PLYO'))).status,400);assert.equal((await api(req('founder','100','admin'))).status,400);assert.equal(calls,0);
 for(const id of Object.keys(REFINED_PINS))for(const role of ['coach','athlete']){const response=await api(req('founder',id,role));assert.equal(response.status,200);assert.equal(response.headers.get('cache-control'),'no-store');const body=await response.json();assert.equal(body.version,REFINED_PINS[id].version);assert.equal(body.event.role,role);}
 assert.equal(calls,8);wrong=true;assert.equal((await api(req('founder'))).status,503);
});
test('read-only query uses exact allowlisted keys, versions and checksums, refuses unknown or missing source',async()=>{
 let calls=0;const tx=async(strings,...values)=>{calls++;assert.match(strings.join('?'),/content->'proposedDesign'/);assert.equal(values[0],REFINED_PINS['100'].key);assert.equal(values[1],REFINED_PINS['100'].version);assert.equal(values[2],REFINED_PINS['100'].checksum);return [{design:{fixture:true}}]};
 assert.deepEqual(await readRefinedDesign(tx,'100','coach'),{fixture:true});await assert.rejects(readRefinedDesign(tx,'PLYO','coach'));await assert.rejects(readRefinedDesign(tx,'100','admin'));assert.equal(calls,1);await assert.rejects(readRefinedDesign(async()=>[],'100','coach'));
});
test('sprint projections use all lesson mappings, exclude private fields and fail closed on invalid refs',()=>{
 for(const id of ['100','200'])for(const role of ['coach','athlete']){
  const d=fixture(id),e=projectRefinedSprint(d,fixtureRows,role,id);
  assert.equal(e.id,id);assert.equal(e.role,role);assert.equal(e.learningGuidesVersion,REFINED_PINS[id].version);assert.equal(Object.keys(e.learningGuides).length,REFINED_PINS[id].count);assert.equal(e.navigation.length,6);assert.equal(e.paths.length,7);assert.equal(e.sprint.visual.lessons.length,7);
  assert.equal(e.sprint.exerciseLibrary.ACC05.media.status,'pending');assert.equal(e.sprint.exerciseLibrary.ACC05.media.watchUrl,undefined);assert.equal(e.sprint.exerciseLibrary.ACC04,undefined);
  assert.ok(!JSON.stringify(e).includes('PRIVATE MARKER'));assert.ok(!JSON.stringify(e).includes('private/fixture'));assert.ok(Object.values(e.learningGuides).every(g=>g.videos.every(v=>v.status==='pending-approved-media'&&!v.youtubeId)));
  d.pathways[0].learningGuideIds=['missing'];assert.throws(()=>projectRefinedSprint(d,fixtureRows,role,id));
  const bad=fixture(id);bad.phases[0].exercises=['ACC04'];assert.throws(()=>projectRefinedSprint(bad,fixtureRows,role,id));
 }
});
