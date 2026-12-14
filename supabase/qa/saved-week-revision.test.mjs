import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
const {PGlite}=await import(pathToFileURL(process.env.PGLITE_MODULE||'/tmp/du-checkin-qa/node_modules/@electric-sql/pglite/dist/index.js'));
const read=p=>fs.readFileSync(new URL(p,import.meta.url),'utf8');
const source='10000000-0000-4000-8000-000000000001', dest='10000000-0000-4000-8000-000000000002', athlete='10000000-0000-4000-8000-000000000003', coach='10000000-0000-4000-8000-000000000004', player='10000000-0000-4000-8000-000000000005', p1='10000000-0000-4000-8000-000000000006', p2='10000000-0000-4000-8000-000000000007';
async function fixture(){
 const db=new PGlite();
 await db.exec(`
 create role anon; create role authenticated; create role service_role;
 create schema auth; create schema delivery_private;
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 create table admin_profiles(user_id uuid primary key);
 create table programmes(id uuid primary key,status text,duration_weeks int default 12,name text);
 create table programme_tiers(id uuid primary key,programme_id uuid,name text);
 create table athletes(id uuid primary key,programme_id uuid,current_week int,current_phase text,updated_at timestamptz,cohort_id uuid,access_status text,parent_user_id uuid,athlete_user_id uuid,access_reason text,payment_status text,exercise_substitutions jsonb,athlete_type text,organization_id uuid,full_name text,display_name text);
 create table cohorts(id uuid primary key,programme_id uuid,current_week int,current_phase text,updated_at timestamptz,status text,tier text,name text);
 create table programme_weeks(id uuid primary key default gen_random_uuid(),programme_id uuid,tier_id uuid,week_number int,status text,verification_status text,published_at timestamptz,updated_at timestamptz,phase text,weekly_objective text,running_focus text,strength_focus text,event_focus text,athlete_education text,created_at timestamptz default now(),scheduled_for timestamptz);
 create table training_days(id uuid primary key default gen_random_uuid(),programme_week_id uuid,day_key text,title text,intensity text,objective text,duration text,sort_order int,playlist_id text,playlist_url text);
 create table session_blocks(id uuid primary key default gen_random_uuid(),training_day_id uuid,block_type text,title text,saved_block_id uuid,content jsonb,athlete_note text,staff_note text,admin_note text,sort_order int);
 create table exercises(id uuid primary key default gen_random_uuid(),code text,name text,active boolean,video_url text,video_id text);
 create table weekly_checkin_holds(athlete_id uuid,released_at timestamptz);
 create table athlete_overrides(programme_week_id uuid,training_day_id uuid,session_block_id uuid);
 create table cohort_overrides(programme_week_id uuid,training_day_id uuid,session_block_id uuid);
 create table workout_item_completions(athlete_id uuid,user_id uuid,week_number int);
 create table programme_versions(id uuid primary key default gen_random_uuid(),programme_week_id uuid,snapshot jsonb,change_note text,changed_by uuid);
 create table week_delivery_receipts(id uuid primary key default gen_random_uuid(),programme_week_id uuid,target_type text,target_id uuid,revision text,approved_by uuid,version_id uuid,verified_at timestamptz,published_at timestamptz default now());
 insert into admin_profiles values ('${coach}');
 insert into programmes(id,status) values ('${p1}','live'),('${p2}','live');
 insert into athletes(id,programme_id,current_week,access_status,athlete_user_id,access_reason,payment_status) values ('${athlete}','${p2}',12,'active','${player}','complimentary','not_required');
 insert into programme_weeks(id,programme_id,week_number,status,published_at,phase) values ('${source}','${p1}',13,'draft',null,'New'),('${dest}','${p2}',13,'live',now(),'Old');
 insert into training_days(programme_week_id,day_key,title,sort_order) select w.id,'day-'||n,w.phase,n from programme_weeks w cross join generate_series(1,7)n;
 insert into session_blocks(training_day_id,block_type,title,content,sort_order) select t.id,'main',t.title,jsonb_build_object('instruction',t.title),1 from training_days t;
 `);
 await db.exec(read('./fixtures/saved-week-revision-baseline.sql'));
 await db.exec(read('../rollout/saved-week-revision.sql'));
 await db.query("select set_config('request.jwt.claim.sub',$1,false)",[coach]);
 return db;
}
const review=async db=>(await db.query('select public.admin_review_saved_week_revision($1,$2,$3) as result',[source,athlete,dest])).rows[0].result;
const commit=async(db,token)=>(await db.query('select public.admin_commit_saved_week_revision($1,$2,$3,$4) as result',[source,athlete,dest,token])).rows[0].result;
const blocks=async db=>(await db.query('select b.id,b.content from session_blocks b join training_days d on d.id=b.training_day_id where d.programme_week_id=$1 order by d.sort_order',[dest])).rows;
test('authorized future-week revision preserves block IDs, snapshots old content, advances assignment and issues receipt',async()=>{
 const db=await fixture();try{
 const before=await blocks(db);const r=await review(db);assert.deepEqual(r.issues,[]);assert.equal(r.source_days,7);
 const result=await commit(db,r.approval_revision);assert.ok(result.receipt_id);assert.ok(result.previous_version_id);
 const after=await blocks(db);assert.deepEqual(after.map(b=>b.id),before.map(b=>b.id));assert.ok(after.every(b=>b.content.instruction==='New'));
 assert.equal((await db.query('select current_week from athletes')).rows[0].current_week,13);
 const history=(await db.query("select snapshot from programme_versions where change_note like 'Previous version%'")).rows[0].snapshot;
 assert.equal(history.data.days[0].blocks[0].content.instruction,'Old');
 assert.equal((await db.query('select count(*)::int as n from week_delivery_receipts')).rows[0].n,1);
 const retry=await commit(db,r.approval_revision);assert.equal(retry.receipt_id,result.receipt_id);assert.equal(retry.previous_version_id,result.previous_version_id);assert.equal(retry.replayed,true);assert.equal(retry.requires_delivery_verification,true);
 assert.equal((await db.query('select count(*)::int as n from week_delivery_receipts')).rows[0].n,1);
 assert.equal((await db.query('select count(*)::int as n from programme_versions')).rows[0].n,2);
 }finally{await db.close();}
});
test('unauthorized caller is rejected, no writes',async()=>{const db=await fixture();try{
 await db.query("select set_config('request.jwt.claim.sub',$1,false)",[player]);await assert.rejects(review(db),/Coach sign-in required/);await assert.rejects(commit(db,'x'),/Coach sign-in required/);assert.ok((await blocks(db)).every(b=>b.content.instruction==='Old'));
 }finally{await db.close();}});
test('stale approval, hold, completion, shared programme, override and invalid exercise each block writes',async()=>{
 for(const [sql,params,pattern] of [
 ["update session_blocks set content=jsonb_build_object('instruction','Edited') where training_day_id in(select id from training_days where programme_week_id=$1)",[source],/changed; review again/],
 ['insert into weekly_checkin_holds values($1,null)',[athlete],/readiness hold/],
 ['insert into workout_item_completions values($1,null,13)',[athlete],/completion records/],
 ["insert into cohorts(id,programme_id,status) values(gen_random_uuid(),$1,'live')",[p2],/Shared programme/],
 ['insert into athlete_overrides(programme_week_id) values($1)',[dest],/overrides/],
 ["update session_blocks set content=jsonb_build_object('prescriptions',jsonb_build_array(jsonb_build_object('exerciseCode','MISSING','dosage','2 x 8'))) where training_day_id in(select id from training_days where programme_week_id=$1)",[source],/active library demo/]
 ]){const db=await fixture();try{const r=await review(db);await db.query(sql,params);await assert.rejects(commit(db,r.approval_revision),pattern);assert.ok((await blocks(db)).every(b=>b.content.instruction==='Old'));assert.equal((await db.query('select count(*)::int as n from programme_versions')).rows[0].n,0);}finally{await db.close();}}
});

test('unexpected content rewrite aborts all changes before publication',async()=>{
 const db=await fixture();try{
 const r=await review(db);const before=await blocks(db);
 await db.exec("create function tamper() returns trigger language plpgsql as $$begin new.content:=jsonb_build_object('instruction','Unexpected rewrite');return new;end$$;create trigger tamper before update of content on session_blocks for each row execute function tamper()");
 await assert.rejects(commit(db,r.approval_revision),/does not match destination readback/);
 assert.deepEqual(await blocks(db),before);assert.equal((await db.query('select count(*)::int as n from programme_versions')).rows[0].n,0);
 }finally{await db.close();}
});
test('actual role grants deny anon and non-coach access to replay ledger and commit RPC',async()=>{
 const db=await fixture();try{
 await db.exec('set role anon');await assert.rejects(review(db),/permission denied/);await assert.rejects(commit(db,'x'),/permission denied/);
 await db.exec('reset role');await db.query("select set_config('request.jwt.claim.sub',$1,false)",[player]);await db.exec('set role authenticated');
 await assert.rejects(review(db),/Coach sign-in required/);await assert.rejects(commit(db,'x'),/Coach sign-in required/);await assert.rejects(db.query('select * from delivery_private.saved_week_revision_operations'),/permission denied/);
 await db.exec('reset role');
 }finally{await db.close();}
});

const qa='10000000-0000-4000-8000-000000000008', qaUser='10000000-0000-4000-8000-000000000009', label='Synthetic athlete · Week 13 · Example dates';
async function qaFixture(){
 const db=await fixture();
 await db.exec(read('./fixtures/qa-copy-week-baseline.sql'));
 await db.exec(read('../rollout/qa-saved-week-mirror.sql'));
 await db.exec(read('../rollout/combined-week-publication.sql'));
 await db.query("update athletes set full_name='Synthetic athlete' where id=$1",[athlete]);
 await db.query("insert into athletes(id,programme_id,current_week,access_status,athlete_user_id,access_reason,payment_status,athlete_type) values($1,$2,10,'active',$3,'complimentary','not_required','private')",[qa,p1,qaUser]);
 await db.query('insert into delivery_private.qa_preview_targets values($1,$2,true)',[qa,p1]);
 return db;
}
const qaReview=async(db,target=qa)=>(await db.query('select public.admin_review_qa_mirror($1,$2,$3) as result',[source,target,label])).rows[0].result;
const qaCommit=async(db,token,previewLabel=label)=>(await db.query('select public.admin_commit_qa_mirror($1,$2,$3,$4) as result',[source,qa,previewLabel,token])).rows[0].result;
test('QA mirror copies seven days into next isolated slot, preserves source and real athlete, and replays receipt',async()=>{
 const db=await qaFixture();try{
  const before=await blocks(db);const r=await qaReview(db);assert.deepEqual(r.issues,[]);assert.equal(r.preview_week_number,11);assert.equal(r.source_week_number,13);
  const result=await qaCommit(db,r.approval_revision);assert.ok(result.receipt_id);assert.equal(result.week_number,11);
  assert.equal((await db.query('select current_week from athletes where id=$1',[qa])).rows[0].current_week,11);
  assert.equal((await db.query('select current_week from athletes where id=$1',[athlete])).rows[0].current_week,12);
  assert.equal((await db.query('select status from programme_weeks where id=$1',[source])).rows[0].status,'draft');
  const mirror=(await db.query('select id,phase,status from programme_weeks where programme_id=$1 and week_number=11',[p1])).rows[0];
  assert.equal(mirror.phase,label);assert.equal(mirror.status,'live');
  assert.equal((await db.query('select delivery_private.saved_revision_payload($1)=delivery_private.saved_revision_payload($2) as identical',[source,mirror.id])).rows[0].identical,true);
  assert.deepEqual(await blocks(db),before);
  const retry=await qaCommit(db,r.approval_revision);assert.equal(retry.receipt_id,result.receipt_id);assert.equal(retry.replayed,true);
  await assert.rejects(qaCommit(db,r.approval_revision,'different label'),/Replay label differs/);
  assert.equal((await db.query('select count(*)::int n from week_delivery_receipts')).rows[0].n,1);
 }finally{await db.close();}
});
test('QA mirror fails closed for non-QA recipients, active holds, occupied slots and stale approvals',async()=>{
 const db=await qaFixture();try{
  await assert.rejects(qaReview(db,athlete),/configured isolated QA athlete/);
  const r=await qaReview(db);
  await db.query('insert into weekly_checkin_holds values($1,null)',[qa]);await assert.rejects(qaCommit(db,r.approval_revision),/readiness hold/);
  await db.exec('delete from weekly_checkin_holds');
  await db.query("insert into programme_weeks(programme_id,week_number,status,published_at) values($1,11,'live',now())",[p1]);await assert.rejects(qaCommit(db,r.approval_revision),/contains existing work/);
  await db.query('delete from programme_weeks where programme_id=$1 and week_number=11',[p1]);
  await db.query("update programme_weeks set phase='Edited' where id=$1",[source]);await assert.rejects(qaCommit(db,r.approval_revision),/QA review changed/);
  assert.equal((await db.query('select current_week from athletes where id=$1',[qa])).rows[0].current_week,10);
  assert.equal((await db.query('select count(*)::int n from week_delivery_receipts')).rows[0].n,0);
  await db.query("select set_config('request.jwt.claim.sub',$1,false)",[player]);await assert.rejects(qaReview(db),/Coach sign-in required/);
 }finally{await db.close();}
});

const combinedReview=async db=>(await db.query('select public.admin_review_combined_publication($1,$2,$3,$4,$5) as result',[source,athlete,dest,qa,label])).rows[0].result;
const combinedCommit=async(db,r)=>(await db.query('select public.admin_commit_combined_publication($1,$2,$3,$4,$5,$6,$7) as result',[source,athlete,dest,qa,label,r.live.approval_revision,r.qa.approval_revision])).rows[0].result;
test('combined review includes the exact saved plan and both target slots; one commit and retry return two unchanged receipts',async()=>{
 const db=await qaFixture();try{
  const r=await combinedReview(db);assert.deepEqual(r.issues,[]);assert.equal(r.athlete_name,'Synthetic athlete');assert.equal(r.phase,'New');assert.equal(r.plan.length,7);assert.equal(r.plan[0].blocks[0].content.instruction,'New');assert.equal(r.live.week_number,13);assert.equal(r.qa.preview_week_number,11);
  const first=await combinedCommit(db,r);assert.ok(first.live.receipt_id);assert.ok(first.qa.receipt_id);assert.notEqual(first.live.receipt_id,first.qa.receipt_id);
  const retry=await combinedCommit(db,r);assert.equal(retry.live.receipt_id,first.live.receipt_id);assert.equal(retry.qa.receipt_id,first.qa.receipt_id);
  assert.equal((await db.query('select count(*)::int n from week_delivery_receipts')).rows[0].n,2);
 }finally{await db.close();}
});
test('combined publication rolls back the live revision if the QA commit fails after live mutation',async()=>{
 const db=await qaFixture();try{
  const r=await combinedReview(db);const before=await blocks(db);
  await db.query("insert into programme_weeks(programme_id,week_number,status,published_at) values($1,11,'live',now())",[p1]);
  await assert.rejects(combinedCommit(db,r),/contains existing work/);
  assert.deepEqual(await blocks(db),before);
  assert.equal((await db.query('select current_week from athletes where id=$1',[athlete])).rows[0].current_week,12);
  assert.equal((await db.query('select count(*)::int n from week_delivery_receipts')).rows[0].n,0);
  assert.equal((await db.query('select count(*)::int n from programme_versions')).rows[0].n,0);
  assert.equal((await db.query('select count(*)::int n from delivery_private.saved_week_revision_operations')).rows[0].n,0);
 }finally{await db.close();}
});

test('actual production video sync trigger keeps canonical exercise mappings identical across live and QA',async()=>{
 const db=await qaFixture();try{
  await db.exec(read('./fixtures/session-block-video-sync-baseline.sql'));
  await db.exec("insert into exercises(code,name,active,video_url,video_id) values('EX1','Synthetic Movement One',true,'https://www.youtube.com/watch?v=abcdefghijk','abcdefghijk'),('EX2','Synthetic Movement Two',true,'https://www.youtube.com/watch?v=lmnopqrstuv','lmnopqrstuv')");
  await db.query("update session_blocks set content=jsonb_build_object('prescriptions',jsonb_build_array(jsonb_build_object('exerciseCode','EX1','dosage','2 x 8'),jsonb_build_object('exerciseCode','EX2','dosage','3 x 5'))) where training_day_id in(select id from training_days where programme_week_id=$1)",[source]);
  const r=await combinedReview(db);assert.deepEqual(r.issues,[]);
  const result=await combinedCommit(db,r);assert.ok(result.live.receipt_id);assert.ok(result.qa.receipt_id);
  const qaWeek=(await db.query('select id from programme_weeks where programme_id=$1 and week_number=11',[p1])).rows[0].id;
  for(const week of [source,dest,qaWeek]){
   const rows=(await db.query("select b.content from session_blocks b join training_days t on t.id=b.training_day_id where t.programme_week_id=$1",[week])).rows;
   assert.equal(rows.length,7);
   for(const row of rows)assert.deepEqual(row.content.video_links,[{item_index:0,exercise:'Synthetic Movement One',video_url:'https://www.youtube.com/watch?v=abcdefghijk'},{item_index:1,exercise:'Synthetic Movement Two',video_url:'https://www.youtube.com/watch?v=lmnopqrstuv'}]);
  }
 }finally{await db.close();}
});
test('saved draft rejects missing, wrong-index, duplicate, inactive and stale canonical exercise demo links',async()=>{
 const db=await qaFixture();try{
  await db.exec("insert into exercises(code,name,active,video_url,video_id) values('EX1','Synthetic Movement One',true,'https://www.youtube.com/watch?v=abcdefghijk','abcdefghijk')");
  const good={prescriptions:[{exerciseCode:'EX1',dosage:'2 x 8'}],video_links:[{item_index:0,exercise:'Synthetic Movement One',video_url:'https://www.youtube.com/watch?v=abcdefghijk'}]};
  for(const payload of [{...good,video_links:[]},{...good,video_links:[{...good.video_links[0],item_index:1}]},{...good,video_links:[...good.video_links,...good.video_links]},{...good,video_links:[{...good.video_links[0],video_url:'https://www.youtube.com/watch?v=lmnopqrstuv'}]}]){
   await db.query('update session_blocks set content=$1 where training_day_id in(select id from training_days where programme_week_id=$2)',[JSON.stringify(payload),source]);
   const r=await combinedReview(db);assert.ok(r.issues.some(x=>/video mapping|duplicate or conflicting/.test(x)));
   await assert.rejects(combinedCommit(db,r),/Revision blocked/);
  }
  await db.query('update session_blocks set content=$1 where training_day_id in(select id from training_days where programme_week_id=$2)',[JSON.stringify(good),source]);
  assert.deepEqual((await combinedReview(db)).issues,[]);
  await db.exec("update exercises set active=false where code='EX1'");
  assert.ok((await combinedReview(db)).issues.some(x=>/video mapping/.test(x)));
 }finally{await db.close();}
});

async function managementFixture(){
 const db=await qaFixture();
 await db.exec(read('../rollout/authorized-management-publication.sql'));
 await db.exec('update delivery_private.management_publication_config set enabled=true');
 await db.query("select set_config('request.jwt.claim.sub','',false)");
 return db;
}
const mgReview=async db=>(await db.query('select delivery_private.management_review_combined_publication($1,$2,$3,$4,$5) as result',[source,athlete,dest,qa,label])).rows[0].result;
const mgCommit=async(db,r)=>(await db.query('select delivery_private.management_commit_combined_publication($1,$2,$3,$4,$5,$6,$7) as result',[source,athlete,dest,qa,label,r.live.approval_revision,r.qa.approval_revision])).rows[0].result;
test('management connection publishes both destinations without JWT impersonation, records distinct origin and replays safely',async()=>{
 const db=await managementFixture();try{
  assert.equal((await db.query('select auth.uid() as actor')).rows[0].actor,null);
  const r=await mgReview(db);assert.deepEqual(r.issues,[]);const before=await blocks(db);
  const result=await mgCommit(db,r);assert.ok(result.live.receipt_id);assert.ok(result.qa.receipt_id);
  assert.deepEqual((await blocks(db)).map(x=>x.id),before.map(x=>x.id));
  const receipts=(await db.query('select approved_by,approved_via,approved_db_role,verified_at from week_delivery_receipts')).rows;
  assert.equal(receipts.length,2);assert.ok(receipts.every(x=>x.approved_by===null&&x.approved_via==='management_connection'&&x.approved_db_role==='postgres'&&x.verified_at===null));
  assert.equal((await db.query('select count(*)::int n from programme_versions where changed_by is not null')).rows[0].n,0);
  assert.equal((await db.query('select approved_via from delivery_private.saved_week_revision_operations')).rows[0].approved_via,'management_connection');
  assert.equal((await db.query('select approved_via from delivery_private.qa_mirror_operations')).rows[0].approved_via,'management_connection');
  const retry=await mgCommit(db,r);assert.equal(retry.live.receipt_id,result.live.receipt_id);assert.equal(retry.qa.receipt_id,result.qa.receipt_id);
 }finally{await db.close();}
});
test('management review and commit are inaccessible to portal roles including service role; coach API still requires coach',async()=>{
 const db=await managementFixture();try{
  const r=await mgReview(db);
  for(const role of ['anon','authenticated','service_role']){
   await db.exec('set role '+role);
   await assert.rejects(mgReview(db),/permission denied|management connection required/);
   await assert.rejects(mgCommit(db,r),/permission denied|management connection required/);
   await db.exec('reset role');
  }
  await assert.rejects(combinedReview(db),/Coach sign-in required/);
  await db.query("select set_config('request.jwt.claim.sub',$1,false)",[player]);
  await assert.rejects(mgReview(db),/management connection required/);
  await assert.rejects(combinedReview(db),/Coach sign-in required/);
  await db.query("select set_config('request.jwt.claim.sub',$1,false)",[coach]);
  await assert.rejects(mgReview(db),/management connection required/);
  const cr=await combinedReview(db);assert.deepEqual(cr.issues,[]);await combinedCommit(db,cr);
  assert.ok((await db.query('select approved_by,approved_via,approved_db_role from week_delivery_receipts')).rows.every(x=>x.approved_by===coach&&x.approved_via==='coach_account'&&x.approved_db_role===null));
 }finally{await db.close();}
});
test('management publication rolls back if QA target becomes occupied and refuses stale exercise library',async()=>{
 const db=await managementFixture();try{
  const r=await mgReview(db);const before=await blocks(db);
  await db.query("insert into programme_weeks(programme_id,week_number,status,published_at) values($1,11,'live',now())",[p1]);
  await assert.rejects(mgCommit(db,r),/QA review changed/);assert.deepEqual(await blocks(db),before);
  assert.equal((await db.query('select count(*)::int n from week_delivery_receipts')).rows[0].n,0);
  await db.query('delete from programme_weeks where programme_id=$1 and week_number=11',[p1]);
  await db.exec("insert into exercises(code,name,active) values('EX1','Synthetic exercise',true)");
  await assert.rejects(mgCommit(db,r),/changed; review again/);
 }finally{await db.close();}
});

test('management database readback verifies original snapshot and recipient assignment but never stamps portal service verified',async()=>{
 const db=await managementFixture();try{
  const result=await mgCommit(db,await mgReview(db));
  for(const receipt of [result.live.receipt_id,result.qa.receipt_id]){
   const r=(await db.query('select delivery_private.management_verify_publication($1) result',[receipt])).rows[0].result;
   assert.equal(r.days,7);assert.equal(r.blocks,7);assert.ok(r.database_verified_at);assert.equal(r.recipient_service_verified_at,null);assert.equal(r.requires_delivery_verification,true);
  }
  await db.query("update session_blocks set content=jsonb_build_object('instruction','Changed after publication') where training_day_id in(select id from training_days where programme_week_id=$1)",[dest]);
  await assert.rejects(db.query('select delivery_private.management_verify_publication($1)',[result.live.receipt_id]),/has changed/);
  await db.exec('set role authenticated');await assert.rejects(db.query('select delivery_private.management_verify_publication($1)',[result.qa.receipt_id]),/permission denied/);await db.exec('reset role');
 }finally{await db.close();}
});

test('management route publishes a fresh assigned school draft and isolated QA copy atomically',async()=>{
 const db=await managementFixture();try{
  const school='10000000-0000-4000-8000-000000000015',schoolProgramme='10000000-0000-4000-8000-000000000016',schoolWeek='10000000-0000-4000-8000-000000000017';
  await db.query("insert into programmes(id,status,duration_weeks,name) values($1,'live',12,'Synthetic School')",[schoolProgramme]);
  await db.query("insert into cohorts(id,programme_id,current_week,status,name) values($1,$2,3,'live','Synthetic cohort')",[school,schoolProgramme]);
  await db.query("insert into programme_weeks(id,programme_id,week_number,status,phase) values($1,$2,4,'draft','Synthetic week')",[schoolWeek,schoolProgramme]);
  await db.query("insert into training_days(programme_week_id,day_key,title,sort_order) values($1,'Monday','Run',1),($1,'Wednesday','Strength',2)",[schoolWeek]);
  await db.query("insert into session_blocks(training_day_id,title,block_type,content,sort_order) select id,title,'workout',jsonb_build_object('instruction',title),1 from training_days where programme_week_id=$1",[schoolWeek]);
  const args=['cohort',school,4,schoolWeek,qa,'Synthetic school preview'];
  const r=(await db.query('select delivery_private.management_review_assigned_week_and_qa($1,$2,$3,$4,$5,$6) result',args)).rows[0].result;
  assert.deepEqual(r.issues,[]);assert.equal(r.qa.days,2);
  const result=(await db.query('select delivery_private.management_commit_assigned_week_and_qa($1,$2,$3,$4,$5,$6,$7,$8) result',[...args,r.live.revision,r.qa.approval_revision])).rows[0].result;
  assert.ok(result.live.receipt_id);assert.ok(result.qa.receipt_id);
  assert.equal((await db.query('select current_week from cohorts where id=$1',[school])).rows[0].current_week,4);
  assert.equal((await db.query('select current_week from athletes where id=$1',[athlete])).rows[0].current_week,12);
 }finally{await db.close();}
});
const weekdays=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
async function workspaceFixture(){
 const db=await managementFixture();
 await db.exec(read('./fixtures/programming-management-baseline.sql'));
 await db.exec(read('./fixtures/session-block-video-sync-baseline.sql'));
 await db.exec(read('../rollout/programming-workspace.sql'));
 await db.query("select set_config('request.jwt.claim.sub',$1,false)",[coach]);
 await db.exec("update programmes set name='Synthetic programme';update athletes set full_name='Synthetic athlete',display_name='Synthetic athlete';");
 for(let i=0;i<7;i++)await db.query('update training_days set day_key=$1 where sort_order=$2',[weekdays[i],i+1]);
 await db.exec("insert into exercises(code,name,active,video_url,video_id) values('EX1','Synthetic Movement One',true,'https://www.youtube.com/watch?v=abcdefghijk','abcdefghijk')");
 return db;
}
const pasted={phase:'Pasted weekly programme',dates:'Example dates',objective:'Controlled rhythm',days:weekdays.map(day=>({day,title:day+' session',blocks:[{title:'Movement',block_type:'workout',content:{prescriptions:[{exerciseCode:'EX1',dosage:'2 × 8'}],video_links:[{item_index:0,exercise:'Synthetic Movement One',video_url:'https://www.youtube.com/watch?v=abcdefghijk'}]}}]}))};
const workspaceReview=async db=>(await db.query("select public.admin_review_programming_draft('athlete',$1,$2) result",[qa,source])).rows[0].result;
const workspaceSave=async(db,rev,programme=pasted,replace=true)=>(await db.query("select public.admin_save_programming_draft('athlete',$1,$2,$3,$4,$5) result",[qa,source,rev,JSON.stringify(programme),replace])).rows[0].result;
test('programming workspace validates exact pasted draft, preserves its previous version and canonical demos',async()=>{
 const db=await workspaceFixture();try{
  const catalog=(await db.query('select public.admin_programming_catalog() result')).rows[0].result;
  assert.ok(catalog.targets.some(t=>t.week_id===source&&t.is_qa));assert.equal(catalog.exercises[0].code,'EX1');
  const before=await workspaceReview(db);assert.equal(before.days,7);
  await assert.rejects(workspaceSave(db,before.revision,pasted,false),/explicitly confirm/);
  const after=await workspaceSave(db,before.revision);assert.equal(after.phase,pasted.phase);
  assert.equal(after.snapshot.days.length,7);
  assert.ok(after.snapshot.days.every(d=>d.blocks[0].content.video_links[0].video_url==='https://www.youtube.com/watch?v=abcdefghijk'));
  assert.equal((await db.query("select count(*)::int n from programme_versions where snapshot->>'type'='before_programming_import'")).rows[0].n,1);
  assert.equal((await db.query('select count(*)::int n from week_delivery_receipts')).rows[0].n,0);
  await assert.rejects(workspaceSave(db,before.revision),/changed; preview again/);
 }finally{await db.close();}
});
test('programming workspace rejects missing days, incorrect demo, unauthorized and published draft replacement',async()=>{
 const db=await workspaceFixture();try{
  const before=await workspaceReview(db),bad=structuredClone(pasted);
  bad.days[0].blocks[0].content.video_links[0].video_url='https://www.youtube.com/watch?v=lmnopqrstuv';
  await assert.rejects(workspaceSave(db,before.revision,bad),/video|demo/i);
  await assert.rejects(workspaceSave(db,before.revision,{...pasted,days:pasted.days.slice(0,6)}),/omits an existing training day/);
  await assert.rejects(db.query("select public.admin_review_programming_draft('athlete',$1,$2)",[athlete,dest]),/unpublished draft/);
  await db.query("select set_config('request.jwt.claim.sub',$1,false)",[player]);
  await assert.rejects(workspaceReview(db),/Coach sign-in required/);
  await assert.rejects(workspaceSave(db,before.revision),/Coach sign-in required/);
  assert.equal((await db.query('select count(*)::int n from programme_versions')).rows[0].n,0);
 }finally{await db.close();}
});
async function verificationFixture(){
 const db=await managementFixture();
 await db.exec(read('./fixtures/programming-management-baseline.sql'));
 await db.exec(`
 create schema net;
 create table net.requests(id bigint generated always as identity,body jsonb);
 create function net.http_post(url text,body jsonb default '{}'::jsonb,params jsonb default '{}'::jsonb,headers jsonb default '{}'::jsonb,timeout_milliseconds int default 2000) returns bigint language sql as $net$insert into net.requests(body) values($2) returning id$net$;
 `);
 await db.exec(read('../rollout/management-delivery-verification.sql'));
 await db.exec("insert into delivery_private.management_verification_config(endpoint,enabled) values('https://example.supabase.co/functions/v1/management-verify-week-delivery',true)");
 return db;
}
test('management delivery job requires a single-use ticket and stamps verified only after service completion',async()=>{
 const db=await verificationFixture();try{
  const result=await mgCommit(db,await mgReview(db)),receipt=result.live.receipt_id;
  const queued=(await db.query('select delivery_private.management_request_delivery_verification($1) result',[receipt])).rows[0].result;
  assert.equal(queued.state,'queued');assert.equal(queued.ticket,undefined);
  const retry=(await db.query('select delivery_private.management_request_delivery_verification($1) result',[receipt])).rows[0].result;assert.equal(retry.job_id,queued.job_id);
  const token=(await db.query('select body from net.requests')).rows[0].body.ticket;
  await db.exec('set role authenticated');
  await assert.rejects(db.query('select public.claim_management_delivery_verification($1,$2)',[queued.job_id,token]),/permission denied/);
  await db.exec('reset role');await db.exec('set role service_role');
  const invalid=(await db.query('select public.claim_management_delivery_verification($1,$2) result',[queued.job_id,'0'.repeat(64)])).rows[0].result;assert.equal(invalid,null);
  const claim=(await db.query('select public.claim_management_delivery_verification($1,$2) result',[queued.job_id,token])).rows[0].result;assert.equal(claim.receipt_id,receipt);
  const replay=(await db.query('select public.claim_management_delivery_verification($1,$2) result',[queued.job_id,token])).rows[0].result;assert.equal(replay,null);
  await assert.rejects(db.query('select public.complete_management_delivery_verification($1,true,$2)',[queued.job_id,JSON.stringify({days:6,blocks:7,exercise_video_mappings:0})]),/counts differ/);
  const verified=(await db.query('select public.complete_management_delivery_verification($1,true,$2) result',[queued.job_id,JSON.stringify({days:7,blocks:7,exercise_video_mappings:0,instruction_video_mappings:0})])).rows[0].result;assert.ok(verified.verified_at);
  await db.exec('reset role');
  const status=(await db.query('select delivery_private.management_delivery_verification_status($1) result',[queued.job_id])).rows[0].result;assert.equal(status.state,'verified');assert.ok(status.recipient_service_verified_at);
 }finally{await db.close();}
});

test('missing assigned next-week draft is created once without touching a published week',async()=>{
 const db=await workspaceFixture();try{
  const school='10000000-0000-4000-8000-000000000021',schoolProgramme='10000000-0000-4000-8000-000000000022';
  await db.query("insert into programmes(id,status,duration_weeks,name) values($1,'live',12,'Synthetic programme')",[schoolProgramme]);
  await db.query("insert into cohorts(id,programme_id,current_week,status,name) values($1,$2,3,'live','Synthetic school')",[school,schoolProgramme]);
  const before=(await db.query('select public.admin_programming_catalog() result')).rows[0].result;
  assert.ok(before.targets.some(t=>t.target_id===school&&t.week_number===4&&t.status==='missing'));
  const first=(await db.query("select public.admin_create_programming_draft('cohort',$1,4) result",[school])).rows[0].result;
  assert.equal(first.status,'draft');assert.equal(first.days,0);assert.ok(first.week_id);
  const second=(await db.query("select public.admin_create_programming_draft('cohort',$1,4) result",[school])).rows[0].result;assert.equal(second.week_id,first.week_id);
  assert.equal((await db.query('select current_week from cohorts where id=$1',[school])).rows[0].current_week,3);
 }finally{await db.close();}
});

test('isolated QA preview skips reserved source and safely extends only its programme, leaving real next-week rule intact',async()=>{
 const db=await managementFixture();try{
  await db.query('update athletes set current_week=12 where id=$1',[qa]);
  const r=await mgReview(db);assert.deepEqual(r.issues,[]);assert.equal(r.qa.preview_week_number,14);
  const result=await mgCommit(db,r);assert.ok(result.qa.receipt_id);
  assert.equal((await db.query('select current_week from athletes where id=$1',[qa])).rows[0].current_week,14);
  assert.equal((await db.query('select duration_weeks from programmes where id=$1',[p1])).rows[0].duration_weeks,14);
  assert.equal((await db.query('select duration_weeks from programmes where id=$1',[p2])).rows[0].duration_weeks,12);
  assert.equal((await db.query('select status from programme_weeks where id=$1',[source])).rows[0].status,'draft');
  const readback=(await db.query('select delivery_private.management_verify_publication($1) result',[result.qa.receipt_id])).rows[0].result;assert.equal(readback.week_number,14);
  const next=(await db.query('select delivery_private.management_review_qa_mirror($1,$2,$3) result',[source,qa,label])).rows[0].result;
  assert.ok(next.issues.some(x=>/Verify the current QA preview/.test(x)));
  const normal=(await db.query("select delivery_private.management_review_week('athlete',$1,15) result",[athlete])).rows[0].result;
  assert.ok(normal.issues.some(x=>/current or immediately following/.test(x)));
 }finally{await db.close();}
});
test('management publication kill switch denies management review but leaves the coach route operational',async()=>{
 const db=await managementFixture();try{
  await db.exec('update delivery_private.management_publication_config set enabled=false');
  await assert.rejects(mgReview(db),/Management publication is disabled/);
  await db.query("select set_config('request.jwt.claim.sub',$1,false)",[coach]);
  assert.deepEqual((await combinedReview(db)).issues,[]);
 }finally{await db.close();}
});

test('management connection can paste and save the same canonical draft without a portal identity',async()=>{
 const db=await workspaceFixture();try{
  await db.query("select set_config('request.jwt.claim.sub','',false)");
  const r=(await db.query("select delivery_private.management_review_programming_draft('athlete',$1,$2) result",[qa,source])).rows[0].result;
  const saved=(await db.query("select delivery_private.management_save_programming_draft('athlete',$1,$2,$3,$4,true) result",[qa,source,r.revision,JSON.stringify(pasted)])).rows[0].result;
  assert.equal(saved.phase,pasted.phase);assert.ok(saved.snapshot.days.every(d=>d.blocks[0].content.video_links.length===1));
  const history=(await db.query("select change_note,changed_by from programme_versions where snapshot->>'type'='before_programming_import'")).rows[0];
  assert.match(history.change_note,/Management-authorized/);assert.equal(history.changed_by,null);
  const r2=await mgReview(db);assert.deepEqual(r2.issues,[]);
  const published=await mgCommit(db,r2);assert.ok(published.live.receipt_id);assert.ok(published.qa.receipt_id);
  await db.exec('set role authenticated');await assert.rejects(db.query("select delivery_private.management_programming_catalog()"),/permission denied/);await db.exec('reset role');
 }finally{await db.close();}
});

test('management and coach reviews refuse conflicting video ID/URL or unremapped embedded day references',async()=>{
 const db=await workspaceFixture();try{
  await db.query("select set_config('request.jwt.claim.sub','',false)");
  const initial=(await db.query("select delivery_private.management_review_programming_draft('athlete',$1,$2) result",[qa,source])).rows[0].result;
  await db.query("select delivery_private.management_save_programming_draft('athlete',$1,$2,$3,$4,true)",[qa,source,initial.revision,JSON.stringify(pasted)]);
  await db.exec("update exercises set video_id='lmnopqrstuv' where code='EX1'");
  const invalid=await mgReview(db);assert.ok(invalid.issues.some(x=>/video ID differs/.test(x)));
  await assert.rejects(mgCommit(db,invalid),/Revision blocked/);
  await db.exec("update exercises set video_id='abcdefghijk' where code='EX1'");
  await db.query("update session_blocks set content=content||jsonb_build_object('preparation',jsonb_build_object('routineIds',jsonb_build_array('source-day-1','source-day-2'))) where training_day_id in(select id from training_days where programme_week_id=$1)",[source]);
  const refs=await mgReview(db);assert.ok(refs.issues.some(x=>/Embedded routine day references/.test(x)));
  assert.equal((await db.query('select count(*)::int n from week_delivery_receipts')).rows[0].n,0);
 }finally{await db.close();}
});


test('explicit extension is assignment-bound, atomic and retry-safe for a 9-week programme on Week 13',async()=>{
 const db=await workspaceFixture();
 try{
  await db.exec(read('../rollout/explicit-programme-extension.sql'));
  await db.query('update programmes set duration_weeks=9 where id=$1',[p2]);
  await db.query('update athletes set current_week=13 where id=$1',[athlete]);
  const prior=await blocks(db);
  const duration=async()=>(await db.query('select duration_weeks from programmes where id=$1',[p2])).rows[0].duration_weeks;
  const extend=async(id=athlete,programme=p2,week=14)=>(await db.query('select public.admin_extend_and_create_draft($1,$2,$3) result',[id,programme,week])).rows[0].result;
  const catalog=(await db.query('select public.admin_programming_catalog() result')).rows[0].result;
  assert.ok(catalog.targets.some(t=>t.target_id===athlete&&t.week_number===14&&t.status==='extension_required'));
  await assert.rejects(db.query("select public.admin_create_programming_draft('athlete',$1,14)",[athlete]));
  await assert.rejects(extend(athlete,p2,15));
  await assert.rejects(extend(athlete,p1));
  await assert.rejects(extend(qa,p1));
  await db.query("select set_config('request.jwt.claim.sub',$1,false)",[player]);
  await assert.rejects(extend(),/Coach sign-in required/);
  await db.query("select set_config('request.jwt.claim.sub',$1,false)",[coach]);
  await db.query("insert into cohorts(id,programme_id) values($1,$2)",[player,p2]);
  await assert.rejects(extend());
  await db.query('delete from cohorts where id=$1',[player]);
  await db.query('insert into athletes(id,programme_id) values($1,$2)',[player,p2]);
  await assert.rejects(extend());
  await db.query('delete from athletes where id=$1',[player]);
  await db.exec('alter table programme_weeks add constraint simulate_draft_failure check(week_number<>14) not valid');
  await assert.rejects(extend(),/simulate_draft_failure/);
  assert.equal(await duration(),9);
  await db.exec('alter table programme_weeks drop constraint simulate_draft_failure');
  const draft=await extend();
  assert.equal(draft.status,'draft');
  assert.equal(await duration(),14);
  await db.query("select set_config('request.jwt.claim.sub','',false)");
  const retry=(await db.query('select delivery_private.management_extend_and_create_draft($1,$2,14) result',[athlete,p2])).rows[0].result;
  assert.equal(retry.week_id,draft.week_id);
  assert.deepEqual(await blocks(db),prior);
  assert.equal((await db.query('select count(*)::int n from programme_weeks where programme_id=$1 and week_number=14',[p2])).rows[0].n,1);
  assert.equal((await db.query('select current_week from athletes where id=$1',[athlete])).rows[0].current_week,13);
 }finally{await db.close();}
});
