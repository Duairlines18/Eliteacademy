-- Reviewed deployment script; do not apply until release approval.
begin;
create table if not exists public.website_enquiry_rate_buckets (
 bucket text not null, window_start timestamptz not null, attempts integer not null check(attempts>0),
 primary key(bucket,window_start)
);
alter table public.website_enquiry_rate_buckets enable row level security;
revoke all on public.website_enquiry_rate_buckets from public, anon, authenticated;
grant select, insert, update, delete on public.website_enquiry_rate_buckets to service_role;
create or replace function public.website_enquiry_rate_gate(p_bucket text)
returns boolean language plpgsql security invoker set search_path='' as $$
declare n integer; g integer; w timestamptz := date_trunc('hour',now());
begin
 if p_bucket is null or p_bucket !~ '^[0-9a-f]{64}$' then return false; end if;
 delete from public.website_enquiry_rate_buckets where window_start < w - interval '24 hours';
 insert into public.website_enquiry_rate_buckets as b values ('global',w,1)
 on conflict(bucket,window_start) do update set attempts=b.attempts+1
 where b.attempts<100 returning attempts into g;
 if g is null then return false; end if;
 insert into public.website_enquiry_rate_buckets as b values (p_bucket,w,1)
 on conflict(bucket,window_start) do update set attempts=b.attempts+1
 where b.attempts<8 returning attempts into n;
 return n is not null;
end $$;
revoke all on function public.website_enquiry_rate_gate(text) from public, anon, authenticated;
grant execute on function public.website_enquiry_rate_gate(text) to service_role;
commit;
