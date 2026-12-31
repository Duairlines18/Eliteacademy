import test from 'node:test';
import assert from 'node:assert/strict';
import {projectLongJumpV22} from './lj-v22-projection.mjs';
import {fixtureDesign,oldEdition,exerciseRows,projected,codes,pending,phaseIds,visualIds,flightIds,pathIds,links} from './lj-v22-fixture.mjs';
import {makeQaApi} from './api-handler.mjs';
test('LJ v2.2 exact structure, original week links, roles, and no private fields',()=>{
 for(const role of ['coach','athlete']){
  const e=projected(role);
  assert.deepEqual(e.lj.phases.map(p=>p.id),phaseIds);
  assert.deepEqual(e.lj.visual.map(p=>p.id),visualIds);
  assert.deepEqual(e.lj.flights.map(p=>p.id),flightIds);
  assert.deepEqual(e.paths.map(p=>p.id),pathIds);
  assert.deepEqual(Object.keys(e.lj.exerciseLibrary).sort(),[...codes].sort());
  assert.deepEqual(Object.keys(e.lj.provisionalDemonstrations).sort(),[...pending].sort());
  assert.equal(e.lj.competition.flatMap(g=>g.items).length,9);
  assert.deepEqual(e.weeks.map(w=>w.resources.map(r=>r.pathwayId)),links);
  assert.deepEqual(e.weeks,oldEdition(role).weeks);
  assert.equal(e.lj.phases[0].goal,fixtureDesign.phases[0].goal);
  assert.deepEqual(e.lj.phases[0].cues,fixtureDesign.phases[0].cues);
  assert.deepEqual(e.phasePhotos,{});
  assert.equal(e.navigation.length,6);
  assert.ok(Object.values(e.lj.exerciseLibrary).every(x=>!x.media&&x.mediaStatus.startsWith('pending')));
  assert.ok(Object.values(e.lj.provisionalDemonstrations).every(x=>!x.media&&x.status.includes('not an active exercise')));
  assert.equal(JSON.stringify(e).includes('Coach-only fixture'),role==='coach');
  assert.doesNotMatch(JSON.stringify(e),/PRIVATE_FIXTURE|prototype_html|approvedDesign|simulator|formula/i);
 }
});
test('LJ rejects mismatched data and does not borrow TJ phase photos',()=>{
 assert.throws(()=>projectLongJumpV22(fixtureDesign,oldEdition('athlete'),exerciseRows,'coach'));
 const inactive=structuredClone(exerciseRows);inactive[0].active=false;
 assert.throws(()=>projectLongJumpV22(fixtureDesign,oldEdition('athlete'),inactive,'athlete'));
 const wrong=structuredClone(exerciseRows);wrong[0].name='Wrong';
 assert.throws(()=>projectLongJumpV22(fixtureDesign,oldEdition('athlete'),wrong,'athlete'));
 const bad=oldEdition('athlete');bad.weeks[0].resources[0].pathwayId='unknown';
 assert.throws(()=>projectLongJumpV22(fixtureDesign,bad,exerciseRows,'athlete'));
 const photo='UklGRhwAAABXRUJQVlA4TA8AAAAvA8AAAAcQ/Y/+ByKi/wEA';
 const photos={approach:{event:'TJ',phase:'approach',webp:photo,rightsValidated:true,contentValidated:true},landing:{event:'LJ',phase:'landing',webp:photo,rightsValidated:true,contentValidated:true}};
 assert.deepEqual(projectLongJumpV22(fixtureDesign,oldEdition('athlete'),exerciseRows,'athlete',{},photos).phasePhotos,{landing:photo});
});
test('LJ multiple media are individually authorised and library IDs match',()=>{
 const asset={youtubeId:'a1234567890',playbackValidated:true,contentValidated:true,rightsValidated:true,attribution:'Fixture rights holder'};
 const e=projectLongJumpV22(fixtureDesign,oldEdition('athlete'),exerciseRows,'athlete',{'lj-phase-approach':asset,'lj-phase-approach-additional-2':asset,'lj-flight-sail-championship':asset,ACC04:asset,PLY01:{...asset,rightsValidated:false},PLY02:{...asset,youtubeId:'b1234567890'},'LJ-T01':asset});
 assert.equal(e.lj.phases[0].videos.length,2);
 assert.equal(e.lj.phases[0].videos[1].verified,true);
 assert.equal(e.lj.flights[0].championship.verified,true);
 assert.equal(e.lj.exerciseLibrary.ACC04.media.youtubeId,asset.youtubeId);
 assert.equal(e.lj.exerciseLibrary.PLY01.media,undefined);
 assert.equal(e.lj.exerciseLibrary.PLY02.media,undefined);
 assert.equal(e.lj.provisionalDemonstrations['LJ-T01'].media,undefined);
});
test('LJ founder-only API denies ordinary users before any candidate read and isolates catalogue failures',async()=>{
 const roles=['coach','athlete'],ids=['100','200','400','LJ','TJ'];
 const events=Object.fromEntries(roles.map(role=>[role,ids.map(id=>({id,role,legacy:true}))]));
 const drafts=['100','200','PLYO'].map(event_key=>({event_key,version:'2.1.0',published_at:null,coach_content:{id:event_key,role:'coach'},athlete_content:{id:event_key,role:'athlete'}}));
 let calls=0,broken=false;
 const handler=makeQaApi({verify:async token=>token==='founder',events,loadDrafts:async()=>drafts,loadTripleJumpV22:async role=>({id:'TJ',role,tjVersion:'2.2.0'}),loadLongJumpV22:async role=>{calls++;if(broken)throw Error('unavailable');return projected(role)}});
 const req=(token,role,action='long_jump_candidate')=>handler(new Request('https://duairlineseliteacademy.com',{method:'POST',headers:{origin:'https://duairlineseliteacademy.com',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify({role,action})}));
 assert.equal((await req(null,'coach')).status,401);assert.equal((await req('customer','coach')).status,403);assert.equal((await req('founder','director')).status,400);assert.equal(calls,0);
 const normal=await (await req('founder','coach','catalogue')).json();assert.equal(normal.events.find(x=>x.id==='LJ').legacy,true);assert.equal(calls,0);
 for(const role of roles){const r=await req('founder',role);assert.equal(r.status,200);assert.equal(r.headers.get('cache-control'),'no-store');const body=await r.json();assert.equal(body.event.role,role);assert.equal(body.event.ljVersion,'2.2.0');assert.equal(body.draftPreview,true);}
 let catalogue=await (await req('founder','coach','draft_catalogue')).json();assert.equal(catalogue.events.length,6);assert.equal(catalogue.events.find(x=>x.id==='LJ').ljVersion,'2.2.0');assert.equal(catalogue.events.find(x=>x.id==='TJ').tjVersion,'2.2.0');
 broken=true;assert.equal((await req('founder','athlete')).status,503);catalogue=await (await req('founder','athlete','draft_catalogue')).json();assert.equal(catalogue.ljCandidateUnavailable,true);assert.equal(catalogue.events.find(x=>x.id==='LJ').legacy,true);assert.equal(catalogue.events.find(x=>x.id==='TJ').tjVersion,'2.2.0');
});
