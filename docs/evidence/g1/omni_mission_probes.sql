-- Rollback-only probes for 0004. LOCAL DISPOSABLE DATABASE ONLY: inserts stand-in auth rows.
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
insert into omni_private.worker_keys(key_sha256,owner_id)
  values (sha256(convert_to('test-key','UTF8')),'a1111111-1111-4111-8111-111111111111');
create function pg_temp.fails(q text, code text) returns boolean language plpgsql as $$
begin execute q; return false; exception when others then return sqlstate = code; end $$;
create temp table j(job jsonb);
grant all on j to anon, authenticated;
create function pg_temp.w(op text, p jsonb) returns jsonb language sql as $$ select public.omni_worker('test-key',op,p) $$;
create function pg_temp.held(extra jsonb) returns jsonb language sql as $$
  select jsonb_build_object('missionId',job->>'id','lease',job->>'lease') || extra from j $$;

set local role authenticated;
select pg_temp.claims('a1111111-1111-4111-8111-111111111111');
insert into r select 'creates', public.omni_mission('create','{"id":"11111111-1111-4111-8111-111111111111","projectId":null,"title":"T","goal":"G"}') = '{"saved":true}';
insert into r select 'listed queued', public.omni_mission('list','{}')->0->>'status' = 'queued';
reset role;
set local role anon;
select set_config('request.jwt.claims','{"role":"anon"}',true);
insert into r select 'wrong key refused', pg_temp.fails($q$select public.omni_worker('nope','claim','{}')$q$,'PT403');
insert into j select pg_temp.w('claim','{}');
insert into r select 'claims the goal', job->>'goal' = 'G' from j;
insert into r select 'held mission is not claimed twice', pg_temp.w('claim','{}') = 'null';
insert into r select 'foreign lease refused', pg_temp.fails($q$select pg_temp.w('reserve', pg_temp.held('{"lease":"99999999-9999-4999-8999-999999999999","reserve":1,"monthlyLimit":10}'))$q$,'PT409');
insert into r select 'budget enforced', pg_temp.fails($q$select pg_temp.w('reserve', pg_temp.held('{"reserve":11,"monthlyLimit":10}'))$q$,'PT429');
update j set job = job || jsonb_build_object('turn', pg_temp.w('reserve', pg_temp.held('{"reserve":5,"monthlyLimit":100}'))->>'turnId');
insert into r select 'saves a step', pg_temp.w('save', pg_temp.held(jsonb_build_object('turnId',job->>'turn','messages','[{"role":"assistant","content":"a"}]'::jsonb,'tokens',7,'result',null)))->>'status' = 'running' from j;
insert into r select 'retry requeues', pg_temp.w('fail', pg_temp.held('{"turnId":null,"error":"x","retry":true}')) = '{"saved":true}';
update j set job = pg_temp.w('claim','{}');
insert into r select 'resumes with history', jsonb_array_length(job->'messages') = 1 from j;
insert into r select 'finishes', pg_temp.w('save', pg_temp.held(jsonb_build_object('turnId','88888888-8888-4888-8888-888888888888','messages','[{"role":"assistant","content":"Done"}]'::jsonb,'tokens',1,'result','Done')))->>'status' = 'done';
insert into r select 'anon cannot use the owner door', pg_temp.fails($q$select public.omni_mission('list','{}')$q$,'42501');
insert into r select 'anon cannot read tables', pg_temp.fails('select * from omni_private.missions','42501');
insert into r select 'anon cannot call chat', pg_temp.fails($q$select omni_private.chat('list_conversations','{}')$q$,'42501');
reset role;
set local role authenticated;
select pg_temp.claims('a1111111-1111-4111-8111-111111111111');
insert into r select 'owner sees result', public.omni_mission('list','{}')->0->>'result' = 'Done';
insert into r select 'finished cannot be cancelled', pg_temp.fails($q$select public.omni_mission('cancel','{"id":"11111111-1111-4111-8111-111111111111"}')$q$,'PT409');
insert into r select 'deletes', public.omni_mission('delete','{"id":"11111111-1111-4111-8111-111111111111"}') = '{"saved":true}';
reset role;
insert into r select 'spend recorded', (select sum(tokens) from omni_private.chat_usage) = 7;
update omni_private.worker_keys set revoked_at = now();
set local role anon;
insert into r select 'revoked key refused', pg_temp.fails($q$select pg_temp.w('claim','{}')$q$,'PT403');
reset role;
do $$ declare s text; begin
  select 'MISSION PROBES passed='||count(*) filter (where ok)||' failed='||count(*) filter (where ok is not true)
         ||coalesce(' ['||string_agg(name,', ') filter (where ok is not true)||']','') into s from r;
  raise exception 'G1 %', s;
end $$;
