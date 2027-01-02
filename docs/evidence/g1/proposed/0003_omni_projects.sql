-- =====================================================================
-- TRINITY OMNI — edit and delete projects (PROPOSED)
-- Additive only. Requires 0000 and 0001. Does not alter omni_g1.
-- A project that still holds memory or conversations cannot be deleted,
-- so no record is ever removed as a side effect.
-- =====================================================================

-- Widen (never narrow) the audit vocabulary.
alter table omni_private.audit_events
  add constraint audit_events_operation_v3_check check (operation in
    ('create_project','update_project','delete_project','create_memory','update_memory','delete_memory','revoke_sessions'));
alter table omni_private.audit_events drop constraint audit_events_operation_v2_check;

create function omni_private.project_admin(operation text, payload jsonb) returns jsonb
language plpgsql volatile security definer set search_path = '' as $fn$
declare
  v_uid  uuid := omni_private.require_owner();
  v_id   uuid;
  v_new  jsonb;
  v_old  jsonb;
  v_row  omni_private.projects;
begin
  case operation
  when 'update' then
    perform omni_private.assert_keys(payload, array['id','expected','data'], 'payload');
    v_id  := omni_private.opt_uuid(payload, 'id', false);
    v_new := payload -> 'data';
    v_old := payload -> 'expected';
    perform omni_private.assert_keys(v_new, array['name','summary','kind'], 'data');
    perform omni_private.assert_keys(v_old, array['name','summary','kind'], 'expected');
    if (v_new ->> 'kind') is null
       or (v_new ->> 'kind') not in ('software','assistant','commerce','creative','general') then
      perform omni_private.bad_request('Unknown project kind.');
    end if;
    -- Compare and set: an edit made from a stale screen changes nothing.
    update omni_private.projects
       set name    = omni_private.req_text(v_new, 'name', 1, 160, true),
           summary = omni_private.req_text(v_new, 'summary', 0, 4000, true),
           kind    = v_new ->> 'kind'
     where id = v_id and owner_id = v_uid
       and name = v_old ->> 'name' and summary = v_old ->> 'summary' and kind = v_old ->> 'kind'
    returning * into v_row;
    if not found then
      raise sqlstate 'PT409' using message = 'Conflict', detail = 'The request does not match the current state.';
    end if;
    perform omni_private.audit(v_uid, 'update_project', 'project', v_id, v_id, null, '{}'::jsonb);
    return omni_private.project_json(v_row);

  when 'delete' then
    perform omni_private.assert_keys(payload, array['id'], 'payload');
    v_id := omni_private.opt_uuid(payload, 'id', false);
    begin
      delete from omni_private.projects where id = v_id and owner_id = v_uid;
    exception when foreign_key_violation then
      raise sqlstate 'PT409' using message = 'Conflict', detail = 'The project still holds records.';
    end;
    if not found then
      raise sqlstate 'PT409' using message = 'Conflict', detail = 'The request does not match the current state.';
    end if;
    perform omni_private.audit(v_uid, 'delete_project', 'project', v_id, v_id, null, '{}'::jsonb);
    return jsonb_build_object('deleted', true);

  else
    perform omni_private.bad_request('Unknown operation.');
  end case;
  return null;
end $fn$;

create function public.omni_project(operation text, payload jsonb) returns jsonb
language sql volatile security invoker set search_path = '' as $fn$
  select omni_private.project_admin(operation, payload);
$fn$;

revoke all on function omni_private.project_admin(text, jsonb), public.omni_project(text, jsonb)
  from public, anon, authenticated, service_role;
grant execute on function omni_private.project_admin(text, jsonb), public.omni_project(text, jsonb) to authenticated;
