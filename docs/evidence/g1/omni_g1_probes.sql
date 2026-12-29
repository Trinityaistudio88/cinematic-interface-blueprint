-- TRINITY OMNI G1 — adversarial probes for public.omni_g1 and omni_private.*
-- Synthetic data only. The block ALWAYS ends with an exception, so the whole
-- transaction (synthetic owner, projects, memory, audit rows) is rolled back.
-- The result is the exception text: "G1 PROBES pass=<n> fail=<n> :: <failures>".
do $probe$
declare
  v_owner uuid := gen_random_uuid();
  v_other uuid := gen_random_uuid();
  v_pass int := 0; v_fail int := 0; v_fails text := '';
  i int; v_name text; v_who text; v_op text; v_pl jsonb; v_exp text;
  r jsonb; st text; ok boolean;
  p1 uuid; p2 uuid; m1 uuid; m2 uuid;
  mem_ok jsonb;
  ts_re text := '^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$';
begin
  insert into omni_private.owner_members (user_id, email) values (v_owner, 'synthetic-owner@example.invalid');

  for i in 1..72 loop
    v_who := 'owner'; v_exp := 'OK'; v_pl := '{}'::jsonb; v_op := 'list_projects'; v_name := null;
    case i
    when 1 then v_name := 'anon role cannot execute'; v_who := 'anon'; v_exp := '42501';
    when 2 then v_name := 'other user forbidden'; v_who := 'other'; v_exp := 'PT403';
    when 3 then v_name := 'other user + bogus op still 403'; v_who := 'other'; v_op := 'bogus'; v_exp := 'PT403';
    when 4 then v_name := 'anonymous-flag session with owner id forbidden'; v_who := 'owner_anon'; v_exp := 'PT403';
    when 5 then v_name := 'owner empty list';
    when 6 then v_name := 'list_projects unknown key'; v_pl := '{"x":1}'; v_exp := 'PT400';
    when 7 then v_name := 'unknown operation'; v_op := 'drop_everything'; v_exp := 'PT400';
    when 8 then v_name := 'null payload'; v_pl := null; v_exp := 'PT400';
    when 9 then v_name := 'array payload'; v_pl := '[]'; v_exp := 'PT400';
    when 10 then v_name := 'create project (trims name)'; v_op := 'create_project';
      v_pl := '{"name":"  Alpha  ","summary":"","kind":"software"}';
    when 11 then v_name := 'create project rejects ownerId'; v_op := 'create_project';
      v_pl := jsonb_build_object('name','X','summary','','kind','software','ownerId',v_other); v_exp := 'PT400';
    when 12 then v_name := 'create project bad kind'; v_op := 'create_project';
      v_pl := '{"name":"X","summary":"","kind":"evil"}'; v_exp := 'PT400';
    when 13 then v_name := 'create project blank name'; v_op := 'create_project';
      v_pl := '{"name":"   ","summary":"","kind":"general"}'; v_exp := 'PT400';
    when 14 then v_name := 'create project numeric name'; v_op := 'create_project';
      v_pl := '{"name":5,"summary":"","kind":"general"}'; v_exp := 'PT400';
    when 15 then v_name := 'create project name 161'; v_op := 'create_project';
      v_pl := jsonb_build_object('name',repeat('a',161),'summary','','kind','general'); v_exp := 'PT400';
    when 16 then v_name := 'create project summary 4001'; v_op := 'create_project';
      v_pl := jsonb_build_object('name','X','summary',repeat('a',4001),'kind','general'); v_exp := 'PT400';
    when 17 then v_name := 'create second project'; v_op := 'create_project';
      v_pl := '{"name":"Beta","summary":"s","kind":"creative"}';
    when 18 then v_name := 'list two projects';
    when 19 then v_name := 'create global memory'; v_op := 'create_memory';
      v_pl := '{"scope":"global","projectId":null,"title":" T ","content":"secret-content-xyz","source":"probe"}';
    when 20 then v_name := 'project scope without projectId'; v_op := 'create_memory';
      v_pl := '{"scope":"project","projectId":null,"title":"T","content":"c","source":"s"}'; v_exp := 'PT400';
    when 21 then v_name := 'global scope with projectId'; v_op := 'create_memory';
      v_pl := jsonb_build_object('scope','global','projectId',p1,'title','T','content','c','source','s'); v_exp := 'PT400';
    when 22 then v_name := 'memory for unknown project'; v_op := 'create_memory';
      v_pl := jsonb_build_object('scope','project','projectId',gen_random_uuid(),'title','T','content','c','source','s'); v_exp := 'PT409';
    when 23 then v_name := 'create project memory'; v_op := 'create_memory';
      v_pl := jsonb_build_object('scope','project','projectId',p1,'title','PT','content','project-secret','source','s');
    when 24 then v_name := 'memory missing field'; v_op := 'create_memory';
      v_pl := '{"scope":"global","projectId":null,"title":"T","content":"c"}'; v_exp := 'PT400';
    when 25 then v_name := 'memory rejects ownerId'; v_op := 'create_memory';
      v_pl := jsonb_build_object('scope','global','projectId',null,'title','T','content','c','source','s','ownerId',v_other); v_exp := 'PT400';
    when 26 then v_name := 'memory bad uuid'; v_op := 'create_memory';
      v_pl := '{"scope":"project","projectId":"not-a-uuid","title":"T","content":"c","source":"s"}'; v_exp := 'PT400';
    when 27 then v_name := 'memory content 20001'; v_op := 'create_memory';
      v_pl := jsonb_build_object('scope','global','projectId',null,'title','T','content',repeat('a',20001),'source','s'); v_exp := 'PT400';
    when 28 then v_name := 'list null scope excludes project rows'; v_op := 'list_memory'; v_pl := '{"projectId":null}';
    when 29 then v_name := 'list project scope exact'; v_op := 'list_memory'; v_pl := jsonb_build_object('projectId',p1);
    when 30 then v_name := 'list other project empty'; v_op := 'list_memory'; v_pl := jsonb_build_object('projectId',p2);
    when 31 then v_name := 'list_memory missing key'; v_op := 'list_memory'; v_exp := 'PT400';
    when 32 then v_name := 'update memory revision +1'; v_op := 'update_memory';
      v_pl := jsonb_build_object('id',m1,'revision',1,'data',mem_ok);
    when 33 then v_name := 'stale revision conflict'; v_op := 'update_memory';
      v_pl := jsonb_build_object('id',m1,'revision',1,'data',mem_ok); v_exp := 'PT409';
    when 34 then v_name := 'cross-project move rejected'; v_op := 'update_memory';
      v_pl := jsonb_build_object('id',m2,'revision',1,'data',jsonb_build_object('scope','project','projectId',p2,'title','T','content','c','source','s')); v_exp := 'PT409';
    when 35 then v_name := 'detach from project rejected'; v_op := 'update_memory';
      v_pl := jsonb_build_object('id',m2,'revision',1,'data',mem_ok); v_exp := 'PT409';
    when 36 then v_name := 'fractional revision'; v_op := 'update_memory';
      v_pl := jsonb_build_object('id',m1,'revision',1.5,'data',mem_ok); v_exp := 'PT400';
    when 37 then v_name := 'string revision'; v_op := 'update_memory';
      v_pl := jsonb_build_object('id',m1,'revision','2','data',mem_ok); v_exp := 'PT400';
    when 38 then v_name := 'unknown nested field'; v_op := 'update_memory';
      v_pl := jsonb_build_object('id',m1,'revision',2,'data',mem_ok || '{"ownerId":"x"}'); v_exp := 'PT400';
    when 39 then v_name := 'update unknown id'; v_op := 'update_memory';
      v_pl := jsonb_build_object('id',gen_random_uuid(),'revision',1,'data',mem_ok); v_exp := 'PT409';
    when 40 then v_name := 'delete with wrong project'; v_op := 'delete_memory';
      v_pl := jsonb_build_object('id',m2,'revision',1,'projectId',p2); v_exp := 'PT409';
    when 41 then v_name := 'delete with wrong revision'; v_op := 'delete_memory';
      v_pl := jsonb_build_object('id',m2,'revision',9,'projectId',p1); v_exp := 'PT409';
    when 42 then v_name := 'delete memory'; v_op := 'delete_memory';
      v_pl := jsonb_build_object('id',m1,'revision',2,'projectId',null);
    when 43 then v_name := 'delete again conflict'; v_op := 'delete_memory';
      v_pl := jsonb_build_object('id',m1,'revision',2,'projectId',null); v_exp := 'PT409';
    when 44 then v_name := 'other user cannot update'; v_who := 'other'; v_op := 'update_memory';
      v_pl := jsonb_build_object('id',m2,'revision',1,'data',mem_ok); v_exp := 'PT403';
    when 45 then v_name := 'other user direct read sees nothing'; v_who := 'other';
      v_op := 'sel:select to_jsonb(count(*)) from omni_private.memory';
    when 46 then v_name := 'owner direct insert denied';
      v_op := format('sql:insert into omni_private.memory(owner_id,scope,title,content,source) values (%L,''global'',''a'',''b'',''c'')', v_owner); v_exp := '42501';
    when 47 then v_name := 'owner direct update denied'; v_op := 'sql:update omni_private.memory set title = ''x'''; v_exp := '42501';
    when 48 then v_name := 'owner direct delete denied'; v_op := 'sql:delete from omni_private.memory where true'; v_exp := '42501';
    when 49 then v_name := 'owner cannot read audit'; v_op := 'sel:select to_jsonb(count(*)) from omni_private.audit_events'; v_exp := '42501';
    when 50 then v_name := 'owner cannot read membership'; v_op := 'sel:select to_jsonb(count(*)) from omni_private.owner_members'; v_exp := '42501';
    when 51 then v_name := 'owner cannot add member';
      v_op := format('sql:insert into omni_private.owner_members(user_id,email) values (%L,''x@example.invalid'')', v_other); v_exp := '42501';
    when 52 then v_name := 'owner cannot write audit';
      v_op := format('sql:insert into omni_private.audit_events(owner_id,actor_id,operation,entity_type,entity_id) values (%L,%L,''create_project'',''project'',%L)', v_owner, v_owner, v_owner); v_exp := '42501';
    when 53 then v_name := 'owner cannot read credential refs'; v_op := 'sel:select to_jsonb(count(*)) from omni_private.credential_refs'; v_exp := '42501';
    when 54 then v_name := 'owner cannot call audit helper';
      v_op := format('sql:select omni_private.audit(%L,''create_project'',''project'',%L,null,null,''{}'')', v_owner, v_owner); v_exp := '42501';
    when 55 then v_name := 'helper cannot bypass validation';
      v_op := 'sql:select omni_private.create_memory(''global'',null,'''',''c'',''s'')'; v_exp := '23514';
    when 56 then v_name := 'owner direct read is own rows only'; v_op := 'sel:select to_jsonb(count(*)) from omni_private.memory';
    when 57 then v_name := 'anon direct read denied'; v_who := 'anon'; v_op := 'sel:select to_jsonb(count(*)) from omni_private.projects'; v_exp := '42501';
    when 58 then v_name := 'other user cannot use mutation helper'; v_who := 'other';
      v_op := 'sql:select omni_private.create_project(''X'','''',''general'')'; v_exp := 'PT403';
    when 59 then v_name := 'audit update blocked for admin'; v_who := 'admin'; v_op := 'sql:update omni_private.audit_events set operation = ''create_memory'''; v_exp := '42501';
    when 60 then v_name := 'audit delete blocked for admin'; v_who := 'admin'; v_op := 'sql:delete from omni_private.audit_events where true'; v_exp := '42501';
    when 61 then v_name := 'audit truncate blocked for admin'; v_who := 'admin'; v_op := 'sql:truncate omni_private.audit_events'; v_exp := '42501';
    when 62 then v_name := 'memory owner immutable'; v_who := 'admin';
      v_op := format('sql:update omni_private.memory set owner_id = %L, revision = revision + 1 where id = %L', v_other, m2); v_exp := '42501';
    when 63 then v_name := 'memory project immutable'; v_who := 'admin';
      v_op := format('sql:update omni_private.memory set project_id = %L, revision = revision + 1 where id = %L', p2, m2); v_exp := '42501';
    when 64 then v_name := 'revision jump blocked'; v_who := 'admin';
      v_op := format('sql:update omni_private.memory set revision = revision + 5 where id = %L', m2); v_exp := '42501';
    when 65 then v_name := 'scope/project constraint'; v_who := 'admin';
      v_op := format('sql:insert into omni_private.memory(owner_id,scope,title,content,source) values (%L,''project'',''a'',''b'',''c'')', v_owner); v_exp := '23514';
    when 66 then v_name := 'second active owner blocked'; v_who := 'admin';
      v_op := format('sql:insert into omni_private.owner_members(user_id,email) values (%L,''second@example.invalid'')', v_other); v_exp := '23505';
    when 67 then v_name := 'revoked member can be recorded'; v_who := 'admin';
      v_op := format('sql:insert into omni_private.owner_members(user_id,email,revoked_at) values (%L,''second@example.invalid'',now())', v_other);
    when 68 then v_name := 'owner+project composite key enforced'; v_who := 'admin';
      v_op := format('sql:insert into omni_private.memory(owner_id,scope,project_id,title,content,source) values (%L,''project'',%L,''a'',''b'',''c'')', v_other, p1); v_exp := '23503';
    when 69 then v_name := 'credential ref name is validated'; v_who := 'admin';
      v_op := format('sql:insert into omni_private.credential_refs(owner_id,provider,label,secret_name) values (%L,''p'',''l'',''sk-live value'')', v_owner); v_exp := '23514';
    when 70 then v_name := 'audit has 6 events and no memory text'; v_who := 'admin';
      v_op := 'sel:select jsonb_build_object(''n'',count(*),''leaks'',count(*) filter (where to_jsonb(a)::text ~ ''secret|probe|Alpha|Beta'')) from omni_private.audit_events a';
    when 71 then v_name := 'revoke owner'; v_who := 'admin';
      v_op := format('sql:update omni_private.owner_members set revoked_at = now() where user_id = %L', v_owner);
    when 72 then v_name := 'revoked owner forbidden immediately'; v_exp := 'PT403';
    end case;

    -- identity
    if v_who = 'anon' then
      perform set_config('request.jwt.claims', '{"role":"anon"}', true);
      perform set_config('request.jwt.claim.sub', '', true);
      perform set_config('request.jwt.claim.role', 'anon', true);
      execute 'set local role anon';
    elsif v_who in ('owner','other','owner_anon') then
      perform set_config('request.jwt.claims', jsonb_build_object(
        'sub', case when v_who = 'other' then v_other else v_owner end,
        'role', 'authenticated', 'is_anonymous', v_who = 'owner_anon')::text, true);
      perform set_config('request.jwt.claim.sub', (case when v_who = 'other' then v_other else v_owner end)::text, true);
      perform set_config('request.jwt.claim.role', 'authenticated', true);
      execute 'set local role authenticated';
    end if;

    r := null;
    begin
      if v_op like 'sel:%' then execute substr(v_op, 5) into r;
      elsif v_op like 'sql:%' then execute substr(v_op, 5);
      else r := public.omni_g1(v_op, v_pl);
      end if;
      st := 'OK';
    exception when others then st := sqlstate;
    end;
    execute 'reset role';

    ok := (st = v_exp);
    if ok and st = 'OK' then
      case i
      when 5 then ok := r = '[]'::jsonb;
      when 10 then
        ok := array(select jsonb_object_keys(r) order by 1) = array(select unnest(array['id','name','summary','kind','createdAt']) order by 1)
              and r->>'name' = 'Alpha' and r->>'createdAt' ~ ts_re;
        p1 := (r->>'id')::uuid;
      when 17 then p2 := (r->>'id')::uuid;
      when 18 then ok := jsonb_typeof(r) = 'array' and jsonb_array_length(r) = 2;
      when 19 then
        ok := array(select jsonb_object_keys(r) order by 1) = array(select unnest(array['id','scope','projectId','title','content','source','createdAt','updatedAt','revision']) order by 1)
              and r->>'title' = 'T' and r->'revision' = '1'::jsonb and r->'projectId' = 'null'::jsonb and r->>'updatedAt' ~ ts_re;
        m1 := (r->>'id')::uuid;
        mem_ok := '{"scope":"personal","projectId":null,"title":"T2","content":"c2","source":"s2"}';
      when 23 then m2 := (r->>'id')::uuid; ok := (r->>'projectId')::uuid = p1;
      when 28 then ok := jsonb_array_length(r) = 1 and (r->0->>'id')::uuid = m1;
      when 29 then ok := jsonb_array_length(r) = 1 and (r->0->>'id')::uuid = m2;
      when 30 then ok := r = '[]'::jsonb;
      when 32 then ok := r->'revision' = '2'::jsonb and r->>'title' = 'T2' and r->>'scope' = 'personal' and (r->>'id')::uuid = m1;
      when 42 then ok := r = '{"deleted":true}'::jsonb;
      when 45 then ok := r = '0'::jsonb;
      when 56 then ok := r = '1'::jsonb;
      when 70 then ok := r = '{"n":6,"leaks":0}'::jsonb;
      else null;
      end case;
    end if;

    if ok then v_pass := v_pass + 1;
    else v_fail := v_fail + 1;
      v_fails := v_fails || format(' [#%s %s: got %s, expected %s, r=%s]', i, v_name, st, v_exp, left(coalesce(r::text,'null'), 120));
    end if;
  end loop;

  raise exception 'G1 PROBES pass=% fail=% ::%', v_pass, v_fail, v_fails;
end
$probe$;
