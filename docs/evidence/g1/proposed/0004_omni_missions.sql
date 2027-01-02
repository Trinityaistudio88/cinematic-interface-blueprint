-- =====================================================================
-- TRINITY OMNI — background missions (PROPOSED)
-- Additive only. Requires 0000, 0001 and 0002 (missions share the budget).
--
-- The background runner has no owner session, so it gets its own narrow
-- door: public.omni_worker, callable with the publishable key plus a secret
-- whose SHA-256 is registered here by an administrator. It can only claim,
-- advance and fail missions. No service-role key is used anywhere.
-- =====================================================================

create table omni_private.missions (
  id          uuid primary key,
  owner_id    uuid not null references omni_private.owner_members (user_id),
  project_id  uuid,
  title       text not null check (char_length(title) between 1 and 160),
  goal        text not null check (char_length(goal) between 1 and 8000),
  status      text not null default 'queued'
              check (status in ('queued','running','done','failed','cancelled')),
  result      text check (char_length(result) <= 200000),
  error       text check (char_length(error) <= 300),
  attempts    integer not null default 0,
  lease       uuid,
  lease_until timestamptz,
  created_at  timestamptz not null default clock_timestamp(),
  updated_at  timestamptz not null default clock_timestamp(),
  constraint missions_owner_project_fkey foreign key (owner_id, project_id)
    references omni_private.projects (owner_id, id)
);
create index missions_owner_created_idx on omni_private.missions (owner_id, created_at desc);
create index missions_open_idx on omni_private.missions (updated_at) where status in ('queued','running');
create index missions_owner_project_idx on omni_private.missions (owner_id, project_id);

-- The exact model conversation, so a restarted runner resumes where it stopped.
create table omni_private.mission_messages (
  seq        bigint generated always as identity primary key,
  mission_id uuid not null references omni_private.missions (id) on delete cascade,
  message    jsonb not null check (jsonb_typeof(message) = 'object' and pg_column_size(message) <= 250000)
);
create index mission_messages_mission_idx on omni_private.mission_messages (mission_id, seq);

create table omni_private.worker_keys (
  key_sha256 bytea primary key check (octet_length(key_sha256) = 32),
  owner_id   uuid not null references omni_private.owner_members (user_id),
  created_at timestamptz not null default now(),
  revoked_at timestamptz
);

alter table omni_private.missions         enable row level security;
alter table omni_private.mission_messages enable row level security;
alter table omni_private.worker_keys      enable row level security;
revoke all on omni_private.missions, omni_private.mission_messages, omni_private.worker_keys
  from public, anon, authenticated, service_role;

create function omni_private.mission_json(m omni_private.missions) returns jsonb
language sql immutable set search_path = '' as $fn$
  select jsonb_build_object('id', (m).id, 'projectId', (m).project_id, 'title', (m).title, 'goal', (m).goal,
    'status', (m).status, 'result', (m).result, 'error', (m).error,
    'createdAt', omni_private.fmt_ts((m).created_at));
$fn$;

-- Owner side -----------------------------------------------------------
create function omni_private.mission(operation text, payload jsonb) returns jsonb
language plpgsql volatile security definer set search_path = '' as $fn$
declare
  v_uid     uuid := omni_private.require_owner();
  v_id      uuid;
  v_project uuid;
begin
  if operation = 'list' then
    perform omni_private.assert_keys(payload, array[]::text[], 'payload');
    return coalesce((
      select jsonb_agg(omni_private.mission_json(m::omni_private.missions) order by m.created_at desc)
      from (select * from omni_private.missions where owner_id = v_uid order by created_at desc limit 100) m),
      '[]'::jsonb);
  end if;
  if operation = 'create' then
    perform omni_private.assert_keys(payload, array['id','projectId','title','goal'], 'payload');
    v_id      := omni_private.opt_uuid(payload, 'id', false);
    v_project := omni_private.opt_uuid(payload, 'projectId', true);
    if v_project is not null and not exists (
         select 1 from omni_private.projects where id = v_project and owner_id = v_uid) then
      raise sqlstate 'PT409' using message = 'Conflict', detail = 'Unknown project.';
    end if;
    -- A bounded queue keeps a runaway client from scheduling unbounded spend.
    if (select count(*) from omni_private.missions
         where owner_id = v_uid and status in ('queued','running')) >= 20 then
      raise sqlstate 'PT429' using message = 'Too many missions', detail = '20 missions are already open.';
    end if;
    begin
      insert into omni_private.missions (id, owner_id, project_id, title, goal)
      values (v_id, v_uid, v_project, omni_private.req_text(payload, 'title', 1, 160, true),
              omni_private.req_text(payload, 'goal', 1, 8000, true));
    exception when unique_violation then
      raise sqlstate 'PT409' using message = 'Conflict', detail = 'Mission already exists.';
    end;
    return jsonb_build_object('saved', true);
  end if;
  if operation in ('cancel','delete') then
    perform omni_private.assert_keys(payload, array['id'], 'payload');
    v_id := omni_private.opt_uuid(payload, 'id', false);
    if operation = 'cancel' then
      update omni_private.missions set status = 'cancelled', updated_at = clock_timestamp()
       where id = v_id and owner_id = v_uid and status in ('queued','running');
    else
      delete from omni_private.missions
       where id = v_id and owner_id = v_uid and status not in ('queued','running');
    end if;
    if not found then
      raise sqlstate 'PT409' using message = 'Conflict', detail = 'The request does not match the current state.';
    end if;
    return jsonb_build_object('saved', true);
  end if;
  perform omni_private.bad_request('Unknown operation.');
  return null;
end $fn$;

-- Runner side ----------------------------------------------------------
create function omni_private.worker(key text, operation text, payload jsonb) returns jsonb
language plpgsql volatile security definer set search_path = '' as $fn$
declare
  v_owner  uuid;
  v_m      omni_private.missions;
  v_turn   uuid;
  v_tokens integer;
  v_limit  integer;
  v_used   bigint;
  v_text   text;
begin
  select k.owner_id into v_owner from omni_private.worker_keys k
    join omni_private.owner_members o on o.user_id = k.owner_id and o.revoked_at is null
   where k.revoked_at is null and k.key_sha256 = sha256(convert_to(coalesce(key, ''), 'UTF8'));
  if v_owner is null then
    raise sqlstate 'PT403' using message = 'Forbidden', detail = 'Unknown worker.';
  end if;

  if operation = 'claim' then
    perform omni_private.assert_keys(payload, array[]::text[], 'payload');
    -- A mission that failed to progress three times stops instead of looping forever.
    update omni_private.missions set status = 'failed', error = 'Gave up after repeated failures.',
           updated_at = clock_timestamp()
     where owner_id = v_owner and attempts >= 3
       and (status = 'queued' or (status = 'running' and lease_until < clock_timestamp()));
    select * into v_m from omni_private.missions
     where owner_id = v_owner and (status = 'queued' or (status = 'running' and lease_until < clock_timestamp()))
     order by updated_at limit 1 for update skip locked;
    if not found then return 'null'::jsonb; end if;
    update omni_private.missions
       set status = 'running', attempts = attempts + 1, lease = gen_random_uuid(),
           lease_until = clock_timestamp() + interval '5 minutes', updated_at = clock_timestamp()
     where id = v_m.id returning * into v_m;
    return jsonb_build_object('id', v_m.id, 'lease', v_m.lease, 'goal', v_m.goal,
      'messages', coalesce((select jsonb_agg(message order by seq) from omni_private.mission_messages
                             where mission_id = v_m.id), '[]'::jsonb),
      'memory', coalesce((
        select jsonb_agg(jsonb_build_object('title', x.title, 'content', x.content))
        from (select * from omni_private.memory
              where owner_id = v_owner and (project_id is null or project_id = v_m.project_id)
              order by updated_at desc limit 30) x), '[]'::jsonb));
  end if;

  select * into v_m from omni_private.missions
   where id = omni_private.opt_uuid(payload, 'missionId', false) and owner_id = v_owner
     and lease = omni_private.opt_uuid(payload, 'lease', false) for update;
  if not found then
    raise sqlstate 'PT409' using message = 'Conflict', detail = 'The lease is no longer held.';
  end if;

  if operation = 'reserve' then
    perform omni_private.assert_keys(payload, array['missionId','lease','reserve','monthlyLimit'], 'payload');
    if v_m.status <> 'running' then return jsonb_build_object('turnId', null); end if;
    v_tokens := omni_private.req_revision(payload, 'reserve');
    v_limit  := omni_private.req_revision(payload, 'monthlyLimit');
    -- Same lock and ledger as chat: one budget for everything that spends tokens.
    perform pg_advisory_xact_lock(hashtextextended('omni_chat:' || v_owner::text, 0));
    select coalesce(sum(tokens), 0) into v_used from omni_private.chat_usage
      where owner_id = v_owner and created_at >= date_trunc('month', now() at time zone 'UTC') at time zone 'UTC';
    if v_used + v_tokens > v_limit then
      raise sqlstate 'PT429' using message = 'Budget reached', detail = 'Monthly token limit reached.';
    end if;
    v_turn := gen_random_uuid();
    insert into omni_private.chat_usage (turn_id, owner_id, tokens) values (v_turn, v_owner, v_tokens);
    return jsonb_build_object('turnId', v_turn);
  end if;

  if operation = 'save' then
    perform omni_private.assert_keys(payload, array['missionId','lease','turnId','messages','tokens','result'], 'payload');
    update omni_private.chat_usage set tokens = omni_private.req_revision(payload, 'tokens')
     where turn_id = omni_private.opt_uuid(payload, 'turnId', false) and owner_id = v_owner;
    if v_m.status <> 'running' then return jsonb_build_object('status', v_m.status); end if;
    if jsonb_typeof(payload -> 'messages') is distinct from 'array'
       or jsonb_array_length(payload -> 'messages') not between 1 and 20 then
      perform omni_private.bad_request('messages must be a short array.');
    end if;
    insert into omni_private.mission_messages (mission_id, message)
      select v_m.id, value from jsonb_array_elements(payload -> 'messages');
    if jsonb_typeof(payload -> 'result') = 'string' then
      v_text := omni_private.req_text(payload, 'result', 0, 200000, false);
    end if;
    update omni_private.missions
       set status = case when v_text is null then 'running' else 'done' end, result = v_text,
           attempts = 0, lease_until = clock_timestamp() + interval '5 minutes', updated_at = clock_timestamp()
     where id = v_m.id returning * into v_m;
    return jsonb_build_object('status', v_m.status);
  end if;

  if operation = 'fail' then
    perform omni_private.assert_keys(payload, array['missionId','lease','turnId','error','retry'], 'payload');
    -- A call that produced nothing releases its reservation.
    update omni_private.chat_usage set tokens = 1
     where turn_id = omni_private.opt_uuid(payload, 'turnId', true) and owner_id = v_owner;
    v_text := omni_private.req_text(payload, 'error', 1, 300, true);
    update omni_private.missions
       set status = case when (payload ->> 'retry')::boolean then 'queued' else 'failed' end,
           error = v_text, updated_at = clock_timestamp()
     where id = v_m.id and status = 'running';
    return jsonb_build_object('saved', true);
  end if;

  perform omni_private.bad_request('Unknown operation.');
  return null;
end $fn$;

create function public.omni_mission(operation text, payload jsonb) returns jsonb
language sql volatile security invoker set search_path = '' as $fn$
  select omni_private.mission(operation, payload);
$fn$;
create function public.omni_worker(key text, operation text, payload jsonb) returns jsonb
language sql volatile security invoker set search_path = '' as $fn$
  select omni_private.worker(key, operation, payload);
$fn$;

revoke all on function omni_private.mission(text, jsonb), public.omni_mission(text, jsonb),
  omni_private.worker(text, text, jsonb), public.omni_worker(text, text, jsonb),
  omni_private.mission_json(omni_private.missions)
  from public, anon, authenticated, service_role;
grant execute on function omni_private.mission(text, jsonb), public.omni_mission(text, jsonb) to authenticated;
-- The runner is anonymous to the data provider; the secret is what authorizes it.
grant usage on schema omni_private to anon;
grant execute on function omni_private.worker(text, text, jsonb), public.omni_worker(text, text, jsonb) to anon;
