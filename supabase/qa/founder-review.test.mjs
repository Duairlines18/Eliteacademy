import test from 'node:test';
import assert from 'node:assert/strict';
import {bearerToken} from '../functions/founder-parent-400m-preview/handler.mjs';
import {resolveReviewSubjects} from '../functions/founder-parent-400m-preview/subjects.ts';
import {createFounderReview} from '../functions/_shared/founder-review-core.mjs';
import {readSchoolDashboard} from '../functions/_shared/hub-service.ts';

test('both preview actions accept standard bearer syntax',()=>{
  const token='header.payloads.signature';
  assert.equal(bearerToken(new Request('https://fixture.invalid',{headers:{authorization:'Bearer '+token}})),token);
  assert.equal(bearerToken(new Request('https://fixture.invalid',{headers:{authorization:'Bearer invalid token'}})),undefined);
});
test('absent or malformed review scope cannot enumerate accounts',async()=>{
  const fail=new Proxy({},{get(){throw Error('unexpected database call');}});
  assert.deepEqual(await resolveReviewSubjects(fail),[]);
  assert.deepEqual(await resolveReviewSubjects(fail,'{"athleteIds":[],"cohortIds":[]}'),[]);
  await assert.rejects(resolveReviewSubjects(fail,'{"athleteIds":["*"],"cohortIds":[]}'),/Invalid scope/);
});
test('entitlement, scope and prior-week eligibility are checked on each request',async()=>{
  let enabled=true,active=true,reads=0;
  const review=createFounderReview({founderId:'qa',verifyUser:async()=>enabled?{id:'qa',email_confirmed_at:'verified'}:null,
    subjects:async()=>[{key:'one',label:'Fixture',role:'private-athlete',active}],
    loadPublished:async(_,week)=>{reads++;return week===1?{contentStatus:'published',readOnly:true}:null;}});
  await review('token',{action:'review',key:'one',week:1});
  await assert.rejects(review('token',{action:'review',key:'one',week:2}));
  active=false;await assert.rejects(review('token',{action:'review',key:'one',week:1}));
  enabled=false;await assert.rejects(review('token',{action:'list'}));
  assert.equal(reads,2);
});
test('school review rejects missing and future publications before secondary reads or session writes',async()=>{
  for(const at of [null,'2099-01-01']){
    const repository={loadCurrentProgramme:async()=>({cohort:{id:'cohort'},programme:{id:'prog'},week:{status:'live',verification_status:'verified',published_at:at}})};
    await assert.rejects(readSchoolDashboard(repository,{session:{cohort_id:'cohort'}},Date.now()),/prepar/i);
  }
});

test('school historical review uses cohort-scoped week loader and rejects future publication',async()=>{
  const calls=[];
  const repository={loadCurrentProgramme:async()=>{throw Error('wrong loader');},loadProgrammeWeek:async(id,week)=>{calls.push([id,week]);return {cohort:{id},programme:{id:'prog'},week:{status:'live',verification_status:'verified',published_at:'2099-01-01'}};}};
  await assert.rejects(readSchoolDashboard(repository,{session:{cohort_id:'fixture'}},Date.now(),1),/prepar/i);
  assert.deepEqual(calls,[['fixture',1]]);
});
