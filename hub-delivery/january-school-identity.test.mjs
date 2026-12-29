import assert from 'node:assert/strict';
import {authorizeSchoolIdentity} from '../supabase/functions/_shared/school-identity.ts';
const cohort={id:'school-a',organization_id:'org-a',programme_id:'programme-a'};
const other={id:'school-b',organization_id:'org-b',programme_id:'programme-b'};
const athletes=Array.from({length:40},(_,i)=>({id:'athlete-'+i,athlete_type:'school',access_status:'active',cohort_id:cohort.id,organization_id:cohort.organization_id,programme_id:cohort.programme_id}));
const staff=Array.from({length:6},(_,i)=>({id:'coach-'+i,access_status:'active',access_profile:'coach'}));
const repository={findSchoolAthlete:async id=>athletes.find(a=>a.id===id),findSchoolStaff:async id=>staff.find(a=>a.id===id),isStaffAssigned:async(id,c)=>staff.some(s=>s.id===id)&&c===cohort.id};
let passed=0;
for(const a of athletes){
 const code={athlete_id:a.id};
 assert.equal((await authorizeSchoolIdentity(repository,code,cohort,'athlete',code)).athlete.id,a.id);passed++;
 await assert.rejects(()=>authorizeSchoolIdentity(repository,code,other,'athlete',code));passed++;
 await assert.rejects(()=>authorizeSchoolIdentity(repository,code,cohort,'staff',code));passed++;
 await assert.rejects(()=>authorizeSchoolIdentity(repository,code,cohort,'athlete',{athlete_id:'other'}));passed++;
 for(const change of [{access_status:'inactive'},{programme_id:'other'},{organization_id:'other'},{athlete_type:'private'}]){
  const altered={...repository,findSchoolAthlete:async()=>({...a,...change})};
  await assert.rejects(()=>authorizeSchoolIdentity(altered,code,cohort,'athlete',code));passed++;
 }
}
for(const s of staff){
 const code={staff_id:s.id};
 assert.equal((await authorizeSchoolIdentity(repository,code,cohort,'staff',code)).staff.id,s.id);passed++;
 await assert.rejects(()=>authorizeSchoolIdentity(repository,code,other,'staff',code));passed++;
 await assert.rejects(()=>authorizeSchoolIdentity(repository,code,cohort,'athlete',code));passed++;
 await assert.rejects(()=>authorizeSchoolIdentity(repository,code,cohort,'staff',{staff_id:'other'}));passed++;
 for(const change of [{access_status:'inactive'},{access_profile:'parent'}]){
  await assert.rejects(()=>authorizeSchoolIdentity({...repository,findSchoolStaff:async()=>({...s,...change})},code,cohort,'staff',code));passed++;
 }
}
console.log(passed+' school identity scenarios passed with synthetic repository; no live enrollment or RLS claims.');
