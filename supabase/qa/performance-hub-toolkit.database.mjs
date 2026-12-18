// Synthetic disposable PostgreSQL only; no production records or connections.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
const {PGlite}=await import(pathToFileURL(process.env.PGLITE_MODULE||'/tmp/du-checkin-qa/node_modules/@electric-sql/pglite/dist/index.js'));
const rollout=readFileSync(new URL('../rollout/performance-hub-toolkit-delivery.sql',import.meta.url),'utf8');
test('toolkit rollout starts empty, preserves programmes, and denies direct browser role access',async()=>{
 const db=new PGlite();
 try{
  await db.exec('create role anon;create role authenticated;create role service_role bypassrls;create table programmes(id uuid primary key);create table athletes(id uuid primary key);create table cohorts(id uuid primary key);');
  const p='00000000-0000-4000-8000-000000000001',a='00000000-0000-4000-8000-000000000002',b='00000000-0000-4000-8000-000000000003',c='00000000-0000-4000-8000-000000000004';
  const ed='00000000-0000-4000-8000-000000000005';
  await db.query('insert into programmes values($1)',[p]);await db.query('insert into athletes values($1),($2)',[a,b]);await db.query('insert into cohorts values($1)',[c]);
  const before=(await db.query('select * from programmes')).rows;
  await db.exec(rollout);
  await db.exec(readFileSync(new URL('../rollout/coach-only-toolkit-assignments.sql',import.meta.url),'utf8'));
  assert.deepEqual((await db.query('select * from programmes')).rows,before);
  for(const table of ['hub_toolkit_editions','hub_toolkit_assignments']){
   assert.equal((await db.query('select count(*)::int as n from '+table)).rows[0].n,0);
   assert.equal((await db.query('select relrowsecurity from pg_class where oid=$1::regclass',[table])).rows[0].relrowsecurity,true);
  }
  await db.query("insert into hub_toolkit_editions(id,event_key,version,athlete_content,coach_content,published_at) values($1,'400','synthetic',$2,$3,now())",[ed,JSON.stringify({id:'400',title:'Athlete education'}),JSON.stringify({id:'400',title:'Coach-only education'})]);
  await db.query('insert into hub_toolkit_assignments(edition_id,programme_id,athlete_id) values($1,$2,$3)',[ed,p,a]);
  await assert.rejects(db.query('insert into hub_toolkit_assignments(edition_id,programme_id,athlete_id,cohort_id) values($1,$2,$3,$4)',[ed,p,a,c]),/check constraint/i);
  await assert.rejects(db.query('insert into hub_toolkit_assignments(edition_id,programme_id,athlete_id) values($1,$2,$3)',[ed,p,a]),/unique constraint/i);
  await assert.rejects(db.query('insert into hub_toolkit_assignments(edition_id,programme_id,athlete_id,coach_only) values($1,$2,$3,true)',[ed,p,b]),/check constraint/i);
  await db.query('insert into hub_toolkit_assignments(edition_id,programme_id,cohort_id,coach_only) values($1,$2,$3,true)',[ed,p,c]);
  assert.equal((await db.query('select count(*)::int as n from hub_toolkit_assignments where programme_id=$1 and cohort_id=$2 and coach_only=false',[p,c])).rows[0].n,0);
  assert.equal((await db.query('select count(*)::int as n from hub_toolkit_assignments where programme_id=$1 and cohort_id=$2',[p,c])).rows[0].n,1);
  for(const role of ['anon','authenticated']){
   await db.exec('set role '+role);
   for(const table of ['hub_toolkit_editions','hub_toolkit_assignments']){
    await assert.rejects(db.query('select * from '+table),/permission denied/i);
    await assert.rejects(db.exec('delete from '+table),/permission denied/i);
   }
   await db.exec('reset role');
  }
  await db.exec('set role service_role');
  assert.equal((await db.query('select count(*)::int as n from hub_toolkit_assignments where programme_id=$1 and athlete_id=$2',[p,a])).rows[0].n,1);
  assert.equal((await db.query('select count(*)::int as n from hub_toolkit_assignments where programme_id=$1 and athlete_id=$2',[p,b])).rows[0].n,0);
  await assert.rejects(db.exec('delete from hub_toolkit_assignments'),/permission denied/i);
  await db.exec('reset role');
 }finally{await db.close();}
});
