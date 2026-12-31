import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {makeQaApi} from './api-handler.mjs';
import {founderVerifier} from './auth.mjs';
const fake={coach:Array.from({length:5},(_,i)=>({id:i,coach:'coach-only marker'})),athlete:Array.from({length:5},(_,i)=>({id:i}))};
const origin='https://duairlineseliteacademy.com';
const handler=makeQaApi({verify:async token=>token==='qa',events:fake});
const req=(method='POST',token='',body={role:'coach'},o=origin)=>new Request('https://example.test/functions/v1/specialist-toolkit-qa',{method,headers:{origin:o,...(token?{Authorization:'Bearer '+token}:{})},...(method==='POST'?{body:JSON.stringify(body)}:{})});
test('QA-only API denies unknown identities and forbidden origins, and separates roles',async()=>{
 assert.equal((await handler(req('POST'))).status,401);
 assert.equal((await handler(req('POST','customer'))).status,403);
 assert.equal((await handler(req('POST','qa',{role:'coach'},'https://untrusted.test'))).status,403);
 assert.equal((await handler(req('GET','qa'))).status,405);
 assert.equal((await handler(req('POST','qa',{role:'director'}))).status,400);
 const e=await handler(req('POST','qa',{action:'eligibility'}));assert.deepEqual(await e.json(),{eligible:true,version:'2.1.0'});
 const a=await handler(req('POST','qa',{role:'athlete'}));assert.equal(a.headers.get('cache-control'),'no-store');assert.ok(!(await a.text()).includes('coach-only'));
 const c=await handler(req('POST','qa',{role:'coach'}));assert.equal((await c.json()).events.length,5);
 assert.equal((await handler(req('OPTIONS'))).headers.get('access-control-allow-origin'),origin);
});
test('verified identity and live enabled check are both required',async()=>{
 const client={auth:{getUser:async token=>({data:{user:{id:token,email_confirmed_at:'confirmed'}},error:null})}};
 assert.equal(await founderVerifier(client,['qa'],async()=>true)('customer'),false);
 assert.equal(await founderVerifier(client,['qa'],async()=>false)('qa'),false);
 assert.equal(await founderVerifier(client,['qa'],async()=>true)('qa'),true);
});
test('static integration contains only generic renderer; dashboard requires server eligibility',()=>{
 const html=readFileSync('index.html','utf8'),page=readFileSync('hub/specialist-toolkits/index.html','utf8'),script=readFileSync('hub/specialist-toolkits/preview.mjs','utf8');
 assert.match(html,/authEdgePost\('specialist-toolkit-qa',\{action:'eligibility'\},stamp\)/);
 assert.match(html,/result\?\.eligible!==true\|\|stamp!==sessionStamp\(\)/);
 assert.match(html,/if\(HUB_STATE\.audience==='private-athlete'\)void mountSpecialistQaEntry\(\);/);
 const shared=html.slice(html.indexOf('  function renderSharedWeeklyDashboard(){'),html.indexOf('  function renderAthleteDashboard(){'));
 assert.doesNotMatch(shared,/mountSpecialistQaEntry|specialist-toolkit-qa/,'shared parent dashboard has no specialist hook');
 assert.match(page,/href="\/#\/hub\/athlete"/);
 assert.match(script,/functions\/v1\/specialist-toolkit-qa/);
 assert.doesNotMatch(script,/prototype_html|contributorSlots|coach-only marker/);
});

test('private entry requires QA session, server approval and current route; other identities never see it',async()=>{
 const html=readFileSync('index.html','utf8');
 const code=html.slice(html.indexOf('  function renderPrivateAthleteCompact(){'),html.indexOf('  function parentSessionLabel('));
 function fixture({audience='private-athlete',email='qa.preview@example.test',eligible=true,mode='account',hash='#/hub/athlete',stale=false,connected=true}={}){
  const calls={render:0,session:0,edge:0,cards:0};let stamp='one';
  const intro={after:()=>calls.cards++};const main={isConnected:connected,querySelector:s=>s==='[data-specialist-qa-entry]'?(calls.cards?{}:null):intro};
  const ctx={HUB_STATE:{audience},session:()=>({mode}),sessionStamp:()=>stamp,root:{querySelector:()=>main},location:{hash},renderSharedWeeklyDashboard:()=>calls.render++,accountClient:()=>({auth:{getSession:async()=>{calls.session++;return {data:{session:{user:{email}}}}}}}),authEdgePost:async(name,body,seen)=>{calls.edge++;assert.equal(name,'specialist-toolkit-qa');assert.equal(body.action,'eligibility');assert.equal(seen,'one');if(stale)stamp='two';return {eligible}},document:{createElement:()=>({dataset:{},append(){}})}};
  vm.createContext(ctx);vm.runInContext(code+';globalThis.run=renderPrivateAthleteCompact;globalThis.mount=mountSpecialistQaEntry;',ctx);return {calls,ctx};
 }
 for(const audience of ['parent','professional','school-athlete','staff','sports-director']){const {calls,ctx}=fixture({audience});ctx.run();await ctx.mount();assert.deepEqual(calls,{render:1,session:0,edge:0,cards:0});}
 for(const [options,edge] of [[{email:'customer@example.test'},0],[{mode:'shared'},0],[{eligible:false},1],[{stale:true},1],[{hash:'#/hub/session/x'},1],[{connected:false},1]]){const {calls,ctx}=fixture(options);await ctx.mount();assert.equal(calls.edge,edge);assert.equal(calls.cards,0);}
 for(const hash of ['#/hub','#/hub/','#/hub/athlete','#/hub/staff']){const {calls,ctx}=fixture({hash});ctx.run();await new Promise(r=>setImmediate(r));assert.deepEqual(calls,{render:1,session:1,edge:1,cards:1});await ctx.mount();assert.equal(calls.cards,1);}
});

test('production renderer uses academy palette and compact event-specific learning navigation',()=>{const script=readFileSync('hub/specialist-toolkits/preview.mjs','utf8'),css=readFileSync('hub/specialist-toolkits/preview.css','utf8'),html=readFileSync('index.html','utf8');for(const color of ['#204735','#28513e','#315c47','#183a2b']){assert.ok(css.includes(color));assert.ok(html.includes(color));}for(const id of ['100','200','400','LJ','TJ'])assert.ok(script.includes(id));assert.match(script,/function illustration/);assert.match(script,/function compactMenu/);assert.match(script,/My Development Plan/);assert.match(script,/data-go="plan:/);assert.doesNotMatch(script,/Visualise is not available for the 100m/);});

test('draft catalogue reads only after authorization, uses exact role-specific drafts and preserves legacy catalogue',async()=>{
 const ids=['100','200','400','LJ','TJ'];
 const events=Object.fromEntries(['coach','athlete'].map(role=>[role,ids.map(id=>({id,role,legacy:true}))]));
 const drafts=['100','200','PLYO'].map(id=>({event_key:id,version:'2.1.0',published_at:null,athlete_content:{id,role:'athlete',draft:true},coach_content:{id,role:'coach',draft:true,privateMarker:'coach-only'}}));
 let reads=0;const handler=makeQaApi({verify:async t=>t==='qa',events,loadDrafts:async()=>{reads++;return drafts}});
 for(const token of ['', 'customer'])assert.equal((await handler(req('POST',token,{action:'draft_catalogue',role:'coach'}))).status,token?403:401);
 assert.equal(reads,0);
 assert.equal((await (await handler(req('POST','qa',{role:'coach'}))).json()).events.length,5);
 assert.equal(reads,0);
 for(const role of ['coach','athlete']){
  const response=await handler(req('POST','qa',{action:'draft_catalogue',role}));
  assert.equal(response.status,200);assert.equal(response.headers.get('cache-control'),'no-store');
  const p=await response.json();assert.equal(p.draftPreview,true);assert.equal(p.events.length,6);
  for(const id of ['100','200','PLYO'])assert.deepEqual(p.events.find(e=>e.id===id),drafts.find(d=>d.event_key===id)[role+'_content']);
  for(const id of ['400','LJ','TJ'])assert.deepEqual(p.events.find(e=>e.id===id),events[role].find(e=>e.id===id));
  assert.equal(JSON.stringify(p).includes('coach-only'),role==='coach');
 }
 drafts[0].published_at='2026-01-01T00:00:00Z';assert.equal((await handler(req('POST','qa',{action:'draft_catalogue',role:'coach'}))).status,200);
 drafts[0].published_at='2999-01-01T00:00:00Z';assert.equal((await handler(req('POST','qa',{action:'draft_catalogue',role:'coach'}))).status,503);
 drafts[0].published_at=null;drafts[0].athlete_content.role='coach';assert.equal((await handler(req('POST','qa',{action:'draft_catalogue',role:'athlete'}))).status,503);
});

// Triple Jump v2.2.0 private projection and gate regressions.
import './tj-v22.test.mjs';

import './lj-v22.test.mjs';
