import test from 'node:test';
import assert from 'node:assert/strict';
import {eligibleEdition,editableFields,applyEdits,fingerprint,createEditorApi} from './editor-core.mjs';
const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const sample=role=>({id:'100',role,title:'Original title',cue:'Original cue',intro:'Introduction',lesson:{cue:'Mechanics',intro:'Read this',parts:[['Heading','Explanation']],remember:'Remember',quiz:['Question','Answer']},paths:[{id:'fixed-drill',title:'Acceleration',foundation:'Foundation',video:{youtubeId:'abcdefghijk'},exercises:[{id:'fixed-exercise',name:'Drill'}],observe:'Coach observation'}],modules:[{name:'Mechanics',coach:'Coach only'}],competition:['Prepare'],weeks:[{title:'Week one',resources:[{pathwayId:'fixed-drill',cue:'Cue'}]}]});
const base={id:id(1),event_key:'100',version:'2.1.0',published_at:'2026-01-01T00:00:00Z',assignments:2,athlete_content:sample('athlete'),coach_content:sample('coach')};
const edit={role:'athlete',path:['lesson','parts',0,1],value:'New explanation'};
const req=(action,body={},token='founder',origin='https://duairlineseliteacademy.com')=>new Request('https://fixture.invalid',{method:'POST',headers:{authorization:'Bearer '+token,origin,'content-type':'application/json'},body:JSON.stringify({action,...body})});
test('existing exact edition eligible, unknown versions and assigned or published revisions excluded',()=>{
 assert.equal(eligibleEdition(base),true);
 for(const bad of [{...base,version:'unknown'},{...base,event_key:'800'},{...base,published_at:'2099-01-01'},{...base,version:'founder-draft-v1-20261229000000000-'+id(1)+'-'+id(2),published_at:null,assignments:1},{...base,version:'founder-draft-v1-20261229000000000-'+id(1)+'-'+id(2),published_at:'2026-01-01',assignments:0}])assert.equal(eligibleEdition(bad),false);
});
test('edits preserve source, role, other edition, media, exercise mapping and navigation',()=>{
 const before=structuredClone(base);
 const next=applyEdits(base,[edit]);
 assert.equal(next.athlete_content.lesson.parts[0][1],'New explanation');
 assert.deepEqual(base,before);assert.deepEqual(next.coach_content,base.coach_content);
 assert.deepEqual(next.athlete_content.paths,base.athlete_content.paths);
 assert.equal(editableFields(base.athlete_content,'athlete').some(f=>f.path.includes('observe')),false);
 assert.equal(editableFields(base.coach_content,'coach').some(f=>f.path.includes('observe')),true);
});
test('deny arbitrary paths, athlete coach-only fields, script/URL content, duplicate edits and unsafe roles',()=>{
 for(const bad of [
 {...edit,path:['role']},{...edit,path:['__proto__','x']},{...edit,path:['paths',0,'video','youtubeId']},{...edit,path:['paths',0,'exercises',0,'id']},{...edit,path:['paths',0,'observe']},{...edit,role:'admin'},{...edit,value:'<script>alert(1)</script>'},{...edit,value:'https://example.invalid'},{...edit,value:'   '},{...edit,value:'Explanation'}])assert.throws(()=>applyEdits(base,[bad]));
 assert.throws(()=>applyEdits(base,[edit,edit]));
 assert.throws(()=>applyEdits({...base,coach_content:{...base.coach_content,role:'athlete'}},[edit]));
});
test('exact founder gate before data access; immutable draft creation; stale source and publish denied',async()=>{
 let reads=0,saves=0,last;
 const store={list:async()=>{reads++;return [base,{...base,id:id(8),version:'unknown'}]},read:async key=>{reads++;return key===base.id?base:null},append:async(key,build)=>{if(key!==base.id)return null;const next=await build(base);if(!next)return null;saves++;last={...next,id:id(2),assignments:0};return last}};
 const verify=async token=>token==='founder';
 const api=createEditorApi({enabled:true,verify,store});
 for(const token of ['ordinary-parent','athlete','coach','director','other-admin']){
  assert.equal((await api(req('editor_catalogue',{},token))).status,403);
  assert.equal((await api(req('editor_save',{id:base.id,fingerprint:'0'.repeat(64),edits:[edit]},token))).status,403);
 }
 assert.equal((await createEditorApi({enabled:false,verify,store})(req('editor_catalogue'))).status,403);
 assert.equal((await api(req('editor_catalogue',{},'founder','https://other.invalid'))).status,403);
 assert.equal(reads,0);assert.equal(saves,0);
 const catalogue=await (await api(req('editor_catalogue'))).json();assert.equal(catalogue.editions.length,1);assert.equal(catalogue.editions[0].athlete_content,undefined);
 const source=await (await api(req('editor_read',{id:base.id}))).json();assert.equal(source.fingerprint,await fingerprint(base));assert.equal(source.draftOnly,true);
 assert.equal((await api(req('editor_save',{id:base.id,fingerprint:'0'.repeat(64),edits:[edit]}))).status,409);
 assert.equal(saves,0);
 assert.equal((await api(req('editor_save',{id:base.id,fingerprint:source.fingerprint,edits:[edit],published_at:'now'}))).status,400);
 assert.equal((await api(req('editor_publish',{id:base.id}))).status,400);
 const response=await api(req('editor_save',{id:base.id,fingerprint:source.fingerprint,edits:[edit]}));assert.equal(response.status,201);
 const saved=await response.json();assert.equal(saved.draftOnly,true);assert.equal(saved.edition.publishedAt,null);assert.equal(saved.edition.assignments,0);
 assert.equal(saves,1);assert.equal(last.athlete_content.lesson.parts[0][1],edit.value);assert.equal(base.published_at,'2026-01-01T00:00:00Z');
});
