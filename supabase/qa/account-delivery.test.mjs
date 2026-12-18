import {PERFORMANCE_HUB_PRIVATE_PILOT_ATHLETE,privatePerformanceHubPilot} from '../functions/_shared/performance-hub-pilot.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import {bootstrapParentAthlete,loadParentHistory} from '../functions/_shared/parent-service.ts';
import {bootstrapPrivateAthlete} from '../functions/_shared/private-athlete-service.ts';
import {applyAccountAdjustments} from '../functions/_shared/account-adjustments.ts';
import {shapeBootstrap} from '../functions/_shared/hub-core.ts';
import {shapePrivateAthleteBootstrap} from '../functions/_shared/private-athlete-core.ts';
import {handleParentRequest} from '../functions/_shared/parent-handler.ts';
import {handlePrivateAthleteRequest} from '../functions/_shared/private-athlete-handler.ts';
const athlete={id:'a',full_name:'Test Athlete',display_name:'Test',athlete_user_id:'athlete-user',parent_user_id:'parent-user',programme_id:'assigned',current_week:6,cohort_id:'legacy',access_status:'active',access_reason:'complimentary',payment_status:'not_required'};
const bundle={cohort:{id:'a',current_week:6},programme:{id:'assigned',name:'Assigned',sport:'Athletics'},week:{week_number:6,status:'live',verification_status:'verified',published_at:'2026-10-19'},trainingDays:[{id:'day',day_key:'Monday',title:'Control',sort_order:1}],blocks:[{id:'b',training_day_id:'day',title:'Work',sort_order:1,content:{items:['Bridge 2 x 8'],video_links:[{item_index:0,exercise:'Bridge'}]},athlete_note:'Stop and contact coach if pain returns.'}],exercises:[{code:'BR',name:'Bridge',active:true,video_id:'abcdefghijk'}]};
function repository(profile=athlete){return {findParentAthlete:async()=>profile,findPrivateAthlete:async()=>profile,loadAssignedProgramme:async()=>structuredClone(bundle),loadCurrentProgramme:async()=>{throw Error('Cohort fallback must not override direct assignment')},listAssignedPublishedWeeks:async()=>[],listPublishedWeeks:async()=>[],listAssignedUpcomingWeeks:async()=>[{week_number:7,status:'draft',phase:'PRIVATE DRAFT',weekly_objective:'PRIVATE DRAFT'}],listAssignedProgrammeSchedule:async()=>[{week_number:6,status:'live',verification_status:'verified',published_at:'2026-10-19'},{week_number:7,status:'draft',weekly_objective:'PRIVATE DRAFT'}]};}
test('parent and athlete resolve the same direct programme and prescriptions despite stale cohort',async()=>{const r=repository();const parent=await bootstrapParentAthlete({user:{id:'parent-user'},repository:r});const privateData=await bootstrapPrivateAthlete({user:{id:'athlete-user'},repository:r});assert.deepEqual(parent.programme,privateData.programme);assert.equal(parent.programme.id,'assigned');assert.equal(parent.programme.week,6);assert.equal(parent.programme.sessions[0].itemSections[0].videoLinks.length,1);});
test('parent direct assignment works without a cohort',async()=>{const data=await bootstrapParentAthlete({user:{id:'parent-user'},repository:repository({...athlete,cohort_id:null})});assert.equal(data.programme.id,'assigned');});
test('reviewed text and legacy codes survive account adjustments',()=>{const result=applyAccountAdjustments({...bundle,blocks:[...bundle.blocks,{content:{exerciseCodes:['LEGACY']}}],exercises:[...bundle.exercises,{code:'LEGACY',name:'Legacy',active:true}]},{});assert.deepEqual(result.exercises.map(e=>e.code),['BR','LEGACY']);});
test('substitutions retain doses and reviewed text links with active canonical replacements',()=>{const b={...bundle,exercises:[...bundle.exercises,{code:'OLD',name:'Old movement',active:true}],blocks:[...bundle.blocks,{content:{prescriptions:[{exerciseCode:'OLD',dosage:'2 x 5',rest:'60 sec'}]}}]};const r=applyAccountAdjustments(b,{exercise_substitutions:[{fromExerciseCode:'OLD',toExerciseCode:'NEW',note:'Coach alternative'}]},[{code:'NEW',name:'Replacement movement',active:true}]);assert.equal(r.blocks[1].content.prescriptions[0].dosage,'2 x 5');assert.deepEqual(new Set(r.exercises.map(e=>e.code)),new Set(['BR','NEW']));});
test('upcoming draft phase and objective never leave either account bootstrap',async()=>{for(const fn of [bootstrapParentAthlete,bootstrapPrivateAthlete]){const result=await fn({user:{id:'user'},repository:repository()});assert.doesNotMatch(JSON.stringify(result),/PRIVATE DRAFT/);}});
test('an unpublished direct week stays preparing for both roles',async()=>{for(const fn of [bootstrapParentAthlete,bootstrapPrivateAthlete]){const r=repository();r.loadAssignedProgramme=async()=>({...bundle,week:{...bundle.week,published_at:null}});const result=await fn({user:{id:'user'},repository:r});assert.equal(result.contentStatus,'preparing');assert.ok(result.programme.sessions.every(s=>!s.items?.length&&!s.prescriptions?.length));}});
test('parent history uses the same direct assignment and applies notes/demos',async()=>{const r=repository();r.listAssignedPublishedWeeks=async()=>[{week_number:5}];r.loadAssignedProgrammeWeek=async()=>({...bundle,week:{...bundle.week,week_number:5}});const result=await loadParentHistory({user:{id:'parent-user'},weekNumber:5,repository:r});assert.equal(result.programme.week,5);assert.equal(result.programme.sessions[0].itemSections[0].videoLinks.length,1);});
test('instruction-only running prescriptions survive shaping without inventing an exercise or demo',()=>{const result=shapeBootstrap({...bundle,blocks:[{training_day_id:'day',title:'Running',content:{prescriptions:[{instruction:'3 x 80m; rest 3 min'}]}}]});assert.deepEqual(result.programme.sessions[0].itemSections[0].items,['3 x 80m; rest 3 min']);});
test('legacy root instructions remain visible on prescribed rest days',()=>{const result=shapeBootstrap({...bundle,blocks:[{training_day_id:'day',title:'Rest',content:{instruction:'Rest day'}}]});assert.deepEqual(result.programme.sessions[0].itemSections[0].items,['Rest day']);});
test('server copy capability uses existing role/ownership path and fails closed for mixed accounts',()=>{assert.equal(shapePrivateAthleteBootstrap({...athlete,parent_user_id:null},bundle).delivery.copyWorkout,true);assert.equal(shapePrivateAthleteBootstrap(athlete,bundle).delivery.copyWorkout,false);assert.equal(shapePrivateAthleteBootstrap({...athlete,athlete_user_id:null,parent_user_id:null},bundle).delivery.copyWorkout,false);});
test('both existing handlers reject unauthenticated requests before any repository use',async()=>{for(const fn of [handleParentRequest,handlePrivateAthleteRequest]){const response=await fn(new Request('https://example.invalid',{method:'POST',headers:{origin:'https://duairlineseliteacademy.com','content-type':'application/json'},body:JSON.stringify({action:'bootstrap',athleteId:'other-user'})}),{verifyUser:async()=>null,repository:new Proxy({},{get(){throw Error('Repository must not be used without authentication')}})});assert.equal(response.status,401);}});
test('substitution replaces every mirrored delivery reference while preserving dose and safety text',()=>{const b={...bundle,exercises:[{code:'OLD',name:'Squat',active:true,video_id:'oldvideo123'}],blocks:[{training_day_id:'day',content:{prescriptions:[{exerciseCode:'OLD',dosage:'2 x 8',rest:'60 sec'}],exerciseCodes:['OLD'],items:['Squat — 2 x 8; stop if symptoms return'],video_links:[{item_index:0,exercise:'Squat'}]}}]};const result=applyAccountAdjustments(b,{exercise_substitutions:[{fromExerciseCode:'OLD',toExerciseCode:'NEW',note:'Approved alternative'}]},[{code:'NEW',name:'Bridge',active:true,video_id:'newvideo123'}]);assert.deepEqual(result.exercises.map(e=>e.code),['NEW']);assert.deepEqual(result.blocks[0].content.exerciseCodes,['NEW']);assert.equal(result.blocks[0].content.video_links[0].exercise,'Bridge');assert.equal(result.blocks[0].content.items[0],'Bridge — 2 x 8; stop if symptoms return');assert.equal(result.blocks[0].content.prescriptions[0].rest,'60 sec');});

test('parent bootstrap resolves the authenticated parent, not a supplied athlete selector',async()=>{
 const lookedUp=[];
 const r=repository();
 r.findParentAthlete=async id=>{lookedUp.push(id);return athlete;};
 await bootstrapParentAthlete({user:{id:'parent-user',athleteId:'other-athlete'},repository:r});
 assert.deepEqual(lookedUp,['parent-user']);
});
test('private athlete bootstrap resolves the authenticated athlete, not a supplied athlete selector',async()=>{
 const lookedUp=[];
 const r=repository();
 r.findPrivateAthlete=async id=>{lookedUp.push(id);return athlete;};
 await bootstrapPrivateAthlete({user:{id:'athlete-user',athleteId:'other-athlete'},repository:r});
 assert.deepEqual(lookedUp,['athlete-user']);
});

test('private toolkit selection follows authenticated athlete and published direct programme, never a client-supplied subject',async()=>{
 const a={...athlete,id:PERFORMANCE_HUB_PRIVATE_PILOT_ATHLETE,athlete_user_id:'user-a',parent_user_id:null},b={...athlete,id:'synthetic-b',athlete_user_id:'user-b',parent_user_id:null};
 const r=repository(a),calls=[];
 r.findPrivateAthlete=async id=>id==='user-a'?a:id==='user-b'?b:null;
 r.assignedToolkits=async(...args)=>{calls.push(args);return args[2]===a.id?[{id:'400',title:'Assigned 400m'}]:[];};
 const own=await bootstrapPrivateAthlete({user:{id:'user-a',athleteId:b.id},repository:r});
 const other=await bootstrapPrivateAthlete({user:{id:'user-b',athleteId:a.id},repository:r});
 assert.equal(own.performanceHubPilot,true);assert.equal(other.performanceHubPilot,true);
 assert.deepEqual(own.toolkits,[{id:'400',title:'Assigned 400m'}]);assert.deepEqual(other.toolkits,[]);
 assert.deepEqual(calls,[['assigned','athlete_id',a.id,false],['assigned','athlete_id',b.id,false]]);
 const parent=await bootstrapParentAthlete({user:{id:'parent-user'},repository:r});assert.equal(parent.toolkits,undefined);assert.equal(calls.length,2);
 r.loadAssignedProgramme=async()=>({...bundle,week:{...bundle.week,published_at:null}});
 const pending=await bootstrapPrivateAthlete({user:{id:'user-a'},repository:r});assert.equal(pending.contentStatus,'preparing');assert.equal(pending.performanceHubPilot,false);assert.deepEqual(pending.toolkits,[]);assert.equal(calls.length,2);
});

test('private pilot requires exact authenticated subject, not a supplied identity or display name',()=>{const demo={id:PERFORMANCE_HUB_PRIVATE_PILOT_ATHLETE,athlete_user_id:'qa-user'};assert.equal(privatePerformanceHubPilot(demo,{id:'qa-user'}),true);assert.equal(privatePerformanceHubPilot(demo,{id:'other-user'}),false);assert.equal(privatePerformanceHubPilot({...demo,id:'other-athlete'},{id:'qa-user'}),false);assert.equal(privatePerformanceHubPilot(demo,{}),false);});

test('private dashboard is universal while individual toolkit grants stay isolated',async()=>{
 const a={...athlete,id:'real-athlete-a',athlete_user_id:'user-a',parent_user_id:null},b={...athlete,id:'real-athlete-b',athlete_user_id:'user-b',parent_user_id:null};
 const r=repository(a);r.findPrivateAthlete=async id=>id==='user-a'?a:b;
 r.assignedToolkits=async(programme,subject,id,coach)=>{assert.equal(programme,'assigned');assert.equal(subject,'athlete_id');assert.equal(coach,false);return id===a.id?[{id:'TJ',title:'Assigned triple jump'}]:[];};
 const own=await bootstrapPrivateAthlete({user:{id:'user-a',athleteId:b.id},repository:r});
 const other=await bootstrapPrivateAthlete({user:{id:'user-b',athleteId:a.id},repository:r});
 assert.equal(own.performanceHubPilot,true);assert.deepEqual(own.toolkits,[{id:'TJ',title:'Assigned triple jump'}]);
 assert.equal(other.performanceHubPilot,true);assert.deepEqual(other.toolkits,[]);
 r.findPrivateAthlete=async()=>({...a,access_status:'paused'});
 await assert.rejects(bootstrapPrivateAthlete({user:{id:'user-a'},repository:r}),e=>e.code==='ACCESS_PAUSED');
 r.findPrivateAthlete=async()=>a;r.assignedToolkits=async()=>{throw Error('catalogue unavailable');};
 const fallback=await bootstrapPrivateAthlete({user:{id:'user-a'},repository:r});
 assert.equal(fallback.performanceHubPilot,true);assert.deepEqual(fallback.toolkits,[]);assert.equal(fallback.programme.id,'assigned');
});

test('private standard cannot be activated for a mismatched authenticated subject',async()=>{const r=repository({...athlete,parent_user_id:null});r.assignedToolkits=async()=>{throw Error('must not query a foreign toolkit grant')};const result=await bootstrapPrivateAthlete({user:{id:'other-user'},repository:r});assert.equal(result.performanceHubPilot,false);assert.deepEqual(result.toolkits,[]);});
