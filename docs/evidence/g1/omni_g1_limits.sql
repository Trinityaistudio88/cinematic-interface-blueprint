-- Synthetic rollback-only capacity and malformed input probes.
DO $probe$
DECLARE
 u uuid:=gen_random_uuid(); pid uuid; r jsonb; s text; passed int:=0; failed int:=0; i int; op text; p jsonb; expected text;
BEGIN
 insert into omni_private.owner_members(user_id,email) values(u,'capacity@example.invalid');
 insert into omni_private.projects(owner_id,name,summary,kind) select u,'P'||g,'','general' from generate_series(1,500) g;
 select id into pid from omni_private.projects where owner_id=u limit 1;
 insert into omni_private.memory(owner_id,scope,title,content,source) select u,'global','T'||g,'c','s' from generate_series(1,500) g;
 perform set_config('request.jwt.claims',jsonb_build_object('sub',u,'role','authenticated','is_anonymous',false)::text,true);
 perform set_config('request.jwt.claim.sub',u::text,true);
 perform set_config('request.jwt.claim.role','authenticated',true);
 FOR i IN 1..12 LOOP
  op:='create_memory'; p:='{"scope":"global","projectId":null,"title":"T","content":"c","source":"s"}'; expected:='PT400';
  CASE i
  WHEN 1 THEN op:='list_projects';p:='{}';expected:='OK';
  WHEN 2 THEN op:='list_memory';p:='{"projectId":null}';expected:='OK';
  WHEN 3 THEN op:='create_project';p:='{"name":"full","summary":"","kind":"general"}';expected:='PT409';
  WHEN 4 THEN expected:='PT409';
  WHEN 5 THEN p:=p||'{"source":true}';
  WHEN 6 THEN p:=p||'{"content":{"x":1}}';
  WHEN 7 THEN p:=p||'{"title":" \t\n "}';
  WHEN 8 THEN p:=p||jsonb_build_object('source',repeat('x',301));
  WHEN 9 THEN op:='update_memory';p:=jsonb_build_object('id',gen_random_uuid(),'revision',2147483648,'data',p);
  WHEN 10 THEN op:='update_memory';p:=jsonb_build_object('id',gen_random_uuid(),'revision',0,'data',p);
  WHEN 11 THEN
   insert into omni_private.projects(owner_id,name,summary,kind) values(u,'overflow','','general');
   op:='list_projects';p:='{}';expected:='PT500';
  WHEN 12 THEN
   insert into omni_private.memory(owner_id,scope,title,content,source) values(u,'global','overflow','c','s');
   op:='list_memory';p:='{"projectId":null}';expected:='PT500';
  END CASE;
  EXECUTE 'set local role authenticated';
  BEGIN r:=public.omni_g1(op,p);s:='OK'; EXCEPTION WHEN OTHERS THEN s:=SQLSTATE;END;
  EXECUTE 'reset role';
  IF s=expected AND (i NOT IN(1,2) OR jsonb_array_length(r)=500) THEN passed:=passed+1;ELSE failed:=failed+1;END IF;
 END LOOP;
 IF (select count(*) from omni_private.audit_events where owner_id=u)=0 THEN passed:=passed+1;ELSE failed:=failed+1;END IF;
 RAISE EXCEPTION 'G1 LIMIT PROBES pass=% fail=%',passed,failed;
END $probe$;
