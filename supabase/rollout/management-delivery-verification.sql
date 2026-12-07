-- Native Supabase verification transport. Apply after authorized-management-publication.sql.
-- The transport migration (pg_net) is deliberately separate; test fixtures use a mock net.http_post.
begin;
create table delivery_private.management_verification_config (
 singleton boolean primary key default true check(singleton),
 endpoint text not null check(endpoint ~ '^https://[a-z0-9]+[.]supabase[.]co/functions/v1/management-verify-week-delivery$'),
 enabled boolean not null default false
);
revoke all on delivery_private.management_verification_config from public,anon,authenticated,service_role;
create table delivery_private.management_verification_jobs (
 id uuid primary key default gen_random_uuid(),
 receipt_id uuid not null references public.week_delivery_receipts(id),
 revision text not null,
 token_hash bytea not null,
 expected_counts jsonb not null,
 state text not null default 'queued' check(state in ('queued','claimed','verified','failed','expired')),
 created_at timestamptz not null default now(),
 expires_at timestamptz not null,
 claimed_at timestamptz,
 completed_at timestamptz,
 request_id bigint,
 result jsonb
);
revoke all on delivery_private.management_verification_jobs from public,anon,authenticated,service_role;
create index management_verification_jobs_receipt_idx on delivery_private.management_verification_jobs(receipt_id,created_at desc);

create function delivery_private.management_request_delivery_verification(p_receipt uuid)
returns jsonb language plpgsql security invoker set search_path to pg_catalog,public as $queue$
declare r public.week_delivery_receipts; config delivery_private.management_verification_config; j delivery_private.management_verification_jobs; counts jsonb; ticket text; request bigint;
begin
 perform delivery_private.require_publication_actor('management_connection');
 perform pg_advisory_xact_lock(81234,718);
 counts:=delivery_private.management_verify_publication(p_receipt);
 select * into strict r from public.week_delivery_receipts where id=p_receipt;
 if r.approved_via is distinct from 'management_connection' then raise exception 'This receipt belongs to the coach-account verification route'; end if;
 if r.verified_at is not null then return counts||jsonb_build_object('state','verified'); end if;
 select * into strict config from delivery_private.management_verification_config where singleton and enabled;
 update delivery_private.management_verification_jobs set state='expired',completed_at=now() where receipt_id=r.id and state in ('queued','claimed') and expires_at<=clock_timestamp();
 select * into j from delivery_private.management_verification_jobs where receipt_id=r.id and state in ('queued','claimed') and expires_at>clock_timestamp() order by created_at desc limit 1;
 if found then return jsonb_build_object('job_id',j.id,'receipt_id',r.id,'state',j.state,'expires_at',j.expires_at); end if;
 -- 244 random bits from two independently generated UUIDs. Store only SHA-256.
 ticket:=replace(gen_random_uuid()::text||gen_random_uuid()::text,'-','');
 insert into delivery_private.management_verification_jobs(receipt_id,revision,token_hash,expected_counts,expires_at)
 values(r.id,r.revision,sha256(convert_to(ticket,'UTF8')),counts,clock_timestamp()+interval '2 minutes') returning * into j;
 -- The fixed, private endpoint receives no athlete content or general-purpose credential.
 request:=net.http_post(url:=config.endpoint,body:=jsonb_build_object('job_id',j.id,'ticket',ticket),headers:='{"Content-Type":"application/json"}'::jsonb,timeout_milliseconds:=30000);
 update delivery_private.management_verification_jobs set request_id=request where id=j.id;
 return jsonb_build_object('job_id',j.id,'receipt_id',r.id,'state','queued','expires_at',j.expires_at);
end $queue$;
revoke all on function delivery_private.management_request_delivery_verification(uuid) from public,anon,authenticated,service_role;
grant execute on function delivery_private.management_request_delivery_verification(uuid) to postgres;

-- The worker uses its existing server-only service-role credential. A caller
-- cannot claim a job by guessing a receipt ID or by holding a portal session.
create function public.claim_management_delivery_verification(p_job uuid,p_ticket text)
returns jsonb language plpgsql security definer set search_path to pg_catalog,public as $claim$
declare j delivery_private.management_verification_jobs;
begin
 if p_ticket is null or p_ticket !~ '^[0-9a-f]{64}$' then return null; end if;
 update delivery_private.management_verification_jobs v
 set state='claimed',claimed_at=clock_timestamp()
 where v.id=p_job and v.state='queued' and v.expires_at>clock_timestamp()
 and v.token_hash=sha256(convert_to(p_ticket,'UTF8'))
 and exists(select 1 from public.week_delivery_receipts r where r.id=v.receipt_id and r.revision=v.revision and r.approved_via='management_connection')
 returning * into j;
 if not found then return null; end if;
 return jsonb_build_object('receipt_id',j.receipt_id,'revision',j.revision,'job_id',j.id);
end $claim$;
revoke all on function public.claim_management_delivery_verification(uuid,text) from public,anon,authenticated;
grant execute on function public.claim_management_delivery_verification(uuid,text) to service_role;

create function public.complete_management_delivery_verification(p_job uuid,p_success boolean,p_counts jsonb)
returns jsonb language plpgsql security definer set search_path to pg_catalog,public as $finish$
declare j delivery_private.management_verification_jobs; stamp timestamptz;
begin
 select * into strict j from delivery_private.management_verification_jobs where id=p_job for update;
 if j.state<>'claimed' or j.expires_at<=clock_timestamp() then raise exception 'Verification job is not active'; end if;
 if p_success is not true then
  update delivery_private.management_verification_jobs set state='failed',completed_at=now(),result=jsonb_build_object('code','RECIPIENT_READBACK_MISMATCH') where id=j.id;
  return jsonb_build_object('state','failed','job_id',j.id);
 end if;
 if jsonb_typeof(p_counts) is distinct from 'object' or p_counts->'days' is distinct from j.expected_counts->'days'
 or p_counts->'blocks' is distinct from j.expected_counts->'blocks'
 or p_counts->'exercise_video_mappings' is distinct from j.expected_counts->'exercise_video_mappings' then raise exception 'Recipient delivery counts differ from database readback'; end if;
 stamp:=public.finish_week_readback(j.receipt_id,j.revision);
 if stamp is null then raise exception 'Recipient receipt was not verified'; end if;
 update delivery_private.management_verification_jobs set state='verified',completed_at=now(),result=p_counts||jsonb_build_object('verified_at',stamp) where id=j.id;
 return p_counts||jsonb_build_object('job_id',j.id,'receipt_id',j.receipt_id,'state','verified','verified_at',stamp);
end $finish$;
revoke all on function public.complete_management_delivery_verification(uuid,boolean,jsonb) from public,anon,authenticated;
grant execute on function public.complete_management_delivery_verification(uuid,boolean,jsonb) to service_role;

create function delivery_private.management_delivery_verification_status(p_job uuid)
returns jsonb language plpgsql stable security invoker set search_path to pg_catalog,public as $status$
declare j delivery_private.management_verification_jobs; r public.week_delivery_receipts;
begin
 perform delivery_private.require_publication_actor('management_connection');
 select * into strict j from delivery_private.management_verification_jobs where id=p_job;
 select * into strict r from public.week_delivery_receipts where id=j.receipt_id;
 return jsonb_build_object('job_id',j.id,'receipt_id',r.id,'state',case when j.state in ('queued','claimed') and j.expires_at<=clock_timestamp() then 'expired' else j.state end,'database_verified_at',r.database_verified_at,'recipient_service_verified_at',r.verified_at,'result',j.result);
end $status$;
revoke all on function delivery_private.management_delivery_verification_status(uuid) from public,anon,authenticated,service_role;
grant execute on function delivery_private.management_delivery_verification_status(uuid) to postgres;
commit;
