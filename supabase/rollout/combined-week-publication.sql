-- One atomic approval for a saved-draft revision and an isolated QA mirror.
-- Apply after saved-week-revision.sql and qa-saved-week-mirror.sql.
begin;
create function public.admin_review_combined_publication(p_source uuid,p_athlete uuid,p_destination uuid,p_qa_athlete uuid,p_label text)
returns jsonb language plpgsql stable security definer set search_path to pg_catalog,public
as $review$
declare live_review jsonb; qa_review jsonb; s public.programme_weeks; target_name text; plan jsonb; video_count integer;
begin
 perform delivery_private.require_coach();
 if p_athlete is not distinct from p_qa_athlete then raise exception 'Live athlete and QA recipient must be distinct'; end if;
 live_review:=public.admin_review_saved_week_revision(p_source,p_athlete,p_destination);
 qa_review:=public.admin_review_qa_mirror(p_source,p_qa_athlete,p_label);
 select * into strict s from public.programme_weeks where id=p_source;
 select coalesce(nullif(display_name,''),full_name) into strict target_name from public.athletes where id=p_athlete;
 select jsonb_agg(jsonb_build_object('day',t.day_key,'title',t.title,'blocks',
   (select jsonb_agg(jsonb_build_object('title',b.title,'content',b.content) order by b.sort_order,b.id)
    from public.session_blocks b where b.training_day_id=t.id)) order by t.sort_order,t.day_key)
 into plan from public.training_days t where t.programme_week_id=s.id;
 select count(*) into video_count from public.training_days t join public.session_blocks b on b.training_day_id=t.id
 cross join lateral jsonb_array_elements(case when jsonb_typeof(b.content->'prescriptions')='array' then b.content->'prescriptions' else '[]'::jsonb end) p(item)
 where t.programme_week_id=s.id and nullif(btrim(p.item->>'exerciseCode'),'') is not null;
 return jsonb_build_object('exercise_video_mappings',video_count,'live',live_review,'qa',qa_review,'athlete_name',target_name,'phase',s.phase,
   'plan',plan,'issues',coalesce(live_review->'issues','[]'::jsonb)||coalesce(qa_review->'issues','[]'::jsonb));
end $review$;
revoke all on function public.admin_review_combined_publication(uuid,uuid,uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.admin_review_combined_publication(uuid,uuid,uuid,uuid,text) to authenticated;

create function public.admin_commit_combined_publication(p_source uuid,p_athlete uuid,p_destination uuid,p_qa_athlete uuid,p_label text,p_live_revision text,p_qa_revision text)
returns jsonb language plpgsql security definer set search_path to pg_catalog,public
as $commit$
declare live_result jsonb; qa_result jsonb;
begin
 perform delivery_private.require_coach();
 if p_athlete is not distinct from p_qa_athlete then raise exception 'Live athlete and QA recipient must be distinct'; end if;
 perform pg_advisory_xact_lock(81234,718);
 -- Both functions re-check the exact approved revision under locks.
 -- If either rejects, PostgreSQL rolls back both mutations and both receipts.
 live_result:=public.admin_commit_saved_week_revision(p_source,p_athlete,p_destination,p_live_revision);
 qa_result:=public.admin_commit_qa_mirror(p_source,p_qa_athlete,p_label,p_qa_revision);
 return jsonb_build_object('live',live_result,'qa',qa_result,'requires_delivery_verification',true);
end $commit$;
revoke all on function public.admin_commit_combined_publication(uuid,uuid,uuid,uuid,text,text,text) from public,anon,authenticated;
grant execute on function public.admin_commit_combined_publication(uuid,uuid,uuid,uuid,text,text,text) to authenticated;
commit;
