-- LOCAL DISPOSABLE DATABASE ONLY. A minimal stand-in for the managed auth
-- catalog (columns as inspected on 2026-12-29) so migrations and probes can
-- be rehearsed without touching the managed project. Never run on Cloud.
create role anon nologin; create role authenticated nologin; create role service_role nologin;
create schema auth;
create type auth.aal_level as enum ('aal1','aal2','aal3');
create type auth.factor_status as enum ('unverified','verified');
create table auth.users (id uuid primary key, email varchar(255), email_confirmed_at timestamptz,
  banned_until timestamptz, deleted_at timestamptz, is_anonymous boolean not null default false);
create table auth.sessions (id uuid primary key, user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz, not_after timestamptz, aal auth.aal_level);
create table auth.mfa_factors (id uuid primary key, user_id uuid not null references auth.users(id) on delete cascade,
  status auth.factor_status not null);
create function auth.jwt() returns jsonb language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claim', true), ''), nullif(current_setting('request.jwt.claims', true), ''))::jsonb $$;
create function auth.uid() returns uuid language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claim.sub', true), ''), (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub'))::uuid $$;
create function auth.role() returns text language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claim.role', true), ''), (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role'))::text $$;
grant usage on schema auth to anon, authenticated, service_role;
grant usage on schema public to anon, authenticated, service_role;
