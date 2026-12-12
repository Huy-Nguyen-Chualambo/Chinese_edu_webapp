-- Explicit table/sequence privileges for the Supabase API roles.
--
-- Local Supabase (and older cloud projects) grant these automatically through default privileges.
-- Newer cloud projects may not, which shows up as "permission denied for table ..." even though
-- RLS policies exist. These grants reproduce the standard Supabase behaviour; Row Level Security
-- (enabled on every table in 20261211000001_init_schema.sql) still decides which rows each role sees,
-- and all writes to progress/stat tables still go through the security-definer functions.
--
-- Idempotent: safe to run more than once, and a no-op where the privileges already exist.

grant usage on schema public to anon, authenticated, service_role;

grant all on all tables in schema public to anon, authenticated, service_role;
grant all on all sequences in schema public to anon, authenticated, service_role;

-- Only the trusted server-side role gets blanket function access. API roles keep exactly the
-- EXECUTE grants declared per function (for example bump_activity stays inaccessible to clients).
grant execute on all functions in schema public to service_role;

-- Same defaults for objects created by later migrations.
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to service_role;
