-- =====================================================================
-- TRINITY OMNI — owner chat history and token budget (PROPOSED)
-- Additive only. Requires 0000 and 0001. Does not alter omni_g1.
-- =====================================================================

create table omni_private.conversations (
  id         uuid primary key,
  owner_id   uuid not null references omni_private.owner_members (user_id),
  project_id uuid,
  title      text not null check (char_length(title) between 1 and 160),
  pinned     boolean not null default false,
  archived   boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint conversations_owner_id_id_key unique (owner_id, id),
  constraint conversations_owner_project_fkey foreign key (owner_id, project_id)
    references omni_private.projects (owner_id, id)
);
create index conversations_owner_updated_idx on omni_private.conversations (owner_id, updated_at desc);
create index conversations_owner_project_idx on omni_private.conversations (owner_id, project_id);

-- One row per turn: the question, its answer and what it cost. A turn is never half stored.
create table omni_private.chat_turns (
  id              uuid primary key,
  owner_id        uuid not null,
  conversation_id uuid not null,
  question        text not null check (char_length(question) between 1 and 20000),
  answer          text check (char_length(answer) <= 200000),
  model           text check (char_length(model) <= 200),
  -- Reserved when the turn starts, replaced by the real figure when it finishes.
  tokens          integer not null check (tokens >= 0),
  finished        boolean not null default false,
  created_at      timestamptz not null default clock_timestamp(),
  constraint chat_turns_conversation_fkey foreign key (owner_id, conversation_id)
    references omni_private.conversations (owner_id, id) on delete cascade
);
create index chat_turns_conversation_idx on omni_private.chat_turns (owner_id, conversation_id, created_at);

-- Spending is kept apart so deleting a conversation never refunds the budget.
create table omni_private.chat_usage (
  turn_id    uuid primary key,
  owner_id   uuid not null references omni_private.owner_members (user_id),
  tokens     integer not null check (tokens >= 0),
  created_at timestamptz not null default now()
);
create index chat_usage_owner_time_idx on omni_private.chat_usage (owner_id, created_at);

alter table omni_private.conversations enable row level security;
alter table omni_private.chat_turns    enable row level security;
alter table omni_private.chat_usage    enable row level security;
revoke all on omni_private.conversations, omni_private.chat_turns, omni_private.chat_usage
  from public, anon, authenticated, service_role;

create function omni_private.chat(operation text, payload jsonb) returns jsonb
language plpgsql volatile security definer set search_path = '' as $fn$
declare
  v_uid     uuid := omni_private.require_owner();
  v_conv    uuid;
  v_turn    uuid;
  v_project uuid;
  v_text    text;
  v_title   text;
  v_tokens  integer;
  v_limit   integer;
  v_used    bigint;
  v_row     omni_private.conversations;
begin
  case operation
  when 'list_conversations' then
    perform omni_private.assert_keys(payload, array[]::text[], 'payload');
    return coalesce((
      select jsonb_agg(jsonb_build_object('id', c.id, 'projectId', c.project_id, 'title', c.title,
               'pinned', c.pinned, 'archived', c.archived, 'updatedAt', omni_private.fmt_ts(c.updated_at))
             order by c.updated_at desc)
      from (select * from omni_private.conversations where owner_id = v_uid
            order by updated_at desc limit 200) c), '[]'::jsonb);

  when 'get_turns' then
    perform omni_private.assert_keys(payload, array['conversationId'], 'payload');
    v_conv := omni_private.opt_uuid(payload, 'conversationId', false);
    return coalesce((
      select jsonb_agg(jsonb_build_object('id', t.id, 'question', t.question, 'answer', t.answer,
               'model', t.model, 'createdAt', omni_private.fmt_ts(t.created_at))
             order by t.created_at)
      from (select * from omni_private.chat_turns where owner_id = v_uid and conversation_id = v_conv
            order by created_at desc limit 200) t), '[]'::jsonb);

  when 'begin_turn' then
    perform omni_private.assert_keys(payload,
      array['conversationId','turnId','projectId','title','question','reserve','monthlyLimit'], 'payload');
    v_conv    := omni_private.opt_uuid(payload, 'conversationId', false);
    v_turn    := omni_private.opt_uuid(payload, 'turnId', false);
    v_project := omni_private.opt_uuid(payload, 'projectId', true);
    v_title   := omni_private.req_text(payload, 'title', 1, 160, true);
    v_text    := omni_private.req_text(payload, 'question', 1, 20000, true);
    v_tokens  := omni_private.req_revision(payload, 'reserve');
    v_limit   := omni_private.req_revision(payload, 'monthlyLimit');
    -- Serialises budget checks so two tabs cannot both spend the last tokens.
    perform pg_advisory_xact_lock(hashtextextended('omni_chat:' || v_uid::text, 0));
    select coalesce(sum(tokens), 0) into v_used from omni_private.chat_usage
      where owner_id = v_uid and created_at >= date_trunc('month', now() at time zone 'UTC') at time zone 'UTC';
    if v_used + v_tokens > v_limit then
      raise sqlstate 'PT429' using message = 'Budget reached', detail = 'Monthly token limit reached.';
    end if;
    if exists (select 1 from omni_private.chat_usage where turn_id = v_turn) then
      raise sqlstate 'PT409' using message = 'Conflict', detail = 'This message was already sent.';
    end if;
    select * into v_row from omni_private.conversations where id = v_conv;
    if not found then
      if v_project is not null and not exists (
           select 1 from omni_private.projects where id = v_project and owner_id = v_uid) then
        raise sqlstate 'PT409' using message = 'Conflict', detail = 'Unknown project.';
      end if;
      insert into omni_private.conversations (id, owner_id, project_id, title)
      values (v_conv, v_uid, v_project, v_title) returning * into v_row;
    elsif v_row.owner_id <> v_uid then
      raise sqlstate 'PT409' using message = 'Conflict', detail = 'The request does not match the current state.';
    end if;
    insert into omni_private.chat_turns (id, owner_id, conversation_id, question, tokens)
    values (v_turn, v_uid, v_conv, v_text, v_tokens);
    insert into omni_private.chat_usage (turn_id, owner_id, tokens) values (v_turn, v_uid, v_tokens);
    update omni_private.conversations set updated_at = now() where id = v_conv;
    -- Context uses the conversation's own project, never one named by a later request.
    return jsonb_build_object(
      'history', coalesce((
        select jsonb_agg(jsonb_build_object('question', h.question, 'answer', h.answer) order by h.created_at)
        from (select * from omni_private.chat_turns
              where owner_id = v_uid and conversation_id = v_conv and id <> v_turn and answer is not null
              order by created_at desc limit 20) h), '[]'::jsonb),
      'memory', coalesce((
        select jsonb_agg(jsonb_build_object('title', m.title, 'content', m.content))
        from (select * from omni_private.memory
              where owner_id = v_uid and (project_id is null or project_id = v_row.project_id)
              order by updated_at desc limit 30) m), '[]'::jsonb));

  when 'finish_turn' then
    perform omni_private.assert_keys(payload, array['turnId','answer','model','tokens'], 'payload');
    v_turn   := omni_private.opt_uuid(payload, 'turnId', false);
    v_text   := omni_private.req_text(payload, 'answer', 0, 200000, false);
    v_title  := omni_private.req_text(payload, 'model', 1, 200, true);
    v_tokens := omni_private.req_revision(payload, 'tokens');
    update omni_private.chat_turns set answer = v_text, model = v_title, tokens = v_tokens, finished = true
      where id = v_turn and owner_id = v_uid and not finished;
    if not found then
      raise sqlstate 'PT409' using message = 'Conflict', detail = 'The request does not match the current state.';
    end if;
    update omni_private.chat_usage set tokens = v_tokens where turn_id = v_turn and owner_id = v_uid;
    return jsonb_build_object('saved', true);

  when 'update_conversation' then
    perform omni_private.assert_keys(payload, array['conversationId','pinned','archived'], 'payload');
    v_conv := omni_private.opt_uuid(payload, 'conversationId', false);
    if jsonb_typeof(payload -> 'pinned') is distinct from 'boolean'
       or jsonb_typeof(payload -> 'archived') is distinct from 'boolean' then
      perform omni_private.bad_request('pinned and archived must be true or false.');
    end if;
    update omni_private.conversations
       set pinned = (payload ->> 'pinned')::boolean, archived = (payload ->> 'archived')::boolean
     where id = v_conv and owner_id = v_uid;
    if not found then
      raise sqlstate 'PT409' using message = 'Conflict', detail = 'The request does not match the current state.';
    end if;
    return jsonb_build_object('saved', true);

  when 'delete_conversation' then
    perform omni_private.assert_keys(payload, array['conversationId'], 'payload');
    v_conv := omni_private.opt_uuid(payload, 'conversationId', false);
    delete from omni_private.conversations where id = v_conv and owner_id = v_uid;
    if not found then
      raise sqlstate 'PT409' using message = 'Conflict', detail = 'The request does not match the current state.';
    end if;
    return jsonb_build_object('deleted', true);

  else
    perform omni_private.bad_request('Unknown operation.');
  end case;
  return null;
end $fn$;

-- The exposed entry point holds no privilege of its own.
create function public.omni_chat(operation text, payload jsonb) returns jsonb
language sql volatile security invoker set search_path = '' as $fn$
  select omni_private.chat(operation, payload);
$fn$;

revoke all on function omni_private.chat(text, jsonb), public.omni_chat(text, jsonb)
  from public, anon, authenticated, service_role;
grant execute on function omni_private.chat(text, jsonb), public.omni_chat(text, jsonb) to authenticated;
