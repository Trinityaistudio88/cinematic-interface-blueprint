-- =====================================================================
-- TRINITY OMNI — G1 session assurance, one-hour expiry and revocation
-- PROPOSED. Additive only. Apply only through the managed migration tool
-- after owner approval. No data is deleted, no column or table is dropped.
--
-- After this migration every access path (public.omni_g1, the private
-- mutation helpers and the two read policies) requires ALL of:
--   * a provider-issued, non-anonymous "authenticated" token whose claims
--     carry sub, session_id, aal, iat and exp;
--   * token lifetime and age of at most one hour;
--   * a live provider session row for that session_id and user, created
--     less than one hour ago, at assurance level aal2 or higher;
--   * at least one verified second factor on the account;
--   * a confirmed, non-banned, non-deleted account whose email equals the
--     admin-controlled membership email;
--   * active owner membership;
--   * no revocation recorded for that session or at/after its creation.
-- Any missing claim, unreadable catalog object or unexpected error denies.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Revocation ledger (append-only, no client access)
-- ---------------------------------------------------------------------

create table omni_private.session_revocations (
  id         uuid primary key default gen_random_uuid(),
  owner_id   uuid not null references omni_private.owner_members (user_id),
  session_id uuid,  -- null: every session created at or before revoked_at
  revoked_at timestamptz not null default clock_timestamp(),
  actor_id   uuid,  -- null: recorded by an administrator
  reason     text not null check (reason in ('owner_revoke_all','admin'))
);
create index session_revocations_owner_idx
  on omni_private.session_revocations (owner_id, revoked_at desc);
comment on table omni_private.session_revocations is
  'G1: append-only session revocations. Checked on every owner authorization. No token, cookie or credential value is stored.';

alter table omni_private.session_revocations enable row level security;
-- No policies: no client role can read or write this table.
revoke all on omni_private.session_revocations from public, anon, authenticated, service_role;

create function omni_private.tg_session_revocation_stamp() returns trigger
language plpgsql set search_path = '' as $fn$
begin
  -- The cut-off is always the database clock; a caller cannot back- or post-date it.
  new.revoked_at := clock_timestamp();
  return new;
end $fn$;
create trigger session_revocations_stamp before insert on omni_private.session_revocations
  for each row execute function omni_private.tg_session_revocation_stamp();
create trigger session_revocations_no_update_delete
  before update or delete on omni_private.session_revocations
  for each row execute function omni_private.tg_audit_immutable();
create trigger session_revocations_no_truncate
  before truncate on omni_private.session_revocations
  for each statement execute function omni_private.tg_audit_immutable();

-- ---------------------------------------------------------------------
-- Audit vocabulary: widen (never narrow) the allowed values
-- ---------------------------------------------------------------------

alter table omni_private.audit_events
  add constraint audit_events_operation_v2_check check (operation in
    ('create_project','create_memory','update_memory','delete_memory','revoke_sessions')),
  add constraint audit_events_entity_type_v2_check check (entity_type in ('project','memory','session'));
alter table omni_private.audit_events
  drop constraint audit_events_operation_check,
  drop constraint audit_events_entity_type_check;

-- ---------------------------------------------------------------------
-- Provider session evidence. The only place that reads the managed auth
-- catalog (read-only). Not executable by any client role.
-- ---------------------------------------------------------------------

create function omni_private.session_evidence(p_session uuid, p_user uuid)
returns table (
  created_at timestamptz, not_after timestamptz, aal text,
  verified_factors integer, account_ok boolean, email text)
language sql stable security definer set search_path = '' as $fn$
  select s.created_at, s.not_after, s.aal::text,
         (select count(*)::integer from auth.mfa_factors f
           where f.user_id = s.user_id and f.status::text = 'verified'),
         (u.email_confirmed_at is not null
          and u.deleted_at is null
          and (u.banned_until is null or u.banned_until <= statement_timestamp())
          and coalesce(u.is_anonymous, false) = false),
         lower(u.email::text)
    from auth.sessions s
    join auth.users u on u.id = s.user_id
   where s.id = p_session and s.user_id = p_user;
$fn$;

-- Returns the instant the caller's owner session stops being valid, or
-- null when the caller is not an assured owner session. Fails closed.
create function omni_private.session_expiry() returns timestamptz
language plpgsql stable security definer set search_path = '' as $fn$
declare
  v_now    timestamptz := statement_timestamp();
  v_epoch  numeric := extract(epoch from statement_timestamp());
  v_claims jsonb;
  v_uid    uuid;
  v_sid    uuid;
  v_iat    numeric;
  v_exp    numeric;
  v_member omni_private.owner_members;
  v_ev     record;
begin
  v_claims := auth.jwt();
  v_uid := auth.uid();
  if v_uid is null or v_claims is null or jsonb_typeof(v_claims) <> 'object' then return null; end if;
  if coalesce(auth.role(), '') <> 'authenticated'
     or v_claims ->> 'role' is distinct from 'authenticated'
     or (v_claims ->> 'sub')::uuid is distinct from v_uid
     or v_claims -> 'is_anonymous' is distinct from 'false'::jsonb
     or coalesce(v_claims ->> 'aal', '') not in ('aal2','aal3') then
    return null;
  end if;
  if coalesce(v_claims ->> 'session_id', '') !~ '^[0-9a-fA-F]{8}-([0-9a-fA-F]{4}-){3}[0-9a-fA-F]{12}$'
     or jsonb_typeof(v_claims -> 'iat') is distinct from 'number'
     or jsonb_typeof(v_claims -> 'exp') is distinct from 'number' then
    return null;
  end if;
  v_sid := (v_claims ->> 'session_id')::uuid;
  v_iat := (v_claims ->> 'iat')::numeric;
  v_exp := (v_claims ->> 'exp')::numeric;
  -- Token: not expired, not from the future, at most one hour old and one hour long.
  if v_exp <= v_epoch or v_iat > v_epoch + 60 or v_epoch - v_iat >= 3600 or v_exp - v_iat > 3600 then
    return null;
  end if;

  select * into v_member from omni_private.owner_members m
   where m.user_id = v_uid and m.revoked_at is null;
  if not found then return null; end if;

  select * into v_ev from omni_private.session_evidence(v_sid, v_uid);
  if not found then return null; end if;
  if coalesce(v_ev.aal, '') not in ('aal2','aal3')
     or coalesce(v_ev.verified_factors, 0) < 1
     or v_ev.account_ok is not true
     or v_ev.email is distinct from v_member.email then
    return null;
  end if;
  -- Session: absolute one-hour lifetime measured on the database clock.
  if v_ev.created_at is null
     or v_ev.created_at > v_now + interval '60 seconds'
     or v_ev.created_at <= v_now - interval '1 hour'
     or (v_ev.not_after is not null and v_ev.not_after <= v_now) then
    return null;
  end if;
  if exists (
    select 1 from omni_private.session_revocations r
     where r.owner_id = v_uid
       and (r.session_id = v_sid or (r.session_id is null and r.revoked_at >= v_ev.created_at))) then
    return null;
  end if;

  return least(v_ev.created_at + interval '1 hour', to_timestamp(v_exp),
               coalesce(v_ev.not_after, 'infinity'::timestamptz));
exception when others then
  return null;  -- uncertainty is denial
end $fn$;

-- Same name, same signature, stricter rule: used by require_owner(), by
-- every mutation helper and by both read policies.
create or replace function omni_private.is_owner() returns boolean
language sql stable security definer set search_path = '' as $fn$
  select omni_private.session_expiry() is not null;
$fn$;

-- Owner-initiated revocation of every current session, audited atomically.
create function omni_private.revoke_sessions() returns void
language plpgsql security definer set search_path = '' as $fn$
declare
  v_uid uuid := omni_private.require_owner();
  v_id  uuid;
begin
  insert into omni_private.session_revocations (owner_id, actor_id, reason)
  values (v_uid, v_uid, 'owner_revoke_all')
  returning id into v_id;
  perform omni_private.audit(v_uid, 'revoke_sessions', 'session', v_id, null, null, '{}'::jsonb);
end $fn$;

-- ---------------------------------------------------------------------
-- Entry point: identical to 0000 plus session_status and revoke_sessions
-- ---------------------------------------------------------------------

create or replace function public.omni_g1(operation text, payload jsonb) returns jsonb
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
  v_until timestamptz;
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

  when 'session_status' then
    perform omni_private.assert_keys(payload, array[]::text[], 'payload');
    v_until := omni_private.session_expiry();
    if v_until is null then
      raise sqlstate 'PT403' using message = 'Forbidden', detail = 'Owner authorization required.';
    end if;
    return jsonb_build_object('active', true, 'expiresAt', omni_private.fmt_ts(v_until));

  when 'revoke_sessions' then
    perform omni_private.assert_keys(payload, array[]::text[], 'payload');
    perform omni_private.revoke_sessions();
    return jsonb_build_object('revoked', true);

  else
    perform omni_private.bad_request('Unknown operation.');
  end case;
  return null;
end $fn$;

-- ---------------------------------------------------------------------
-- Grants: deny by default, then the minimum needed.
-- ---------------------------------------------------------------------

revoke all on function
  omni_private.tg_session_revocation_stamp(),
  omni_private.session_evidence(uuid, uuid),
  omni_private.session_expiry(),
  omni_private.revoke_sessions(),
  omni_private.is_owner()
from public, anon, authenticated, service_role;
revoke all on function public.omni_g1(text, jsonb) from public, anon, authenticated, service_role;

grant execute on function
  omni_private.is_owner(),
  omni_private.session_expiry(),
  omni_private.revoke_sessions()
to authenticated;
grant execute on function public.omni_g1(text, jsonb) to authenticated;
