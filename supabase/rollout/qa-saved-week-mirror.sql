-- Isolated QA mirroring of a saved draft already in the dedicated QA programme.
-- Provision the exact demo recipient/programme pair through a reviewed deployment.
-- No ordinary portal user or coach API can register a new QA target.
begin;
create table delivery_private.qa_preview_targets(
 athlete_id uuid primary key,
 programme_id uuid unique not null,
 enabled boolean not null default false
);
revoke all on delivery_private.qa_preview_targets from public,anon,authenticated;
create table delivery_private.qa_mirror_operations(
 source_week_id uuid not null,qa_athlete_id uuid not null,approval_revision text not null,
 result jsonb not null,approved_by uuid not null,created_at timestamptz not null default now(),
 primary key(source_week_id,qa_athlete_id,approval_revision)
);
revoke all on delivery_private.qa_mirror_operations from public,anon,authenticated;

create function public.admin_review_qa_mirror(p_source uuid,p_qa_athlete uuid,p_label text)
returns jsonb language plpgsql stable security definer set search_path to pg_catalog,public
as $review$
declare a public.athletes; s public.programme_weeks; p public.programmes; target_week public.programme_weeks;
 slot int; n int; issues text[]:='{}'; v_block record; issue text; library_hash text; target_snapshot jsonb;
begin
 perform delivery_private.require_coach();
 if nullif(btrim(p_label),'') is null or length(p_label)>160 then raise exception 'Supply a clear QA preview label'; end if;
 select * into strict a from public.athletes where id=p_qa_athlete;
 if not exists(select 1 from delivery_private.qa_preview_targets q where q.athlete_id=a.id and q.programme_id=a.programme_id and q.enabled)
   or a.athlete_type is distinct from 'private' or a.organization_id is not null or a.cohort_id is not null
   or a.parent_user_id is not null or a.athlete_user_id is null or a.access_status is distinct from 'active'
   or a.access_reason is distinct from 'complimentary' or a.payment_status is distinct from 'not_required' then
   raise exception 'Select the configured isolated QA athlete';
 end if;
 select * into strict p from public.programmes where id=a.programme_id;
 if p.status is distinct from 'live' or exists(select 1 from public.athletes x where x.programme_id=p.id and x.id<>a.id)
   or exists(select 1 from public.cohorts x where x.programme_id=p.id)
   or exists(select 1 from public.programme_tiers t where t.programme_id=p.id) then
   raise exception 'QA programme is not isolated';
 end if;
 select * into strict s from public.programme_weeks where id=p_source;
 if s.programme_id is distinct from p.id or s.tier_id is not null or s.status not in ('draft','scheduled') or s.published_at is not null then
   raise exception 'Select a saved unpublished draft from the isolated QA programme';
 end if;
 slot:=a.current_week+1;
 if slot is null or slot<1 or p.duration_weeks is null or slot>p.duration_weeks or slot=s.week_number then raise exception 'No separate next QA preview slot'; end if;
 if exists(select 1 from public.weekly_checkin_holds h where h.athlete_id=a.id and h.released_at is null) then
   issues:=array_append(issues,'QA athlete has an open readiness hold');
 end if;
 select count(*) into n from public.programme_weeks w where w.programme_id=p.id and w.tier_id is null and w.week_number=slot;
 if n>1 then raise exception 'Ambiguous QA preview slot'; end if;
 if n=1 then
   select * into strict target_week from public.programme_weeks w where w.programme_id=p.id and w.tier_id is null and w.week_number=slot;
   if target_week.status is distinct from 'draft' or target_week.published_at is not null
     or target_week.verification_status='verified' or exists(select 1 from public.training_days t where t.programme_week_id=target_week.id)
     or exists(select 1 from public.athlete_overrides o where o.programme_week_id=target_week.id)
     or exists(select 1 from public.cohort_overrides o where o.programme_week_id=target_week.id)
     or exists(select 1 from public.week_delivery_receipts r where r.programme_week_id=target_week.id) then
       issues:=array_append(issues,'Next QA preview slot contains existing work');
   end if;
   target_snapshot:=to_jsonb(target_week);
 end if;
 if exists(select 1 from public.workout_item_completions x where x.week_number=slot and
   (x.athlete_id=a.id or x.user_id=a.athlete_user_id)) then
   issues:=array_append(issues,'QA slot has completion history');
 end if;
 if (select count(distinct day_key) from public.training_days where programme_week_id=s.id)<>7
   or (select count(*) from public.training_days where programme_week_id=s.id)<>7
   or exists(select 1 from public.training_days t where t.programme_week_id=s.id and not exists(select 1 from public.session_blocks b where b.training_day_id=t.id))
   or exists(select 1 from public.session_blocks b join public.training_days t on t.id=b.training_day_id
     where t.programme_week_id=s.id group by b.training_day_id,b.sort_order having count(*)>1 or b.sort_order is null) then
     issues:=array_append(issues,'Source must have seven unique days and unambiguous populated blocks');
 end if;
 for v_block in select b.content,b.title from public.session_blocks b join public.training_days t on t.id=b.training_day_id where t.programme_week_id=s.id loop
   for issue in select * from delivery_private.block_issues(v_block.content) union all select * from delivery_private.saved_block_video_issues(v_block.content) loop
     issues:=array_append(issues,coalesce(v_block.title,'Workout')||': '||issue);
   end loop;
 end loop;
 select md5(coalesce(jsonb_agg(jsonb_build_array(code,name,active,video_url,video_id) order by code,id)::text,'')) into library_hash from public.exercises;
 return jsonb_build_object('issues',issues,'source_week_id',s.id,'qa_athlete_id',a.id,'preview_week_number',slot,
   'source_week_number',s.week_number,'preview_label',p_label,'days',7,
   'approval_revision',encode(sha256(convert_to(jsonb_build_array(delivery_private.week_snapshot(s),a.id,a.programme_id,
     a.athlete_user_id,a.current_week,p.duration_weeks,slot,p_label,target_snapshot,library_hash)::text,'UTF8')),'hex'));
end $review$;
revoke all on function public.admin_review_qa_mirror(uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.admin_review_qa_mirror(uuid,uuid,text) to authenticated;

create function public.admin_commit_qa_mirror(p_source uuid,p_qa_athlete uuid,p_label text,p_approved_revision text)
returns jsonb language plpgsql security definer set search_path to pg_catalog,public
as $commit$
declare r jsonb; copied jsonb; result jsonb; slot int; target_id uuid;
begin
 perform delivery_private.require_coach();
 perform pg_advisory_xact_lock(81234,718);
 lock table public.athletes,public.cohorts,public.programme_weeks in share row exclusive mode;
 lock table public.programmes,public.programme_tiers,public.exercises,public.weekly_checkin_holds in share mode;
 lock table public.training_days,public.session_blocks in share row exclusive mode;
 lock table public.workout_item_completions,public.athlete_overrides,public.cohort_overrides,delivery_private.qa_preview_targets in share mode;
 select op.result into result from delivery_private.qa_mirror_operations op where op.source_week_id=p_source
   and op.qa_athlete_id=p_qa_athlete and op.approval_revision=p_approved_revision;
 if found then
   if result->>'preview_label' is distinct from p_label then raise exception 'Replay label differs from approved label'; end if;
   return result||jsonb_build_object('replayed',true,'requires_delivery_verification',true);
 end if;
 r:=public.admin_review_qa_mirror(p_source,p_qa_athlete,p_label);
 if jsonb_array_length(r->'issues')<>0 then raise exception 'QA mirror blocked: %',r->'issues'; end if;
 if p_approved_revision is null or p_approved_revision is distinct from r->>'approval_revision' then raise exception 'QA review changed; review again'; end if;
 slot:=(r->>'preview_week_number')::int;
 copied:=public.admin_copy_programme_week(p_source,slot);
 target_id:=(copied->>'target_week_id')::uuid;
 if target_id is null or target_id=p_source or delivery_private.saved_revision_payload(p_source) is distinct from delivery_private.saved_revision_payload(target_id) then
   raise exception 'QA source and copied payload do not match';
 end if;
 update public.programme_weeks set phase=p_label,updated_at=now() where id=target_id;
 r:=public.admin_review_week('athlete',p_qa_athlete,slot);
 if (r->>'week_id')::uuid is distinct from target_id or jsonb_array_length(r->'issues')<>0 then raise exception 'QA publication blocked: %',r->'issues'; end if;
 result:=public.admin_commit_week('athlete',p_qa_athlete,slot,target_id,r->>'revision');
 result:=result||jsonb_build_object('source_week_id',p_source,'preview_label',p_label,'replayed',false,'requires_delivery_verification',true);
 insert into delivery_private.qa_mirror_operations(source_week_id,qa_athlete_id,approval_revision,result,approved_by)
 values(p_source,p_qa_athlete,p_approved_revision,result,auth.uid());
 return result;
end $commit$;
revoke all on function public.admin_commit_qa_mirror(uuid,uuid,text,text) from public,anon,authenticated;
grant execute on function public.admin_commit_qa_mirror(uuid,uuid,text,text) to authenticated;
commit;
