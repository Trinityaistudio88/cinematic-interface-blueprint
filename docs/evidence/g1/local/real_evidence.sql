-- LOCAL DISPOSABLE DATABASE ONLY: exercises the REAL omni_private.session_evidence() against the
-- stand-in auth tables (the managed catalog cannot be written by policy). Rolls back.
do $probe$
declare
  u uuid := gen_random_uuid(); s uuid := gen_random_uuid(); t bigint := floor(extract(epoch from statement_timestamp()))::bigint;
  v_pass int := 0; v_fail int := 0; i int; st text; v_exp text; r jsonb;
begin
  insert into auth.users (id, email, email_confirmed_at) values (u, 'Local-Owner@Example.Invalid', now());
  insert into omni_private.owner_members (user_id, email) values (u, 'local-owner@example.invalid');
  insert into auth.sessions (id, user_id, created_at, aal) values (s, u, statement_timestamp() - interval '2 minutes', 'aal1');
  for i in 1..9 loop
    v_exp := 'PT403';
    case i
    when 1 then null;                                                              -- aal1, no factor
    when 2 then update auth.sessions set aal = 'aal2' where id = s;                -- aal2 but no factor
    when 3 then insert into auth.mfa_factors values (gen_random_uuid(), u, 'unverified');
    when 4 then insert into auth.mfa_factors values (gen_random_uuid(), u, 'verified'); v_exp := 'OK';
    when 5 then update auth.users set banned_until = now() + interval '1 day' where id = u;
    when 6 then update auth.users set banned_until = null, email_confirmed_at = null where id = u;
    when 7 then update auth.users set email_confirmed_at = now(), deleted_at = now() where id = u;
    when 8 then update auth.users set deleted_at = null where id = u; v_exp := 'OK';
    when 9 then delete from auth.sessions where id = s;                            -- provider sign-out removes the row
    end case;
    perform set_config('request.jwt.claims', jsonb_build_object('sub', u, 'role', 'authenticated', 'is_anonymous', false,
      'aal', 'aal2', 'session_id', s, 'iat', t - 10, 'exp', t + 3000)::text, true);
    perform set_config('request.jwt.claim.sub', u::text, true);
    perform set_config('request.jwt.claim.role', 'authenticated', true);
    execute 'set local role authenticated';
    begin r := public.omni_g1('session_status', '{}'); st := 'OK'; exception when others then st := sqlstate; end;
    execute 'reset role';
    if st = v_exp then v_pass := v_pass + 1; else v_fail := v_fail + 1; raise notice 'case % got % expected %', i, st, v_exp; end if;
  end loop;
  raise exception 'G1 LOCAL REAL-EVIDENCE PROBES pass=% fail=%', v_pass, v_fail;
end $probe$;
