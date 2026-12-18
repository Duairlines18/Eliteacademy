import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {validateInstitutionalDraft,previewInstitutionalDraft} from '../functions/_shared/institutional-config.mjs';
const {PGlite}=await import(pathToFileURL(process.env.PGLITE_MODULE||'/tmp/du-checkin-qa/node_modules/@electric-sql/pglite/dist/index.js'));
const migration=readFileSync(new URL('../migrations/20261218133727_institutional_hub_configuration.sql',import.meta.url),'utf8');
const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
test('two institutions share an isolated database, revision workflow and publication boundary',async()=>{
 const db=new PGlite();
 try {
  await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;
    create schema storage;
    create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
    create table storage.objects(bucket_id text,name text,metadata jsonb);
    create table organizations(id uuid primary key);
    create table programmes(id uuid primary key,duration_weeks integer);
    create table cohorts(id uuid primary key, organization_id uuid,programme_id uuid,tier text,current_week int,start_date date,end_date date,expected_sessions_per_week int);
    create table programme_tiers(id uuid primary key,programme_id uuid,name text);
    create table programme_weeks(id uuid primary key,programme_id uuid,tier_id uuid,week_number int,phase text,status text);
    create table training_days(id uuid primary key,programme_week_id uuid,title text);
    create table admin_profiles(user_id uuid primary key);
    create table hub_toolkit_editions(id uuid primary key,published_at timestamptz);
    create table hub_toolkit_assignments(cohort_id uuid,programme_id uuid,edition_id uuid,athlete_id uuid,coach_only boolean);
    grant usage on schema storage to service_role;
    grant select on all tables in schema public,storage to service_role;
    grant update on cohorts to service_role;`);
  const actor=id(1);
  await db.query('insert into admin_profiles values ($1)',[actor]);
  async function school(n,count,editions){
    const programme=id(n+2),cohort=id(n+1),org=id(n),week=id(n+3);
    const phase=n===100?'Speed foundation':'Horizontal jumps';
    const palette={accent:n===100?'#174078':'#702650',onAccent:'#ffffff',paper:'#ffffff',ink:'#162434',deep:'#10274b',onDeep:'#ffffff',soft:'#e1ebff',line:'#a1b2c7'};
    const start='2027-01-04',end=n===100?'2027-01-31':'2027-03-14',duration=n===100?4:10,expected=n===100?2:3;
    const crestKey=org+'/crest.png';
    await db.query('insert into organizations values($1)',[org]);
    await db.query('insert into programmes values($1,$2)',[programme,duration]);
    await db.query('insert into cohorts values($1,$2,$3,null,1,$4,$5,$6)',[cohort,org,programme,start,end,expected]);
    await db.query('insert into programme_weeks values($1,$2,null,1,$3,\'draft\')',[week,programme,phase]);
    await db.query("insert into storage.objects values('institutional-crests',$1,$2)",[crestKey,{mimetype:'image/png'}]);
    const days=[],toolkits=[];
    for(let i=0;i<=count;i++){
      const trainingDayId=id(n+10+i),kind=i===count?'routine':i===count-1?'optional':'coached';
      await db.query('insert into training_days values($1,$2,$3)',[trainingDayId,week,phase+' '+i]);
      days.push({trainingDayId,kind});
    }
    for(let i=0;i<editions;i++){
      const editionId=id(n+30+i),coachOnly=i===1;
      await db.query('insert into hub_toolkit_editions values($1,now())',[editionId]);
      await db.query('insert into hub_toolkit_assignments values($1,$2,$3,null,$4)',[cohort,programme,editionId,coachOnly]);
      toolkits.push({editionId,coachOnly});
    }
    return validateInstitutionalDraft({version:1,organizationId:org,cohortId:cohort,programmeId:programme,
      startDate:start,endDate:end,durationWeeks:duration,expectedCoachedSessionsPerWeek:expected,
      branding:{version:1,name:'Synthetic '+n,motto:'',secondaryMotto:'',crestKey,palette},weeks:[{number:1,phase,days}],toolkits});
  }
  const a=await school(100,3,0),b=await school(200,5,2);
  const before=(await db.query('select * from training_days order by id')).rows;
  await db.exec(migration);
  const op=async(action,manifest,rev,user=actor)=>(await db.query('select review_institutional_hub($1,$2,$3,$4) as revision',[user,action,manifest,rev])).rows[0].revision;
  for(const role of ['anon','authenticated']){
    await db.exec('set role '+role);
    await assert.rejects(op('activate',a,0),/permission denied/);
    await assert.rejects(db.query('select * from institutional_hub_revisions'),/permission denied/);
    await db.exec('reset role');
  }
  await db.exec('set role service_role');
  await assert.rejects(op('activate',a,0,id(99)),/Administrator authorization/);
  for(const school of [a,b]){
    assert.equal(await op('preview',school,null),0);
    assert.equal(await op('activate',school,0),1);
    assert.equal(await op('activate',school,0),1);
  }
  assert.equal(previewInstitutionalDraft(b).toolkitCounts.athlete,1);
  const moved=structuredClone(b);moved.weeks[0].days[0]=a.weeks[0].days[0];
  await assert.rejects(op('activate',moved,1),/Day classifications/);
  await assert.rejects(op('activate',{...b,toolkits:[{editionId:id(999),coachOnly:false}]},1),/Toolkit edition/);
  await assert.rejects(op('preview',{...a,branding:b.branding},1),/crest/);
  await assert.rejects(op('activate',{...a,organizationId:b.organizationId},1),/do not match/);
  // An unavailable crest cannot block the read-only rollback review of the exact snapshot.
  await db.exec('reset role');
  await db.query("delete from storage.objects where name=$1",[a.branding.crestKey]);
  await db.exec('set role service_role');
  await assert.rejects(op('preview',a,null),/crest/);
  await assert.rejects(op('preview_disable',a,null,id(99)),/Administrator authorization/);
  await assert.rejects(op('preview_disable',{...a,branding:{...a.branding,name:'Changed'}},null),/Enrollment has changed/);
  const countBeforeDisable=(await db.query('select count(*)::int as n from institutional_hub_revisions')).rows[0].n;
  assert.equal(await op('preview_disable',a,null),1);
  assert.equal((await db.query('select count(*)::int as n from institutional_hub_revisions')).rows[0].n,countBeforeDisable);
  await assert.rejects(op('disable',a,0),/latest revision/);
  assert.equal(await op('disable',a,1),2);
  assert.equal(await op('disable',a,1),2);
  await assert.rejects(op('activate',a,2),/crest/);
  await db.exec('reset role');
  await db.query("insert into storage.objects values('institutional-crests',$1,$2)",[a.branding.crestKey,{mimetype:'image/png'}]);
  await db.exec('set role service_role');
  await assert.rejects(op('activate',a,0),/latest revision/);
  assert.equal(await op('activate',a,2),3);
  assert.deepEqual((await db.query('select * from training_days order by id')).rows,before);
  assert.deepEqual((await db.query('select distinct status from programme_weeks')).rows,[{status:'draft'}]);
  assert.equal((await db.query('select count(*)::int as n from institutional_hub_revisions')).rows[0].n,4);
 } finally {await db.close();}
});

// Actual generated SQL executed only against disposable PostgreSQL.
test('independent toolkit drafts are idempotent and never overwrite published editions',async()=>{
 const {prepareEditions,draftSql}=await import('../../scripts/prepare-toolkit-editions.mjs');
 const db=new PGlite();
 try{
  await db.exec("create table public.hub_toolkit_editions(id uuid primary key default gen_random_uuid(),event_key text not null,version text not null,athlete_content jsonb not null,coach_content jsonb not null,published_at timestamptz,unique(event_key,version),check(athlete_content->>'id'=event_key),check(coach_content->>'id'=event_key));");
  const rows=prepareEditions({},'1.0.0',['PLYO']);
  await db.exec(draftSql(rows));await db.exec(draftSql(rows));
  assert.deepEqual((await db.query("select event_key,published_at,athlete_content->>'role' as athlete_role,coach_content->>'role' as coach_role from hub_toolkit_editions")).rows,[{event_key:'PLYO',published_at:null,athlete_role:'athlete',coach_role:'coach'}]);
  const changed=structuredClone(rows);changed[0].athlete_content.title='Different';
  await assert.rejects(db.exec(draftSql(changed)),/Edition conflict/);await db.exec('rollback');
  await db.exec("update hub_toolkit_editions set published_at=now()");
  await assert.rejects(db.exec(draftSql(rows)),/Edition conflict/);await db.exec('rollback');
  assert.equal((await db.query('select count(*)::int as n from hub_toolkit_editions where published_at is not null')).rows[0].n,1);
 }finally{await db.close();}
});

test('all four independent synthetic drafts round-trip exact content and reject partial batches',async()=>{
 const {prepareEditions,draftSql}=await import('../../scripts/prepare-toolkit-editions.mjs');
 const db=new PGlite();
 try{
  // Mirror the live catalogue's event/version and explicit JSON ID checks.
  await db.exec(`create table public.hub_toolkit_editions(
   id uuid primary key default gen_random_uuid(),event_key text not null,version text not null,
   athlete_content jsonb not null,coach_content jsonb not null,published_at timestamptz,
   unique(event_key,version),
   check(athlete_content ? 'id' and athlete_content->>'id'=event_key),
   check(coach_content ? 'id' and coach_content->>'id'=event_key));
   create table public.hub_toolkit_assignments(id uuid primary key,edition_id uuid references public.hub_toolkit_editions(id));
  `);
  const fixture=(id,role)=>({id,role,title:'Synthetic '+id,cue:"Coach's $edition_check$ and $edition_check_$ cue",
   navigation:['understand','apply','competition','plan','reflect'].map(k=>[k]),
   lesson:{cue:'Synthetic',parts:[['a','b']],quiz:['q','a']},
   weeks:Array.from({length:4},(_,i)=>({title:'Week '+(i+1),resources:[{pathwayId:'x'}]})),
   paths:[{id:'x'}],modules:[],race:[],flights:[],competition:['Synthetic'],benchmarks:[]});
  const input=Object.fromEntries(['coach','athlete'].map(role=>[role,['100','200','800'].map(id=>fixture(id,role))]));
  const rows=prepareEditions(input,'2.1.0');
  await db.query("insert into public.hub_toolkit_editions(event_key,version,athlete_content,coach_content,published_at) values ('400','1.0.0',$1,$2,now())",[{id:'400',role:'athlete'},{id:'400',role:'coach'}]);
  await db.exec("insert into public.hub_toolkit_assignments select gen_random_uuid(),id from public.hub_toolkit_editions where event_key='400'");
  const existing=(await db.query("select * from public.hub_toolkit_editions where event_key='400'")).rows;
  const assignments=(await db.query("select * from public.hub_toolkit_assignments")).rows;
  const read=async()=>(await db.query("select * from public.hub_toolkit_editions order by event_key,version")).rows;
  await db.exec(draftSql(rows));
  const first=await read();
  await db.exec(draftSql(rows));
  assert.deepEqual(await read(),first,'retry must preserve row IDs and content');
  for(const row of rows){
   const actual=first.find(x=>x.event_key===row.event_key&&x.version===row.version);
   assert.ok(actual);assert.equal(actual.published_at,null);
   assert.deepEqual(actual.athlete_content,row.athlete_content);
   assert.deepEqual(actual.coach_content,row.coach_content);
  }
  const changed=structuredClone(rows[1]);changed.coach_content.title='Conflicting review';
  const fresh=structuredClone(rows[0]);fresh.version='2.1.1';
  await assert.rejects(db.exec(draftSql([fresh,changed])),/Edition conflict/);
  await db.exec('rollback');assert.deepEqual(await read(),first,'conflict rolls back new draft in same batch');
  await db.exec("update public.hub_toolkit_editions set published_at=now() where event_key='200'");
  const published=await read();
  await assert.rejects(db.exec(draftSql([fresh,rows[1]])),/Edition conflict/);
  await db.exec('rollback');assert.deepEqual(await read(),published,'published edition cannot be reused as draft');
  assert.deepEqual((await db.query("select * from public.hub_toolkit_editions where event_key='400'")).rows,existing);
  assert.deepEqual((await db.query("select * from public.hub_toolkit_assignments")).rows,assignments);
 }finally{await db.close();}
});
