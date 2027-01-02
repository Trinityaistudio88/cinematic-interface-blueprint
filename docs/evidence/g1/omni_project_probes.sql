-- Rollback-only probes for 0003. LOCAL DISPOSABLE DATABASE ONLY: inserts stand-in auth rows.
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
begin perform public.omni_project(op,p); return false; exception when others then return sqlstate = code; end $$;
create temp table p(id text);
grant all on p to authenticated;

set local role authenticated;
select pg_temp.claims('a1111111-1111-4111-8111-111111111111');
insert into p select public.omni_g1('create_project','{"name":"One","summary":"","kind":"general"}')->>'id';
create function pg_temp.edit(old_name text, new_name text) returns jsonb language sql as $$
  select jsonb_build_object('id',(select id from p),
    'expected',jsonb_build_object('name',old_name,'summary','','kind','general'),
    'data',jsonb_build_object('name',new_name,'summary','','kind','general')) $$;
insert into r select 'edits and trims', public.omni_project('update', pg_temp.edit('One',' Two '))->>'name' = 'Two';
insert into r select 'stale edit refused', pg_temp.fails('update', pg_temp.edit('One','Three'),'PT409');
insert into r select 'bad kind refused', pg_temp.fails('update', jsonb_set(pg_temp.edit('Two','x'),'{data,kind}','"nope"'),'PT400');
select public.omni_g1('create_memory', jsonb_build_object('scope','project','projectId',(select id from p),'title','T','content','C','source','S'));
insert into r select 'delete refused while it holds memory', pg_temp.fails('delete', jsonb_build_object('id',(select id from p)),'PT409');
delete from p;
insert into p select public.omni_g1('create_project','{"name":"Empty","summary":"","kind":"general"}')->>'id';
insert into r select 'deletes an empty project', public.omni_project('delete', jsonb_build_object('id',(select id from p))) = '{"deleted":true}';
insert into r select 'cannot delete twice', pg_temp.fails('delete', jsonb_build_object('id',(select id from p)),'PT409');
insert into r select 'unknown op', pg_temp.fails('drop','{}','PT400');
select pg_temp.claims('d4444444-4444-4444-8444-444444444444');
insert into r select 'other user refused', pg_temp.fails('delete','{}','PT403');
reset role;
insert into r select 'changes audited', (select count(*) from omni_private.audit_events where operation in ('update_project','delete_project')) = 2;
set local role anon;
insert into r select 'anon refused', pg_temp.fails('delete','{}','42501');
reset role;
do $$ declare s text; begin
  select 'PROJECT PROBES passed='||count(*) filter (where ok)||' failed='||count(*) filter (where ok is not true)
         ||coalesce(' ['||string_agg(name,', ') filter (where ok is not true)||']','') into s from r;
  raise exception 'G1 %', s;
end $$;
