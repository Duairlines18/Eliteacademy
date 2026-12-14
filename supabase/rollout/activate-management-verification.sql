-- Apply after management-verification-transport.sql. Disable via the same singleton flag.
begin;
do $$
declare
 role_name text;
 endpoint_url constant text := 'https://hiktwkdfvlujszczthdu.supabase.co/functions/v1/management-verify-week-delivery';
begin
 if not exists(select 1 from pg_extension where extname='pg_net') then
  raise exception 'Install the reviewed restricted transport first';
 end if;
 foreach role_name in array array['anon','authenticated','service_role'] loop
  if has_schema_privilege(role_name,'net','usage')
  or has_function_privilege(role_name,'net.http_post(text,jsonb,jsonb,jsonb,integer)','execute') then
   raise exception 'Unexpected transport privilege for %',role_name;
  end if;
 end loop;
 if not has_schema_privilege('postgres','net','usage')
 or not has_function_privilege('postgres','net.http_post(text,jsonb,jsonb,jsonb,integer)','execute') then
  raise exception 'Management transport permission missing';
 end if;
 update delivery_private.management_verification_config set enabled=true where singleton and endpoint=endpoint_url;
 if not found then raise exception 'Expected recipient verification endpoint missing'; end if;
end $$;
commit;
