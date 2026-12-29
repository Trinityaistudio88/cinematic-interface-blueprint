-- TRINITY OMNI G1 — session assurance, expiry and revocation probes (requires migration 0001).
-- Synthetic data only; no auth table is written. Provider session evidence is replaced, inside
-- this transaction only, by a stand-in reading a temporary table. The block ALWAYS ends with an
-- exception, so the stand-in, the synthetic owner, the revocations and audit rows roll back.
-- Result: "G1 SESSION PROBES pass=<n> fail=<n> :: <failures>".
do $probe$
declare
  v_owner uuid := gen_random_uuid(); v_other uuid := gen_random_uuid();
  s_ok uuid := gen_random_uuid(); s_aal1 uuid := gen_random_uuid(); s_nofactor uuid := gen_random_uuid();
  s_old uuid := gen_random_uuid(); s_dead uuid := gen_random_uuid(); s_acct uuid := gen_random_uuid();
  s_mail uuid := gen_random_uuid(); s_other uuid := gen_random_uuid(); s_future uuid := gen_random_uuid();
  s_new uuid := gen_random_uuid(); s_new2 uuid := gen_random_uuid(); s_aal3 uuid := gen_random_uuid();
  v_t bigint := floor(extract(epoch from statement_timestamp()))::bigint;
  v_mail text := 'synthetic-owner@example.invalid';
  v_pass int := 0; v_fail int := 0; v_fails text := '';
  i int; v_name text; v_who text; v_op text; v_pl jsonb; v_exp text;
  v_sid uuid; v_patch jsonb; v_drop text; v_claims jsonb;
  r jsonb; st text; ok boolean;
begin
  insert into omni_private.owner_members (user_id, email) values (v_owner, v_mail);
  create temp table omni_probe_sessions (session_id uuid primary key, user_id uuid not null,
    created_at timestamptz, not_after timestamptz, aal text, verified_factors integer,
    account_ok boolean, email text) on commit drop;
  execute $shim$
    create or replace function omni_private.session_evidence(p_session uuid, p_user uuid)
    returns table (created_at timestamptz, not_after timestamptz, aal text,
                   verified_factors integer, account_ok boolean, email text)
    language plpgsql stable security definer set search_path = '' as $f$
    begin
      return query select s.created_at, s.not_after, s.aal, s.verified_factors, s.account_ok, s.email
        from pg_temp.omni_probe_sessions s where s.session_id = p_session and s.user_id = p_user;
    end $f$
  $shim$;
  insert into omni_probe_sessions values
    (s_ok,       v_owner, statement_timestamp() - interval '5 minutes', null, 'aal2', 1, true,  v_mail),
    (s_aal3,     v_owner, statement_timestamp() - interval '5 minutes', statement_timestamp() + interval '10 minutes', 'aal3', 2, true, v_mail),
    (s_aal1,     v_owner, statement_timestamp() - interval '5 minutes', null, 'aal1', 1, true,  v_mail),
    (s_nofactor, v_owner, statement_timestamp() - interval '5 minutes', null, 'aal2', 0, true,  v_mail),
    (s_old,      v_owner, statement_timestamp() - interval '1 hour 1 second', null, 'aal2', 1, true, v_mail),
    (s_dead,     v_owner, statement_timestamp() - interval '5 minutes', statement_timestamp() - interval '1 second', 'aal2', 1, true, v_mail),
    (s_acct,     v_owner, statement_timestamp() - interval '5 minutes', null, 'aal2', 1, false, v_mail),
    (s_mail,     v_owner, statement_timestamp() - interval '5 minutes', null, 'aal2', 1, true,  'changed@example.invalid'),
    (s_future,   v_owner, statement_timestamp() + interval '5 minutes', null, 'aal2', 1, true,  v_mail),
    (s_other,    v_other, statement_timestamp() - interval '5 minutes', null, 'aal2', 1, true,  'other@example.invalid');

  for i in 1..46 loop
    v_who := 'owner'; v_exp := 'PT403'; v_pl := '{}'::jsonb; v_op := 'session_status'; v_name := null;
    v_sid := s_ok; v_patch := '{}'::jsonb; v_drop := null;
    case i
    when 1 then v_name := 'assured owner session accepted'; v_exp := 'OK';
    when 2 then v_name := 'assured owner can list'; v_op := 'list_projects'; v_exp := 'OK';
    when 3 then v_name := 'aal3 session accepted, expiry capped by not_after'; v_sid := s_aal3; v_patch := '{"aal":"aal3"}'; v_exp := 'OK';
    when 4 then v_name := 'token without session_id'; v_drop := 'session_id';
    when 5 then v_name := 'token without aal'; v_drop := 'aal';
    when 6 then v_name := 'token aal1'; v_patch := '{"aal":"aal1"}';
    when 7 then v_name := 'token claims aal2 but session is aal1'; v_sid := s_aal1;
    when 8 then v_name := 'no verified second factor'; v_sid := s_nofactor;
    when 9 then v_name := 'session older than one hour'; v_sid := s_old;
    when 10 then v_name := 'provider session past not_after'; v_sid := s_dead;
    when 11 then v_name := 'account unconfirmed, banned or deleted'; v_sid := s_acct;
    when 12 then v_name := 'account email differs from membership'; v_sid := s_mail;
    when 13 then v_name := 'session created in the future'; v_sid := s_future;
    when 14 then v_name := 'unknown session id'; v_sid := gen_random_uuid();
    when 15 then v_name := 'session of another user'; v_sid := s_other;
    when 16 then v_name := 'malformed session id'; v_patch := '{"session_id":"not-a-uuid"}';
    when 17 then v_name := 'expired token'; v_patch := jsonb_build_object('iat', v_t - 600, 'exp', v_t - 1);
    when 18 then v_name := 'token issued over an hour ago'; v_patch := jsonb_build_object('iat', v_t - 3600, 'exp', v_t + 60);
    when 19 then v_name := 'token lifetime over an hour'; v_patch := jsonb_build_object('iat', v_t - 10, 'exp', v_t + 3600);
    when 20 then v_name := 'token issued in the future'; v_patch := jsonb_build_object('iat', v_t + 120, 'exp', v_t + 600);
    when 21 then v_name := 'iat is not a number'; v_patch := '{"iat":"now"}';
    when 22 then v_name := 'token without exp'; v_drop := 'exp';
    when 23 then v_name := 'is_anonymous claim missing'; v_drop := 'is_anonymous';
    when 24 then v_name := 'is_anonymous true'; v_patch := '{"is_anonymous":true}';
    when 25 then v_name := 'claims sub differs from request subject'; v_patch := jsonb_build_object('sub', v_other);
    when 26 then v_name := 'non-member with fully assured session'; v_who := 'other'; v_sid := s_other;
    when 27 then v_name := 'anon role cannot execute'; v_who := 'anon'; v_exp := '42501';
    when 28 then v_name := 'aal1 owner direct read sees nothing'; v_patch := '{"aal":"aal1"}';
      v_op := 'sel:select to_jsonb(count(*)) from omni_private.projects'; v_exp := 'OK';
    when 29 then v_name := 'aal1 owner cannot use mutation helper'; v_patch := '{"aal":"aal1"}';
      v_op := 'sql:select omni_private.create_project(''X'','''',''general'')';
    when 30 then v_name := 'owner cannot read revocations'; v_op := 'sel:select to_jsonb(count(*)) from omni_private.session_revocations'; v_exp := '42501';
    when 31 then v_name := 'owner cannot write revocations';
      v_op := format('sql:insert into omni_private.session_revocations(owner_id,reason) values (%L,''admin'')', v_owner); v_exp := '42501';
    when 32 then v_name := 'owner cannot call session evidence';
      v_op := format('sql:select * from omni_private.session_evidence(%L,%L)', s_ok, v_owner); v_exp := '42501';
    when 33 then v_name := 'session_status rejects unknown key'; v_pl := '{"x":1}'; v_exp := 'PT400';
    when 34 then v_name := 'revoke_sessions rejects unknown key'; v_op := 'revoke_sessions'; v_pl := '{"sessionId":"x"}'; v_exp := 'PT400';
    when 35 then v_name := 'aal1 owner cannot revoke'; v_op := 'revoke_sessions'; v_patch := '{"aal":"aal1"}';
    when 36 then v_name := 'owner creates a project before revocation'; v_op := 'create_project';
      v_pl := '{"name":"Session probe","summary":"","kind":"general"}'; v_exp := 'OK';
    when 37 then v_name := 'owner revokes all sessions'; v_op := 'revoke_sessions'; v_exp := 'OK';
    when 38 then v_name := 'revoked session refused immediately'; v_op := 'list_projects';
    when 39 then v_name := 'revoked session direct read sees nothing';
      v_op := 'sel:select to_jsonb(count(*)) from omni_private.projects'; v_exp := 'OK';
    when 40 then v_name := 'other pre-revocation session also refused'; v_sid := s_aal3; v_patch := '{"aal":"aal3"}';
    when 41 then
      v_name := 'session created after revocation accepted'; v_op := 'list_projects'; v_exp := 'OK';
      insert into omni_probe_sessions values (s_new, v_owner, clock_timestamp(), null, 'aal2', 1, true, v_mail),
                                             (s_new2, v_owner, clock_timestamp(), null, 'aal2', 1, true, v_mail);
      v_sid := s_new;
    when 42 then
      v_name := 'administrator revokes one session only'; v_sid := s_new; v_op := 'list_projects';
      insert into omni_private.session_revocations (owner_id, session_id, reason) values (v_owner, s_new, 'admin');
    when 43 then v_name := 'sibling session unaffected by single revocation'; v_sid := s_new2; v_op := 'list_projects'; v_exp := 'OK';
    when 44 then v_name := 'revocation ledger immutable and back-dating ignored'; v_who := 'admin'; v_exp := 'OK';
      v_op := 'sel:select to_jsonb(true)';
    when 45 then v_name := 'audit has one revocation event without session or token data'; v_who := 'admin'; v_exp := 'OK';
      v_op := 'sel:select jsonb_build_object(''n'', count(*) filter (where operation = ''revoke_sessions'' and entity_type = ''session'' and details = ''{}''::jsonb), ''total'', count(*)) from omni_private.audit_events';
    when 46 then
      v_name := 'evidence lookup failure denies (fail closed)'; v_sid := s_new2; v_op := 'list_projects';
      execute $shim$
        create or replace function omni_private.session_evidence(p_session uuid, p_user uuid)
        returns table (created_at timestamptz, not_after timestamptz, aal text,
                       verified_factors integer, account_ok boolean, email text)
        language plpgsql stable security definer set search_path = '' as $f$
        begin raise exception 'auth catalog unavailable'; end $f$
      $shim$;
    end case;

    if v_who = 'anon' then
      perform set_config('request.jwt.claims', '{"role":"anon"}', true);
      perform set_config('request.jwt.claim.sub', '', true);
      perform set_config('request.jwt.claim.role', 'anon', true);
      execute 'set local role anon';
    elsif v_who in ('owner','other') then
      v_claims := jsonb_build_object('sub', case when v_who = 'other' then v_other else v_owner end,
        'role', 'authenticated', 'is_anonymous', false, 'aal', 'aal2', 'session_id', v_sid,
        'iat', v_t - 10, 'exp', v_t + 3000) || v_patch;
      if v_drop is not null then v_claims := v_claims - v_drop; end if;
      perform set_config('request.jwt.claims', v_claims::text, true);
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
      when 1 then ok := array(select jsonb_object_keys(r) order by 1) = array['active','expiresAt']
                    and r->'active' = 'true'::jsonb and r->>'expiresAt' ~ '^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$'
                    and (r->>'expiresAt')::timestamptz > statement_timestamp()
                    and (r->>'expiresAt')::timestamptz <= statement_timestamp() + interval '1 hour';
      when 2 then ok := r = '[]'::jsonb;
      when 3 then ok := (r->>'expiresAt')::timestamptz <= statement_timestamp() + interval '10 minutes 1 second';
      when 28 then ok := r = '0'::jsonb;
      when 37 then ok := r = '{"revoked":true}'::jsonb;
      when 39 then ok := r = '0'::jsonb;
      when 41 then ok := jsonb_array_length(r) = 1;
      when 44 then
        declare n int := 0; e text; q text;
        begin
          foreach q in array array[
            'update omni_private.session_revocations set revoked_at = now() - interval ''1 day''',
            'delete from omni_private.session_revocations where true',
            'truncate omni_private.session_revocations'] loop
            begin execute q; exception when others then e := sqlstate; if e = '42501' then n := n + 1; end if; end;
          end loop;
          insert into omni_private.session_revocations (owner_id, reason, revoked_at) values (v_owner, 'admin', now() - interval '1 day');
          ok := n = 3 and not exists (select 1 from omni_private.session_revocations where revoked_at < statement_timestamp());
        end;
      when 45 then ok := r = '{"n":1,"total":2}'::jsonb;
      else null;
      end case;
    end if;

    if ok then v_pass := v_pass + 1;
    else v_fail := v_fail + 1;
      v_fails := v_fails || format(' [#%s %s: got %s, expected %s, r=%s]', i, v_name, st, v_exp, left(coalesce(r::text,'null'), 120));
    end if;
  end loop;

  raise exception 'G1 SESSION PROBES pass=% fail=% ::%', v_pass, v_fail, v_fails;
end
$probe$;
