import test from 'node:test';
import assert from 'node:assert/strict';
import {makeQaApi} from './api-handler.mjs';
import {readSprintV225,readSprintV227} from './sprint-v225-loader.mjs';
import {projectSprintV225} from './sprint-v225-projection.mjs';
test('sprint candidate rejects unauthorized requests before loading',async()=>{
 let calls=0;
 const api=makeQaApi({verify:async t=>t==='founder',loadSprintV225:async role=>{calls++;return {id:'100',role,sprintVersion:'2.2.5'}}});
 const req=(token,role='coach')=>new Request('https://example.com',{method:'POST',headers:token?{authorization:'Bearer '+token}:{},body:JSON.stringify({action:'sprint_candidate',role})});
 assert.equal((await api(req())).status,401);
 assert.equal((await api(req('other'))).status,403);
 assert.equal((await api(req('founder','admin'))).status,400);
 assert.equal(calls,0);
 for(const role of ['coach','athlete']){const res=await api(req('founder',role));assert.equal(res.status,200);assert.equal(res.headers.get('cache-control'),'no-store');assert.equal((await res.json()).version,'2.2.5')}
 assert.equal(calls,2);
});
test('wrong version fails closed',async()=>{
 const api=makeQaApi({verify:async()=>true,loadSprintV225:async role=>({id:'100',role,sprintVersion:'2.1.0'})});
 assert.equal((await api(new Request('https://example.com',{method:'POST',headers:{authorization:'Bearer founder'},body:JSON.stringify({action:'sprint_candidate',role:'coach'})}))).status,503);
});
test('loader rejects missing pinned source and invalid role',async()=>{
 let calls=0;
 const sql={begin:async(mode,fn)=>{assert.equal(mode,'read only');return fn(async()=>{calls++;return []})}};
 await assert.rejects(readSprintV225(sql,'admin'));assert.equal(calls,0);
 await assert.rejects(readSprintV225(sql,'coach'));assert.equal(calls,1);
 assert.throws(()=>projectSprintV225({},[],'admin'));
});

test('V2.2.7 pinned source remains founder-only and is used by catalogue and explicit route',async()=>{
 const roles=['coach','athlete'], ids=['100','200','400','LJ','TJ'];const events=Object.fromEntries(roles.map(role=>[role,ids.map(id=>({id,role}))]));const drafts=['100','200','PLYO'].map(id=>({event_key:id,version:'2.1.0',published_at:null,athlete_content:{id,role:'athlete'},coach_content:{id,role:'coach'}}));let calls=0;const api=makeQaApi({verify:async t=>t==='founder',events,loadDrafts:async()=>drafts,loadSprintV227:async role=>{calls++;return {id:'100',role,sprintVersion:'2.2.7'}},loadPerformanceTools:async()=>({version:'1.5.0'})});const req=(action,role,token='founder')=>new Request('https://example.com',{method:'POST',headers:{authorization:'Bearer '+token},body:JSON.stringify({action,role})});assert.equal((await api(req('draft_catalogue','coach','other'))).status,403);assert.equal(calls,0);for(const role of roles){const normal=await (await api(req('catalogue',role))).json();assert.equal(normal.events.find(x=>x.id==='100').sprintVersion,undefined);const draft=await(await api(req('draft_catalogue',role))).json();assert.equal(draft.events.length,6);assert.equal(draft.events.find(x=>x.id==='100').sprintVersion,'2.2.7');assert.equal(draft.performanceTools.version,'1.5.0');const direct=await(await api(req('sprint_candidate',role))).json();assert.equal(direct.version,'2.2.7');assert.equal(direct.event.role,role);assert.equal(direct.performanceTools.version,'1.5.0');}assert.equal(calls,4);
 const sql={begin:async(mode,fn)=>{assert.equal(mode,'read only');return fn(async strings=>{assert.ok(strings.join('').includes("version='2.2.7'"));return []})}};await assert.rejects(readSprintV227(sql,'coach'));
});
