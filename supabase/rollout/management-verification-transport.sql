-- Native transport only. This project did not have pg_net enabled at preflight.
-- Do not apply if an unrelated application has since installed pg_net.
begin;
create extension pg_net;
revoke all on schema net from public,anon,authenticated,service_role;
revoke all on all tables in schema net from public,anon,authenticated,service_role;
revoke all on all sequences in schema net from public,anon,authenticated,service_role;
revoke all on all functions in schema net from public,anon,authenticated,service_role;
grant usage on schema net to postgres;
grant execute on function net.http_post(text,jsonb,jsonb,jsonb,integer) to postgres;
commit;
