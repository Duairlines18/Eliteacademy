import test from 'node:test';
import assert from 'node:assert/strict';
import {projectTripleJumpV22} from './tj-v22-projection.mjs';
import {fixtureDesign,oldEdition,exerciseRows,projected,codes,phaseIds,visualIds,pathIds} from './tj-v22-fixture.mjs';
import {makeQaApi} from './api-handler.mjs';
test('TJ v2.2 projection is exact, private-field-free and stable across roles',()=>{
 for(const role of ['coach','athlete']){
  const e=projected(role);
  assert.deepEqual(e.tj.phases.map(p=>p.id),phaseIds);
  assert.deepEqual(e.tj.visual.map(p=>p.id),visualIds);
  assert.deepEqual(e.paths.map(p=>p.id),pathIds);
  assert.deepEqual(Object.keys(e.tj.exerciseLibrary).sort(),[...codes].sort());
  assert.equal(e.tj.competition.flatMap(g=>g.items).length,9);
  assert.equal(e.weeks.flatMap(w=>w.resources).length,8);
  for(const r of e.weeks.flatMap(w=>w.resources)){const p=e.paths.find(x=>x.id===r.pathwayId);assert.equal(r.title,p.title);assert.equal(r.cue,p.cues.join(' '));}
  assert.equal(e.tj.phases[0].goal,fixtureDesign.phases[0].goal);
  assert.equal(e.tj.phases[0].detail,fixtureDesign.phases[0].detail);
  assert.deepEqual(e.tj.phases[0].cues,fixtureDesign.phases[0].cues);
  assert.deepEqual(e.phasePhotos,oldEdition(role).phasePhotos);
  assert.equal(e.navigation.length,6);
  assert.equal(e.paths[2].progressionExercises[0],'TJ05');
  assert.equal(e.paths[6].progressionExercises[0],'TJ05');
  assert.ok(!e.paths.some(p=>p.supporting.includes('TJ05')||p.application.includes('TJ05')));
  assert.ok(Object.values(e.tj.exerciseLibrary).every(x=>!x.media&&x.mediaStatus.startsWith('pending')));
  assert.doesNotMatch(JSON.stringify(e),/PRIVATE_FIXTURE|prototype_html|approvedDesign|simulator|formula/i);
 }
});
test('invalid mappings, role, photographs and week links fail closed',()=>{
 assert.throws(()=>projectTripleJumpV22(fixtureDesign,oldEdition('athlete'),exerciseRows,'coach'));
 const bad=structuredClone(exerciseRows);bad[0].active=false;
 assert.throws(()=>projectTripleJumpV22(fixtureDesign,oldEdition('athlete'),bad,'athlete'));
 const wrong=structuredClone(exerciseRows);wrong[0].name='Wrong name';
 assert.throws(()=>projectTripleJumpV22(fixtureDesign,oldEdition('athlete'),wrong,'athlete'));
 const old=oldEdition('athlete');delete old.phasePhotos.hop;
 assert.throws(()=>projectTripleJumpV22(fixtureDesign,old,exerciseRows,'athlete'));
 const link=oldEdition('athlete');link.weeks[0].resources[0].pathwayId='wrong';
 assert.throws(()=>projectTripleJumpV22(fixtureDesign,link,exerciseRows,'athlete'));
});
test('media requires both reviews, exact exercise ID, and shared founder slot identity',()=>{
 const asset={youtubeId:'a1234567890',playbackValidated:true,contentValidated:true};
 const registry={'tj-phase-approach':asset,'ACC04':asset,'PLY01':{...asset,contentValidated:false},'PLY02':{...asset,youtubeId:'b1234567890'},'tj-hips':{...asset,youtubeId:'bad',src:'https://evil.test/x.mp4'}};
 const e=projectTripleJumpV22(fixtureDesign,oldEdition('athlete'),exerciseRows,'athlete',registry);
 assert.equal(e.tj.phases[0].video.verified,true);
 assert.deepEqual(e.tj.phases[0].video,e.tj.visual[1].videos[0]);
 assert.equal(e.tj.exerciseLibrary.ACC04.media.youtubeId,asset.youtubeId);
 assert.equal(e.tj.exerciseLibrary.PLY01.media,undefined);
 assert.equal(e.tj.exerciseLibrary.PLY02.media,undefined);
 assert.equal(e.tj.visual[2].video.verified,undefined);
});
test('candidate API denies before reading, validates role and preserves other previews',async()=>{
 const roles=['coach','athlete'],ids=['100','200','400','LJ','TJ'];
 const events=Object.fromEntries(roles.map(role=>[role,ids.map(id=>({id,role,legacy:true}))]));
 const drafts=['100','200','PLYO'].map(event_key=>({event_key,version:'2.1.0',published_at:null,coach_content:{id:event_key,role:'coach'},athlete_content:{id:event_key,role:'athlete'}}));
 let calls=0,broken=false;
 const handler=makeQaApi({verify:async token=>token==='founder',events,loadDrafts:async()=>drafts,loadTripleJumpV22:async role=>{calls++;if(broken)throw Error('not available');return projected(role)}});
 const req=(token,role,action='triple_jump_candidate')=>handler(new Request('https://duairlineseliteacademy.com',{method:'POST',headers:{origin:'https://duairlineseliteacademy.com',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify({role,action})}));
 assert.equal((await req(null,'coach')).status,401);assert.equal((await req('customer','coach')).status,403);assert.equal((await req('founder','director')).status,400);assert.equal(calls,0);
 for(const role of roles){const res=await req('founder',role);assert.equal(res.status,200);assert.equal(res.headers.get('cache-control'),'no-store');const data=await res.json();assert.equal(data.event.role,role);assert.equal(data.event.tjVersion,'2.2.0');assert.equal(data.draftPreview,true);}
 const full=await (await req('founder','coach','draft_catalogue')).json();assert.equal(full.events.length,6);assert.equal(full.events.find(x=>x.id==='TJ').tjVersion,'2.2.0');
 broken=true;assert.equal((await req('founder','coach')).status,503);const fallback=await (await req('founder','athlete','draft_catalogue')).json();assert.equal(fallback.tjCandidateUnavailable,true);assert.equal(fallback.events.length,6);assert.equal(fallback.events.find(x=>x.id==='TJ').legacy,true);
});
