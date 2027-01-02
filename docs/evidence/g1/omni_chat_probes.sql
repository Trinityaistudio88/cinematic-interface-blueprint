-- Rollback-only probes for 0002. LOCAL DISPOSABLE DATABASE ONLY: inserts stand-in auth rows.
begin;
insert into auth.users(id,email,email_confirmed_at) values
 ('a1111111-1111-4111-8111-111111111111','owner@example.test',now()),
 ('d4444444-4444-4444-8444-444444444444','other@example.test',now());
insert into auth.mfa_factors values ('f6666666-6666-4666-8666-666666666666','a1111111-1111-4111-8111-111111111111','verified');
insert into auth.sessions values ('e5555555-5555-4555-8555-555555555555','a1111111-1111-4111-8111-111111111111',now(),null,'aal2');
insert into omni_private.owner_members(user_id,email) values ('a1111111-1111-4111-8111-111111111111','owner@example.test');
create temp table r(name text, ok boolean);
grant all on r to authenticated, anon;
create function pg_temp.claims(uid text) returns void language sql as $$
  select set_config('request.jwt.claims', jsonb_build_object('sub',uid,'role','authenticated','aal','aal2',
    'session_id','e5555555-5555-4555-8555-555555555555','is_anonymous',false,
    'iat',extract(epoch from now())::int-5,'exp',extract(epoch from now())::int+3000)::text, true) $$;
create function pg_temp.fails(op text, p jsonb, code text) returns boolean language plpgsql as $$
begin perform public.omni_chat(op,p); return false; exception when others then return sqlstate = code; end $$;
create function pg_temp.turn(c text, t text, reserve int, lim int) returns jsonb language sql as $$
  select jsonb_build_object('conversationId',c,'turnId',t,'projectId',null,'title','T','question','Q','reserve',reserve,'monthlyLimit',lim) $$;

set local role authenticated;
select pg_temp.claims('a1111111-1111-4111-8111-111111111111');
insert into r select 'starts empty', public.omni_chat('list_conversations','{}') = '[]';
insert into r select 'begins a turn', (public.omni_chat('begin_turn', pg_temp.turn('11111111-1111-4111-8111-111111111111','22222222-2222-4222-8222-222222222222',100,250))->'history') = '[]';
insert into r select 'replay refused', pg_temp.fails('begin_turn', pg_temp.turn('11111111-1111-4111-8111-111111111111','22222222-2222-4222-8222-222222222222',1,250),'PT409');
insert into r select 'finishes', public.omni_chat('finish_turn','{"turnId":"22222222-2222-4222-8222-222222222222","answer":"A","model":"m","tokens":200}') = '{"saved":true}';
insert into r select 'cannot finish twice', pg_temp.fails('finish_turn','{"turnId":"22222222-2222-4222-8222-222222222222","answer":"B","model":"m","tokens":1}','PT409');
insert into r select 'budget enforced', pg_temp.fails('begin_turn', pg_temp.turn('11111111-1111-4111-8111-111111111111','33333333-3333-4333-8333-333333333333',100,250),'PT429');
insert into r select 'history returned', jsonb_array_length(public.omni_chat('begin_turn', pg_temp.turn('11111111-1111-4111-8111-111111111111','44444444-4444-4444-8444-444444444444',10,250))->'history') = 1;
insert into r select 'turns listed', jsonb_array_length(public.omni_chat('get_turns','{"conversationId":"11111111-1111-4111-8111-111111111111"}')) = 2;
insert into r select 'pin', public.omni_chat('update_conversation','{"conversationId":"11111111-1111-4111-8111-111111111111","pinned":true,"archived":false}') = '{"saved":true}';
insert into r select 'bad flag', pg_temp.fails('update_conversation','{"conversationId":"11111111-1111-4111-8111-111111111111","pinned":"y","archived":false}','PT400');
insert into r select 'unknown op', pg_temp.fails('drop','{}','PT400');
insert into r select 'delete', public.omni_chat('delete_conversation','{"conversationId":"11111111-1111-4111-8111-111111111111"}') = '{"deleted":true}';
insert into r select 'delete keeps spend', pg_temp.fails('begin_turn', pg_temp.turn('55555555-5555-4555-8555-555555555555','66666666-6666-4666-8666-666666666666',100,250),'PT429');
do $$ begin perform * from omni_private.chat_turns; insert into r values ('no direct table read',false);
  exception when insufficient_privilege then insert into r values ('no direct table read',true); end $$;
select pg_temp.claims('d4444444-4444-4444-8444-444444444444');
insert into r select 'other user refused', pg_temp.fails('list_conversations','{}','PT403');
reset role;
set local role anon;
insert into r select 'anon refused', pg_temp.fails('list_conversations','{}','42501');
reset role;
do $$ declare s text; begin
  select 'CHAT PROBES passed='||count(*) filter (where ok)||' failed='||count(*) filter (where ok is not true)
         ||coalesce(' ['||string_agg(name,', ') filter (where ok is not true)||']','') into s from r;
  raise exception 'G1 %', s;
end $$;
