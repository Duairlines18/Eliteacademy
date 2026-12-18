import test from 'node:test';
import assert from 'node:assert/strict';
import {validateInstitutionalDraft, previewInstitutionalDraft, contrastRatio} from '../supabase/functions/_shared/institutional-config.mjs';
import {authorizeSchoolIdentity} from '../supabase/functions/_shared/school-identity.ts';
const id = n => '00000000-0000-4000-8000-'+String(n).padStart(12,'0');
function school(n, duration, expected, kinds, toolkitCount, palette) {
  return {version:1,organizationId:id(n),cohortId:id(n+1),programmeId:id(n+2),
    branding:{version:1,name:'Synthetic School '+n,motto:'Build with purpose',secondaryMotto:'',crestKey:'school-'+n+'/crest.webp',palette:{...palette}},
    durationWeeks:duration,startDate:'2027-01-04',endDate:'2027-04-30',expectedCoachedSessionsPerWeek:expected,
    weeks:[{number:1,phase:'Foundation',days:kinds.map((kind,i)=>({trainingDayId:id(n+10+i),kind}))}],
    toolkits:Array.from({length:toolkitCount},(_,i)=>({editionId:id(n+40+i),coachOnly:i===1}))};
}
const blue={accent:'#174078',onAccent:'#ffffff',paper:'#ffffff',ink:'#162434',deep:'#10274b',onDeep:'#ffffff',soft:'#e1ebff',line:'#a1b2c7'};
const plum={accent:'#702650',onAccent:'#ffffff',paper:'#fff8f9',ink:'#301726',deep:'#3d1930',onDeep:'#ffffff',soft:'#f5d6e8',line:'#bc9ba8'};
Object.freeze(blue);Object.freeze(plum);
const a=()=>school(100,4,2,['coached','coached','optional','routine'],0,blue);
const b=()=>school(200,10,5,['coached','coached','coached','coached','coached'],3,plum);
test('two non-Saints brands, different durations and expected versus actual sessions',()=>{
  const x=previewInstitutionalDraft(a()),y=previewInstitutionalDraft(b());
  assert.equal(x.durationWeeks,4);assert.equal(y.durationWeeks,10);
  assert.equal(x.expectedCoachedSessionsPerWeek,2);assert.equal(y.expectedCoachedSessionsPerWeek,5);
  assert.deepEqual(x.weeks[0],{number:1,phase:'Foundation',coached:2,optional:1,routines:1,actualTrainingDays:3});
  assert.equal(y.weeks[0].actualTrainingDays,5);
  assert.equal(x.mode,'dry-run');assert.equal(y.activationAllowed,false);
  assert.notEqual(validateInstitutionalDraft(a()).branding.palette.accent,validateInstitutionalDraft(b()).branding.palette.accent);
});
test('zero, one and multiple toolkits; coach-only editions excluded from athlete count',()=>{
  assert.deepEqual(previewInstitutionalDraft(a()).toolkitCounts,{coach:0,athlete:0});
  const x=a();x.toolkits=[{editionId:id(199),coachOnly:false}];
  assert.deepEqual(previewInstitutionalDraft(x).toolkitCounts,{coach:1,athlete:1});
  assert.deepEqual(previewInstitutionalDraft(b()).toolkitCounts,{coach:3,athlete:2});
});
test('supports two, three, four and five training days without inferring kind from text',()=>{
  for(const count of [2,3,4,5]){
    const x=school(100,4,2,Array.from({length:count},()=> 'coached'),1,blue);
    assert.equal(previewInstitutionalDraft(x).weeks[0].actualTrainingDays,count);
    assert.equal(previewInstitutionalDraft(x).expectedCoachedSessionsPerWeek,2);
  }
  const x=a();x.weeks[0].days[0].kind='Monday speed';
  assert.throws(()=>validateInstitutionalDraft(x),/kind/);
});
test('strict fields, invalid versions, unsafe asset keys, low contrast and duplicate references rejected',()=>{
  for(const mutate of [
    x=>x.version=2,x=>x.branding.version=2,x=>x.accessCode='not-allowed',
    x=>x.branding.crestKey='https://other.invalid/a.png',x=>x.branding.crestKey='../crest.webp',
    x=>x.branding.crestKey='school/crest.svg',x=>x.branding.name='<img onerror=alert(1)>',
    x=>x.branding.palette.onAccent=x.branding.palette.accent,x=>x.branding.palette.line='red;display:none',
    x=>x.weeks[0].number=5,x=>x.weeks.push(structuredClone(x.weeks[0])),
    x=>x.weeks[0].days.push(structuredClone(x.weeks[0].days[0])),
    x=>x.toolkits.push({editionId:id(400),coachOnly:'false'}),
    x=>x.startDate='2027-02-30',x=>x.endDate='2026-01-01',x=>x.expectedCoachedSessionsPerWeek=0,
  ]){const x=a();mutate(x);assert.throws(()=>validateInstitutionalDraft(x),/Invalid institutional configuration/);}
  assert.equal(contrastRatio('#ffffff','#000000'),21);
  // Negative mutations must not poison later delivery tests.
  assert.deepEqual(validateInstitutionalDraft(a()).branding.palette,blue);
  assert.deepEqual(validateInstitutionalDraft(b()).branding.palette,plum);
});
test('draft validation is non-mutating and cannot authorize activation',()=>{
  const x=b(),before=structuredClone(x);
  const validated=validateInstitutionalDraft(x);validated.branding.palette.accent='#000000';
  assert.deepEqual(x,before);
  assert.equal(previewInstitutionalDraft(x).activationAllowed,false);
});
function identityFixtures(){
  const schools=[a(),b()].map(x=>({id:x.cohortId,organization_id:x.organizationId,programme_id:x.programmeId,status:'live'}));
  const athletes=schools.map((c,i)=>({id:id(500+i),athlete_type:'school',access_status:'active',cohort_id:c.id,organization_id:c.organization_id,programme_id:c.programme_id}));
  const staff=[{id:id(600),access_status:'active',access_profile:'coach'},{id:id(601),access_status:'active',access_profile:'sports_director'}];
  const repository={
    findSchoolAthlete:async key=>athletes.find(x=>x.id===key),
    findSchoolStaff:async key=>staff.find(x=>x.id===key),
    isStaffAssigned:async (key,cohort)=>staff.some((x,i)=>x.id===key&&schools[i].id===cohort)
  };
  return {schools,athletes,staff,repository};
}
test('existing real identity authorizer isolates two non-Saints schools and roles',async()=>{
  const {schools,athletes,staff,repository}=identityFixtures();
  for(let i=0;i<2;i++){
    const c=schools[i],other=schools[1-i],athleteCode={athlete_id:athletes[i].id,staff_id:null};
    assert.equal((await authorizeSchoolIdentity(repository,athleteCode,c,'athlete')).athlete.id,athletes[i].id);
    await assert.rejects(authorizeSchoolIdentity(repository,athleteCode,other,'athlete'));
    await assert.rejects(authorizeSchoolIdentity(repository,athleteCode,c,'staff'));
    await assert.rejects(authorizeSchoolIdentity(repository,athleteCode,c,'athlete',{athlete_id:athletes[1-i].id}));
    const staffCode={staff_id:staff[i].id,athlete_id:null};
    assert.equal((await authorizeSchoolIdentity(repository,staffCode,c,'staff')).staff.id,staff[i].id);
    await assert.rejects(authorizeSchoolIdentity(repository,staffCode,other,'staff'));
    await assert.rejects(authorizeSchoolIdentity(repository,staffCode,c,'athlete'));
    await assert.rejects(authorizeSchoolIdentity(repository,staffCode,c,'staff',{staff_id:staff[1-i].id}));
  }
  athletes[0].access_status='inactive';
  await assert.rejects(authorizeSchoolIdentity(repository,{athlete_id:athletes[0].id},schools[0],'athlete'));
  staff[0].access_profile='admin';
  await assert.rejects(authorizeSchoolIdentity(repository,{staff_id:staff[0].id},schools[0],'staff'));
});
test('existing real identity authorizer rejects organization and programme mismatches',async()=>{
  const {schools,athletes,repository}=identityFixtures(),c=schools[0],record=athletes[0];
  const code={athlete_id:record.id};
  record.organization_id=schools[1].organization_id;
  await assert.rejects(authorizeSchoolIdentity(repository,code,c,'athlete'));
  record.organization_id=c.organization_id;record.programme_id=schools[1].programme_id;
  await assert.rejects(authorizeSchoolIdentity(repository,code,c,'athlete'));
});


 // Exercise actual delivery services with synthetic server-owned repository records.
import {bootstrapHub,schoolHistoryWeek,saveSharedHubFeedback,exchangeAccessCode} from '../supabase/functions/_shared/hub-service.ts';
function deliveryFixture(index,role){
 const {schools,athletes,staff,repository}=identityFixtures();
 const manifest=[a(),b()][index],cohort={...schools[index],name:manifest.branding.name,current_week:2};
 manifest.weeks.push({...manifest.weeks[0],number:2,days:manifest.weeks[0].days.map((d,i)=>({...d,trainingDayId:id(800+index*20+i)}))});
 const person=staff[index];person.access_profile=role==='director'?'sports_director':'coach';
 const view=role==='athlete'?'athlete':'staff';
 const code={id:id(900+index),code_type:view==='athlete'?'cohort':'staff',status:'active',cohort_id:cohort.id,athlete_id:view==='athlete'?athletes[index].id:null,staff_id:view==='staff'?person.id:null};
 const session={id:id(910+index),role:view,cohort_id:cohort.id,access_code_id:code.id,athlete_id:code.athlete_id,staff_id:code.staff_id,expires_at:'2027-01-20T00:00:00Z'};
 const now=new Date('2027-01-12T00:00:00Z');
 const revision={enabled:true,organization_id:cohort.organization_id,programme_id:cohort.programme_id,manifest};
 const calls={current:[],history:[],toolkits:[],writes:[]};
 const bundle=week=>({cohort,programme:{id:cohort.programme_id,name:'Synthetic programme',duration_weeks:manifest.durationWeeks},
  week:{week_number:week,phase:'Foundation',status:'live',verification_status:'verified',published_at:'2027-01-01T00:00:00Z'},
  trainingDays:manifest.weeks.find(w=>w.number===week).days.map((d,i)=>({id:d.trainingDayId,day_key:'Day '+(i+1),title:'Synthetic '+i,sort_order:i})),
  blocks:manifest.weeks.find(w=>w.number===week).days.map(d=>({training_day_id:d.trainingDayId,title:'Movement',content:{items:['Synthetic prescribed instruction']},staff_note:'Staff-only synthetic note'})),exercises:[]});
 Object.assign(repository,{findSession:async()=>session,findAccessCode:async()=>code,findAccessCodeById:async()=>code,findCohort:async()=>cohort,
  institutionalRevision:async()=>revision,touchSession:async()=>{},touchCode:async()=>{},createSession:async row=>calls.writes.push(row),
  loadCurrentProgramme:async key=>{calls.current.push(key);return bundle(2);},
  loadProgrammeWeek:async(key,week)=>{calls.history.push([key,week]);return week===1?bundle(1):null;},
  listPublishedWeeks:async()=>[{week_number:1}],listSchoolRoster:async()=>athletes,schoolCompletionSummary:async()=>[],assignedCoaches:async()=>[],
  assignedToolkits:async(...args)=>{calls.toolkits.push(args);return args[4].map(id=>({id}));}});
 const args={token:'synthetic-institution-session',repository,now,cryptoPort:{sha256:async x=>'hash:'+x,randomToken:()=> 'synthetic-institution-session'}};
 return {args,repository,manifest,cohort,session,code,revision,calls,bundle};
}
test('actual institutional bootstrap and history preserve two brands, session kinds and role-scoped editions',async()=>{
 for(const index of [0,1])for(const role of ['athlete','coach','director']){
  const f=deliveryFixture(index,role),{manifest,cohort,calls,args}=f;
  const login=await exchangeAccessCode({...args,code:'synthetic-institution-code',view:role==='athlete'?'athlete':'staff'});
  assert.equal(login.role,role==='athlete'?'athlete':'staff');
  assert.equal(calls.writes.length,1);
  assert.equal(calls.writes[0].cohort_id,cohort.id);
  const result=await bootstrapHub(args);
  assert.equal(result.performanceHubPilot,true);
  assert.deepEqual(result.institutionalBrand,validateInstitutionalDraft(manifest).branding);
  assert.equal(result.contentStatus,'published');
  assert.deepEqual(result.programme.sessions.map(s=>s.sessionKind),manifest.weeks[1].days.map(d=>d.kind));
  assert.deepEqual(calls.current,[cohort.id]);
  const editions=role==='director'?[]:manifest.toolkits.filter(t=>role==='coach'||!t.coachOnly).map(t=>t.editionId);
  assert.deepEqual(result.toolkits.map(t=>t.id),editions);
  assert.deepEqual(calls.toolkits,role==='director'?[]:[[cohort.programme_id,'cohort_id',cohort.id,role==='coach',editions]]);
  if(role==='athlete'){assert.equal(result.roster,null);assert.doesNotMatch(JSON.stringify(result),/Staff-only synthetic note/);}
  else assert.ok(result.roster.every(a=>a.cohort_id===cohort.id));
  const history=await schoolHistoryWeek({...args,weekNumber:1});
  assert.deepEqual(history.programme.sessions.map(s=>s.sessionKind),manifest.weeks[0].days.map(d=>d.kind));
  assert.deepEqual(calls.history,[[cohort.id,1]]);
  await assert.rejects(schoolHistoryWeek({...args,weekNumber:3}));
  if(role==='director')await assert.rejects(saveSharedHubFeedback({...args,input:{}}),/read.only/i);
 }
});
test('institutional delivery fails closed on disabled, mismatched or shared identity before programme access',async()=>{
 for(const mutate of [
  f=>f.revision.enabled=false,
  f=>f.revision.organization_id=id(999),
  f=>f.revision.programme_id=id(999),
  f=>f.revision.manifest.cohortId=id(999),
  f=>{f.code.athlete_id=null;f.session.athlete_id=null;},
 ]){
  const f=deliveryFixture(0,'athlete');
  assert.doesNotThrow(()=>validateInstitutionalDraft(f.manifest));
  mutate(f);
  await assert.rejects(bootstrapHub(f.args),/Access code not recognized/);
  await assert.rejects(exchangeAccessCode({...f.args,code:'synthetic-institution-code',view:'athlete'}),/Access code not recognized/);
  assert.deepEqual(f.calls.current,[]);assert.deepEqual(f.calls.writes,[]);
 }
});
test('institutional delivery hides unpublished content and rejects missing classifications',async()=>{
 const f=deliveryFixture(0,'athlete');
 f.repository.loadCurrentProgramme=async()=>{const b=f.bundle(2);b.week.status='draft';return b;};
 const pending=await bootstrapHub(f.args);
 assert.equal(pending.contentStatus,'preparing');
 assert.doesNotMatch(JSON.stringify(pending),/Synthetic prescribed instruction/);
 assert.deepEqual(pending.toolkits,[]);assert.deepEqual(f.calls.toolkits,[]);
 f.repository.loadCurrentProgramme=async()=>{const b=f.bundle(2);b.trainingDays[0].id=id(999);return b;};
 await assert.rejects(bootstrapHub(f.args),/Programme week is being prepared/);
 assert.deepEqual(f.calls.toolkits,[]);
});
