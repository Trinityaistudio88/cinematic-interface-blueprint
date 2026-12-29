-- =====================================================================
-- TRINITY OMNI — G1 secure persistence
-- Additive only. All data lives in the non-exposed schema omni_private;
-- the single exposed entry point is public.omni_g1(operation, payload).
-- =====================================================================

create schema if not exists omni_private;
revoke all on schema omni_private from public;
grant usage on schema omni_private to authenticated;

-- ---------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------

-- Admin-controlled owner membership. Rows are created only by an
-- administrator, from a verified, confirmed auth account (immutable UUID).
create table omni_private.owner_members (
  user_id    uuid primary key
             references auth.users (id) deferrable initially deferred,
  email      text not null check (email = lower(btrim(email)) and char_length(email) between 3 and 320),
  granted_at timestamptz not null default now(),
  revoked_at timestamptz
);
create unique index owner_members_single_active_idx
  on omni_private.owner_members ((true)) where revoked_at is null;
comment on table omni_private.owner_members is
  'G1: single owner membership. Admin-provisioned only; never writable by any client role.';

create table omni_private.projects (
  id         uuid primary key default gen_random_uuid(),
  owner_id   uuid not null references omni_private.owner_members (user_id),
  name       text not null check (char_length(name) between 1 and 160 and name !~ '^\s|\s$'),
  summary    text not null check (char_length(summary) <= 4000),
  kind       text not null check (kind in ('software','assistant','commerce','creative','general')),
  created_at timestamptz not null default now(),
  constraint projects_owner_id_id_key unique (owner_id, id)
);
create index projects_owner_created_idx on omni_private.projects (owner_id, created_at desc, id);

create table omni_private.memory (
  id         uuid primary key default gen_random_uuid(),
  owner_id   uuid not null references omni_private.owner_members (user_id),
  scope      text not null check (scope in ('global','personal','project')),
  project_id uuid,
  title      text not null check (char_length(title) between 1 and 160 and title !~ '^\s|\s$'),
  content    text not null check (char_length(content) between 1 and 20000 and content !~ '^\s|\s$'),
  source     text not null check (char_length(source) between 1 and 300 and source !~ '^\s|\s$'),
  revision   integer not null default 1 check (revision >= 1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint memory_scope_project_check check ((scope = 'project') = (project_id is not null)),
  constraint memory_owner_project_fkey foreign key (owner_id, project_id)
    references omni_private.projects (owner_id, id)
);
create index memory_owner_project_updated_idx
  on omni_private.memory (owner_id, project_id, updated_at desc, id);

create table omni_private.audit_events (
  id          uuid primary key default gen_random_uuid(),
  occurred_at timestamptz not null default now(),
  owner_id    uuid not null,
  actor_id    uuid not null,
  operation   text not null check (operation in ('create_project','create_memory','update_memory','delete_memory')),
  entity_type text not null check (entity_type in ('project','memory')),
  entity_id   uuid not null,
  project_id  uuid,
  revision    integer,
  details     jsonb not null default '{}'::jsonb check (jsonb_typeof(details) = 'object')
);
create index audit_events_owner_time_idx on omni_private.audit_events (owner_id, occurred_at desc);
create index audit_events_entity_idx on omni_private.audit_events (entity_id);
comment on table omni_private.audit_events is
  'G1: append-only audit trail. Never contains memory title, content or source text.';

-- Opaque references to secrets held in Lovable Secrets. No secret values.
create table omni_private.credential_refs (
  id                   uuid primary key default gen_random_uuid(),
  owner_id             uuid not null references omni_private.owner_members (user_id),
  project_id           uuid,
  provider             text not null check (char_length(provider) between 1 and 80 and provider !~ '^\s|\s$'),
  label                text not null check (char_length(label) between 1 and 160 and label !~ '^\s|\s$'),
  secret_name          text not null check (secret_name ~ '^[A-Za-z_][A-Za-z0-9_]{0,255}$'),
  status               text not null default 'declared' check (status in ('declared','configured','revoked')),
  approval_scope       text not null default 'per_use' check (approval_scope in ('per_use','per_session','per_mission','denied')),
  allowed_capabilities text[] not null default '{}',
  revision             integer not null default 1 check (revision >= 1),
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  constraint credential_refs_owner_project_fkey foreign key (owner_id, project_id)
    references omni_private.projects (owner_id, id),
  constraint credential_refs_unique_ref unique nulls not distinct (owner_id, project_id, secret_name)
);
create index credential_refs_owner_project_idx on omni_private.credential_refs (owner_id, project_id);
comment on table omni_private.credential_refs is
  'G1: metadata only. secret_name is the NAME of a secret in Lovable Secrets (the source of truth); no credential value is ever stored here.';

-- ---------------------------------------------------------------------
-- Integrity triggers (apply to every role, including privileged ones)
-- ---------------------------------------------------------------------

create function omni_private.tg_audit_immutable() returns trigger
language plpgsql set search_path = '' as $fn$
begin
  raise exception 'omni audit events are immutable' using errcode = '42501';
end $fn$;

create trigger audit_events_no_update_delete
  before update or delete on omni_private.audit_events
  for each row execute function omni_private.tg_audit_immutable();
create trigger audit_events_no_truncate
  before truncate on omni_private.audit_events
  for each statement execute function omni_private.tg_audit_immutable();

create function omni_private.tg_owner_member_guard() returns trigger
language plpgsql set search_path = '' as $fn$
begin
  if new.user_id is distinct from old.user_id or new.granted_at is distinct from old.granted_at then
    raise exception 'owner membership identity is immutable' using errcode = '42501';
  end if;
  return new;
end $fn$;
create trigger owner_members_guard before update on omni_private.owner_members
  for each row execute function omni_private.tg_owner_member_guard();

create function omni_private.tg_project_guard() returns trigger
language plpgsql set search_path = '' as $fn$
begin
  if new.id is distinct from old.id or new.owner_id is distinct from old.owner_id
     or new.created_at is distinct from old.created_at then
    raise exception 'project id, owner and creation time are immutable' using errcode = '42501';
  end if;
  return new;
end $fn$;
create trigger projects_guard before update on omni_private.projects
  for each row execute function omni_private.tg_project_guard();

create function omni_private.tg_versioned_guard() returns trigger
language plpgsql set search_path = '' as $fn$
begin
  if tg_op = 'INSERT' then
    new.revision := 1;
    new.created_at := now();
    new.updated_at := new.created_at;
    return new;
  end if;
  if new.id is distinct from old.id or new.owner_id is distinct from old.owner_id
     or new.project_id is distinct from old.project_id
     or new.created_at is distinct from old.created_at then
    raise exception 'id, owner, project and creation time are immutable' using errcode = '42501';
  end if;
  if old.revision >= 2147483647 or new.revision is distinct from old.revision + 1 then
    raise exception 'revision must increase by exactly one' using errcode = '42501';
  end if;
  new.updated_at := now();
  return new;
end $fn$;
create trigger memory_versioned_guard before insert or update on omni_private.memory
  for each row execute function omni_private.tg_versioned_guard();
create trigger credential_refs_versioned_guard before insert or update on omni_private.credential_refs
  for each row execute function omni_private.tg_versioned_guard();

-- ---------------------------------------------------------------------
-- Authorization helpers
-- ---------------------------------------------------------------------

create function omni_private.is_owner() returns boolean
language sql stable security definer set search_path = '' as $fn$
  select (select auth.uid()) is not null
     and coalesce((select auth.role()), '') = 'authenticated'
     and coalesce(((select auth.jwt()) ->> 'is_anonymous')::boolean, false) = false
     and exists (
       select 1 from omni_private.owner_members m
       where m.user_id = (select auth.uid()) and m.revoked_at is null
     );
$fn$;

create function omni_private.require_owner() returns uuid
language plpgsql stable security definer set search_path = '' as $fn$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null or not omni_private.is_owner() then
    raise sqlstate 'PT403' using message = 'Forbidden', detail = 'Owner authorization required.';
  end if;
  return v_uid;
end $fn$;

-- ---------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------

alter table omni_private.owner_members   enable row level security;
alter table omni_private.projects        enable row level security;
alter table omni_private.memory          enable row level security;
alter table omni_private.audit_events    enable row level security;
alter table omni_private.credential_refs enable row level security;

create policy "Owner reads own projects" on omni_private.projects
  for select to authenticated
  using (owner_id = (select auth.uid()) and (select omni_private.is_owner()));
create policy "Owner reads own memory" on omni_private.memory
  for select to authenticated
  using (owner_id = (select auth.uid()) and (select omni_private.is_owner()));
-- owner_members, audit_events, credential_refs: no policies = no client access.

-- ---------------------------------------------------------------------
-- Validation helpers (no privileges; pure functions)
-- ---------------------------------------------------------------------

create function omni_private.bad_request(p_detail text) returns void
language plpgsql immutable set search_path = '' as $fn$
begin
  raise sqlstate 'PT400' using message = 'Bad Request', detail = p_detail;
end $fn$;

create function omni_private.assert_keys(p jsonb, p_keys text[], p_what text) returns void
language plpgsql immutable set search_path = '' as $fn$
begin
  if p is null or jsonb_typeof(p) <> 'object' then
    perform omni_private.bad_request(p_what || ' must be an object.');
  end if;
  if (select array_agg(k order by k) from jsonb_object_keys(p) k)
     is distinct from (select array_agg(k order by k) from unnest(p_keys) k) then
    perform omni_private.bad_request(p_what || ' has missing or unknown fields.');
  end if;
end $fn$;

create function omni_private.req_text(p jsonb, p_key text, p_min int, p_max int, p_trim boolean) returns text
language plpgsql immutable set search_path = '' as $fn$
declare
  v text;
begin
  if jsonb_typeof(p -> p_key) is distinct from 'string' then
    perform omni_private.bad_request(p_key || ' must be a string.');
  end if;
  v := p ->> p_key;
  if p_trim then
    v := regexp_replace(v, '^\s+|\s+$', '', 'g');
  end if;
  if char_length(v) < p_min or char_length(v) > p_max then
    perform omni_private.bad_request(p_key || ' length is out of range.');
  end if;
  return v;
end $fn$;

create function omni_private.req_enum(p jsonb, p_key text, p_allowed text[]) returns text
language plpgsql immutable set search_path = '' as $fn$
begin
  if jsonb_typeof(p -> p_key) is distinct from 'string' or not ((p ->> p_key) = any (p_allowed)) then
    perform omni_private.bad_request(p_key || ' has an unsupported value.');
  end if;
  return p ->> p_key;
end $fn$;

create function omni_private.opt_uuid(p jsonb, p_key text, p_nullable boolean) returns uuid
language plpgsql immutable set search_path = '' as $fn$
begin
  if jsonb_typeof(p -> p_key) = 'null' and p_nullable then
    return null;
  end if;
  if jsonb_typeof(p -> p_key) is distinct from 'string'
     or (p ->> p_key) !~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' then
    perform omni_private.bad_request(p_key || ' must be a UUID' || case when p_nullable then ' or null.' else '.' end);
  end if;
  return (p ->> p_key)::uuid;
end $fn$;

create function omni_private.req_revision(p jsonb, p_key text) returns integer
language plpgsql immutable set search_path = '' as $fn$
declare
  n numeric;
begin
  if jsonb_typeof(p -> p_key) is distinct from 'number' then
    perform omni_private.bad_request(p_key || ' must be a positive integer.');
  end if;
  n := (p ->> p_key)::numeric;
  if n <> trunc(n) or n < 1 or n > 2147483647 then
    perform omni_private.bad_request(p_key || ' must be a positive integer.');
  end if;
  return n::integer;
end $fn$;

create type omni_private.memory_input as (
  scope text, project_id uuid, title text, content text, source text
);

create function omni_private.parse_memory_input(p jsonb, p_what text) returns omni_private.memory_input
language plpgsql immutable set search_path = '' as $fn$
declare
  r omni_private.memory_input;
begin
  perform omni_private.assert_keys(p, array['scope','projectId','title','content','source'], p_what);
  r.scope      := omni_private.req_enum(p, 'scope', array['global','personal','project']);
  r.project_id := omni_private.opt_uuid(p, 'projectId', true);
  r.title      := omni_private.req_text(p, 'title', 1, 160, true);
  r.content    := omni_private.req_text(p, 'content', 1, 20000, true);
  r.source     := omni_private.req_text(p, 'source', 1, 300, true);
  if (r.scope = 'project') <> (r.project_id is not null) then
    perform omni_private.bad_request('scope must be "project" exactly when projectId is set.');
  end if;
  return r;
end $fn$;

create function omni_private.fmt_ts(p timestamptz) returns text
language sql immutable set search_path = '' as $fn$
  select to_char(p at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
$fn$;

create function omni_private.project_json(p omni_private.projects) returns jsonb
language sql immutable set search_path = '' as $fn$
  select jsonb_build_object(
    'id', (p).id, 'name', (p).name, 'summary', (p).summary, 'kind', (p).kind,
    'createdAt', omni_private.fmt_ts((p).created_at));
$fn$;

create function omni_private.memory_json(m omni_private.memory) returns jsonb
language sql immutable set search_path = '' as $fn$
  select jsonb_build_object(
    'id', (m).id, 'scope', (m).scope, 'projectId', (m).project_id,
    'title', (m).title, 'content', (m).content, 'source', (m).source,
    'createdAt', omni_private.fmt_ts((m).created_at),
    'updatedAt', omni_private.fmt_ts((m).updated_at),
    'revision', (m).revision);
$fn$;

-- ---------------------------------------------------------------------
-- Mutation helpers: narrowly scoped, fixed search_path, each re-checks
-- the caller and writes its audit event in the same transaction.
-- ---------------------------------------------------------------------

create function omni_private.audit(
  p_owner uuid, p_operation text, p_entity_type text, p_entity_id uuid,
  p_project_id uuid, p_revision integer, p_details jsonb
) returns void
language sql security definer set search_path = '' as $fn$
  insert into omni_private.audit_events
    (owner_id, actor_id, operation, entity_type, entity_id, project_id, revision, details)
  values (p_owner, p_owner, p_operation, p_entity_type, p_entity_id, p_project_id, p_revision, p_details);
$fn$;

create function omni_private.create_project(p_name text, p_summary text, p_kind text)
returns omni_private.projects
language plpgsql security definer set search_path = '' as $fn$
declare
  v_uid uuid := omni_private.require_owner();
  v_row omni_private.projects;
begin
  perform pg_advisory_xact_lock(hashtextextended('omni_g1:' || v_uid::text, 0));
  if (select count(*) from omni_private.projects where owner_id = v_uid) >= 500 then
    raise sqlstate 'PT409' using message = 'Conflict', detail = 'Project limit of 500 reached.';
  end if;
  insert into omni_private.projects (owner_id, name, summary, kind)
  values (v_uid, p_name, p_summary, p_kind)
  returning * into v_row;
  perform omni_private.audit(v_uid, 'create_project', 'project', v_row.id, v_row.id, null,
    jsonb_build_object('kind', v_row.kind));
  return v_row;
end $fn$;

create function omni_private.create_memory(
  p_scope text, p_project_id uuid, p_title text, p_content text, p_source text
) returns omni_private.memory
language plpgsql security definer set search_path = '' as $fn$
declare
  v_uid uuid := omni_private.require_owner();
  v_row omni_private.memory;
begin
  perform pg_advisory_xact_lock(hashtextextended('omni_g1:' || v_uid::text, 0));
  if p_project_id is not null and not exists (
       select 1 from omni_private.projects where id = p_project_id and owner_id = v_uid) then
    raise sqlstate 'PT409' using message = 'Conflict', detail = 'The request does not match the current state.';
  end if;
  if (select count(*) from omni_private.memory
      where owner_id = v_uid and project_id is not distinct from p_project_id) >= 500 then
    raise sqlstate 'PT409' using message = 'Conflict', detail = 'Memory limit of 500 for this scope reached.';
  end if;
  insert into omni_private.memory (owner_id, scope, project_id, title, content, source)
  values (v_uid, p_scope, p_project_id, p_title, p_content, p_source)
  returning * into v_row;
  perform omni_private.audit(v_uid, 'create_memory', 'memory', v_row.id, v_row.project_id, v_row.revision,
    jsonb_build_object('scope', v_row.scope));
  return v_row;
end $fn$;

create function omni_private.update_memory(
  p_id uuid, p_revision integer,
  p_scope text, p_project_id uuid, p_title text, p_content text, p_source text
) returns omni_private.memory
language plpgsql security definer set search_path = '' as $fn$
declare
  v_uid uuid := omni_private.require_owner();
  v_row omni_private.memory;
begin
  update omni_private.memory
     set scope = p_scope, title = p_title, content = p_content, source = p_source,
         revision = revision + 1
   where id = p_id and owner_id = v_uid and revision = p_revision
     and revision < 2147483647
     and project_id is not distinct from p_project_id
  returning * into v_row;
  if not found then
    raise sqlstate 'PT409' using message = 'Conflict', detail = 'The request does not match the current state.';
  end if;
  perform omni_private.audit(v_uid, 'update_memory', 'memory', v_row.id, v_row.project_id, v_row.revision,
    jsonb_build_object('scope', v_row.scope));
  return v_row;
end $fn$;

create function omni_private.delete_memory(p_id uuid, p_revision integer, p_project_id uuid)
returns void
language plpgsql security definer set search_path = '' as $fn$
declare
  v_uid uuid := omni_private.require_owner();
  v_row omni_private.memory;
begin
  delete from omni_private.memory
   where id = p_id and owner_id = v_uid and revision = p_revision
     and project_id is not distinct from p_project_id
  returning * into v_row;
  if not found then
    raise sqlstate 'PT409' using message = 'Conflict', detail = 'The request does not match the current state.';
  end if;
  perform omni_private.audit(v_uid, 'delete_memory', 'memory', v_row.id, v_row.project_id, v_row.revision,
    jsonb_build_object('scope', v_row.scope));
end $fn$;

-- ---------------------------------------------------------------------
-- The single exposed entry point: POST /rest/v1/rpc/omni_g1
-- ---------------------------------------------------------------------

create function public.omni_g1(operation text, payload jsonb) returns jsonb
language plpgsql volatile security invoker set search_path = '' as $fn$
declare
  v_uid  uuid;
  v_pid  uuid;
  v_id   uuid;
  v_rev  integer;
  v_n    integer;
  v_in   omni_private.memory_input;
  v_proj omni_private.projects;
  v_mem  omni_private.memory;
begin
  -- Authorization first, on every operation, before any input is inspected.
  v_uid := omni_private.require_owner();

  if operation is null then
    perform omni_private.bad_request('operation is required.');
  end if;

  case operation
  when 'list_projects' then
    perform omni_private.assert_keys(payload, array[]::text[], 'payload');
    select count(*) into v_n from (
      select 1 from omni_private.projects where owner_id = v_uid limit 501) s;
    if v_n > 500 then
      raise sqlstate 'PT500' using message = 'Result limit exceeded', detail = 'More than 500 rows; refusing to truncate.';
    end if;
    return coalesce((
      select jsonb_agg(omni_private.project_json(p) order by p.created_at desc, p.id)
      from omni_private.projects p where p.owner_id = v_uid), '[]'::jsonb);

  when 'create_project' then
    perform omni_private.assert_keys(payload, array['name','summary','kind'], 'payload');
    v_proj := omni_private.create_project(
      omni_private.req_text(payload, 'name', 1, 160, true),
      omni_private.req_text(payload, 'summary', 0, 4000, false),
      omni_private.req_enum(payload, 'kind', array['software','assistant','commerce','creative','general']));
    return omni_private.project_json(v_proj);

  when 'list_memory' then
    perform omni_private.assert_keys(payload, array['projectId'], 'payload');
    v_pid := omni_private.opt_uuid(payload, 'projectId', true);
    select count(*) into v_n from (
      select 1 from omni_private.memory
      where owner_id = v_uid and project_id is not distinct from v_pid limit 501) s;
    if v_n > 500 then
      raise sqlstate 'PT500' using message = 'Result limit exceeded', detail = 'More than 500 rows; refusing to truncate.';
    end if;
    return coalesce((
      select jsonb_agg(omni_private.memory_json(m) order by m.updated_at desc, m.id)
      from omni_private.memory m
      where m.owner_id = v_uid and m.project_id is not distinct from v_pid), '[]'::jsonb);

  when 'create_memory' then
    v_in := omni_private.parse_memory_input(payload, 'payload');
    v_mem := omni_private.create_memory(v_in.scope, v_in.project_id, v_in.title, v_in.content, v_in.source);
    return omni_private.memory_json(v_mem);

  when 'update_memory' then
    perform omni_private.assert_keys(payload, array['id','revision','data'], 'payload');
    v_id  := omni_private.opt_uuid(payload, 'id', false);
    v_rev := omni_private.req_revision(payload, 'revision');
    v_in  := omni_private.parse_memory_input(payload -> 'data', 'data');
    v_mem := omni_private.update_memory(v_id, v_rev, v_in.scope, v_in.project_id, v_in.title, v_in.content, v_in.source);
    return omni_private.memory_json(v_mem);

  when 'delete_memory' then
    perform omni_private.assert_keys(payload, array['id','revision','projectId'], 'payload');
    v_id  := omni_private.opt_uuid(payload, 'id', false);
    v_rev := omni_private.req_revision(payload, 'revision');
    v_pid := omni_private.opt_uuid(payload, 'projectId', true);
    perform omni_private.delete_memory(v_id, v_rev, v_pid);
    return jsonb_build_object('deleted', true);

  else
    perform omni_private.bad_request('Unknown operation.');
  end case;
  return null;
end $fn$;

comment on function public.omni_g1(text, jsonb) is
  'G1 persistence entry point. Owner-only; see docs/G1_COMMISSIONING.md.';

-- ---------------------------------------------------------------------
-- Grants: deny by default, then the minimum needed.
-- ---------------------------------------------------------------------

revoke all on all tables    in schema omni_private from public, anon, authenticated, service_role;
revoke all on all functions in schema omni_private from public, anon, authenticated, service_role;
revoke all on function public.omni_g1(text, jsonb) from public, anon, authenticated, service_role;

grant select on omni_private.projects, omni_private.memory to authenticated;

grant execute on function
  omni_private.is_owner(),
  omni_private.require_owner(),
  omni_private.bad_request(text),
  omni_private.assert_keys(jsonb, text[], text),
  omni_private.req_text(jsonb, text, int, int, boolean),
  omni_private.req_enum(jsonb, text, text[]),
  omni_private.opt_uuid(jsonb, text, boolean),
  omni_private.req_revision(jsonb, text),
  omni_private.parse_memory_input(jsonb, text),
  omni_private.fmt_ts(timestamptz),
  omni_private.project_json(omni_private.projects),
  omni_private.memory_json(omni_private.memory),
  omni_private.create_project(text, text, text),
  omni_private.create_memory(text, uuid, text, text, text),
  omni_private.update_memory(uuid, integer, text, uuid, text, text, text),
  omni_private.delete_memory(uuid, integer, uuid)
to authenticated;

grant execute on function public.omni_g1(text, jsonb) to authenticated;