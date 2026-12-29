# G1 commissioning — private TRINITY OMNI

## Status

**Partially commissioned; NOT G1 complete.** The dedicated managed database and RPC are applied and SQL security probes passed. No owner account exists, no live owner login has been performed, and the candidate server boundary is not integrated or verified here. G0 UI is unchanged and remains unlocked. Nothing was published or merged; no provider actions or automatic spending were performed.

This is the Cinematic Interface Blueprint / private TRINITY OMNI project, not TELESHOP, TRIAPP or a commercial multi-tenant application.

## Project and source identification

- Lovable project: `7ef52f1c-4955-4241-9afc-0ccc94ce85cf`.
- Actual preview HTTPS origin: `https://id-preview--7ef52f1c-4955-4241-9afc-0ccc94ce85cf.lovable.app`.
- Published and primary origins: absent, verified with project URL tool. No production origin is configured.
- Database: this project's active, dedicated Lovable Cloud managed database, PostgreSQL 17.12, Tiny instance. The session tools and generated project configuration identify the same instance. No public/private application tables or public functions existed before G1; migration history inspection was consistent and empty.
- G0 base exists locally: `5e3cfda7eb1534036394075ef7acaae4cacdc45b`.
- Candidate supplied by owner: PR #2, `7b8d94971b48d4d43471f0097ed2b753417ff2c6`. That object is absent locally; remote PR contents were not inspected, fetched, merged or overwritten. The current client still reports unavailable services. No second auth stack or application integration was created.
- Managed Cloud setup commit preceding G1: `097aabe53f58bf12701ade92dea6b28e4c87eb9e`.
- Applied migration/evidence commit: `c2f1ffd5fe6fa75e4a75a5e209fbc8e2d886809f`.
- The final documentation/test follow-up commit is reported in the commissioning reply; obtain it with `git log -1` when reviewing this document. A commit cannot contain its own SHA.

## Versioned migration and database evidence

Applied unchanged through Lovable's migration tool:

`drizzle/migrations/0000_omni_g1_secure_persistence.sql`

SHA-256: `565fb45a51381a2ff3675d464ddc903c45358850c03b11c74140224458e9f1a1`.

Managed journal and snapshot: `drizzle/migrations/meta/_journal.json`, `drizzle/migrations/meta/0000_snapshot.json`. Generated API types changed automatically; no handwritten application UI files changed. Never rewrite an applied migration; future fixes require additive migrations.

Actual catalog verification: **5 tables, all 5 with RLS; 32 table constraints; 13 indexes; 2 SELECT policies; 6 enabled integrity triggers; 21 private functions and one public scalar JSONB RPC.**

| Private table | Fields and integrity | Client grants/policy |
|---|---|---|
| `omni_private.owner_members` | Immutable `user_id` and `granted_at`; email, revoked_at; Auth UUID FK; unique partial index permits one active owner | No client grants, no policies; admin-controlled only |
| `omni_private.projects` | UUID, owner_id, name, summary, kind, created_at; owner membership FK; unique `(owner_id,id)`; enum/length/trim checks; immutable identity/owner/time | Authenticated SELECT only; owner_id = auth.uid AND active owner membership |
| `omni_private.memory` | UUID, owner_id, scope, project_id, title, content, source, revision, created_at, updated_at; composite owner/project FK; scope iff project_id constraint; length/trim/enum checks; revision positive int; insert revision 1, update +1; owner/project/id/time immutable | Authenticated SELECT only; same owner policy; no direct mutations |
| `omni_private.audit_events` | UUID, time, owner/actor UUIDs, operation, entity type/id, project_id, revision, details object; no memory text; update/delete/truncate blocked by triggers, even for privileged DML | No client grants or policies; private audit helper only |
| `omni_private.credential_refs` | UUID, owner/project, provider, label, secret_name, status, approval_scope, allowed_capabilities, revision/times; composite FK; unique owner/project/name; validated name; version/identity guard | No client grants or policies; metadata only, no vault operations exposed |

Indexes cover owner/time, owner/project, entity lookup and foreign keys. Audit IDs deliberately remain after memory deletion; audit is not cascaded. Database administrators can inherently alter/drop triggers: append-only guarantees apply to DML, not a superuser who changes the schema.

`public.omni_g1(text,jsonb)` is SECURITY INVOKER, `RETURNS jsonb`, not SETOF. Catalog confirms authenticated EXECUTE true and anon, PUBLIC and service_role EXECUTE false. Table grants are postgres-only except authenticated SELECT on projects/memory; no authenticated INSERT/UPDATE/DELETE. All private functions have fixed empty search_path. Narrow SECURITY DEFINER mutation helpers re-check actual auth.uid(), authenticated role, non-anonymous flag and active admin-controlled membership, filter by owner and write audit atomically. Helper `audit` and trigger functions have no client execute grants. Private schema is not intended as a PostgREST exposed schema; the HTTP exposure check remains blocked below.

Private functions: `tg_audit_immutable`, `tg_owner_member_guard`, `tg_project_guard`, `tg_versioned_guard`, `is_owner`, `require_owner`, `bad_request`, `assert_keys`, `req_text`, `req_enum`, `opt_uuid`, `req_revision`, `parse_memory_input`, `fmt_ts`, `project_json`, `memory_json`, `audit`, `create_project`, `create_memory`, `update_memory`, `delete_memory`. All signatures and exact constraints/grants are preserved in the versioned migration, not duplicated as another schema definition.

## Exact RPC contract

One public RPC: POST `/rest/v1/rpc/omni_g1`, body `{operation,payload}`. Authorization happens before operation/payload inspection. Unknown or missing operation/keys and wrong JSON types, including nested data, are rejected. No owner field is accepted.

| Operation | Exact payload | Direct JSON result |
|---|---|---|
| list_projects | `{}` | ProjectRow[] |
| create_project | `{name,summary,kind}` | ProjectRow |
| list_memory | `{projectId: UUID or null}` | MemoryRow[]; exact project ID, null excludes all project-bound rows |
| create_memory | MemoryInput | MemoryRow |
| update_memory | `{id,revision,data:MemoryInput}` | MemoryRow; revision increases exactly once |
| delete_memory | `{id,revision,projectId}` | `{deleted:true}` |

ProjectRow exact keys: `id,name,summary,kind,createdAt`. Kind: software, assistant, commerce, creative, general. Name trimmed 1–160; summary string <=4000 (not automatically trimmed).

MemoryInput exact keys: `scope,projectId,title,content,source`. Scope exactly global/personal/project; project iff projectId non-null. Title trimmed 1–160; content trimmed 1–20000; source trimmed 1–300. MemoryRow adds only `id,createdAt,updatedAt,revision`. Server assigns UUID, owner, UTC ISO-offset timestamps and integer revision 1..2147483647. Project cannot move or detach on update. No-match and stale-revision errors share PT409 with generic details. Active non-owner/anonymous-flag sessions receive PT403. Payload failures PT400. Anonymous role has no EXECUTE grant (PostgREST may return 401 for unauthenticated permission denial).

Results are capped at 500 without silent truncation: writes reject at capacity with PT409; lists explicitly fail with PT500 if administrative imports created more than 500 matching rows. Null-project global/personal memory share one 500-row bucket. Owner advisory transaction lock serializes capacity-checked creates; revision-qualified updates prevent concurrent stale overwrites. HTTP envelope/type rejection is managed by PostgREST and remains unverified over HTTP.

## Tests and review

- `docs/evidence/g1/omni_g1_probes.sql`: **72 passed, 0 failed** on the actual managed database. Synthetic UUIDs/membership, no Auth users created; role/JWT claims simulated inside the privileged test transaction. Covers anon/other/owner/revoked cases, exact DTO shapes, timestamps, scope isolation, stale revisions, cross-project moves/deletes, malformed/nested input, direct table writes, helper authorization, composite FK, immutable audit/identity/version and no raw memory in audit.
- `docs/evidence/g1/omni_g1_limits.sql`: **13 passed, 0 failed**. Covers 500-row lists/capacity, oversized and wrong-type inputs, revision bounds, over-capacity failure without truncation, rejected mutations adding no audit events.
- Both scripts end with a deliberate P0001 exception containing counts: this is intentional rollback, not a successful persistent seed. Follow-up reads confirmed **zero rows in all five tables**. No fabricated production account or credentials were created.
- Basic security scan: no issues found; not proof of complete security. Deep scan completed against saved commit c2f1ffd: current code-security and MCP scans reported no findings. The supply-chain result was marked stale, so this is not a fresh dependency-security certification.
- Direct managed HTTPS checks: **0 verified, 6 blocked/unverified**. Auth settings, anonymous RPC read/mutation, public-table absence and private-schema exposure checks all returned a non-JSON 403 before expected JSON responses. Cause cannot be confirmed from this environment; do not treat these as successful PostgREST security tests. No authenticated owner/other-user HTTP probe or live login occurred.
- Browser: G0 home HTTP 200, hydration, existing introductory text, no app lock, no page errors. No handwritten UI differences from G0 in components/features/routes/lib/styles/public. Not a fresh all-85-screen certification.
- Existing test suite: 38 passed, 0 failed across 6 files (`bun run test --maxWorkers=2`). Latest managed build check was OK; final documentation-only follow-up rechecked before closing.

## Owner provisioning — secure editor required

Auth account query returned **0 accounts / 0 confirmed accounts**. No active owner membership exists. The owner confirmed `daniela@trinityai.studio` as the invitation address on 2026-12-29. Do NOT set an invented owner UUID, use a shared password, insert/update auth.users manually or enable an app lock.

Email/password sign-in was enabled through managed auth configuration on 2026-12-29 to support the documented invitation flow. Public signup and anonymous sign-in remain disabled; email confirmation remains on. Lovable documentation says the classic **More → Users → Add user → Send invitation** flow requires a published project. This project remains unpublished by explicit instruction, so no invitation was sent and no publish was performed. Use the secure **Create new user** admin editor if available without publishing, entering credentials only there and never in chat or docs; otherwise owner provisioning remains pending. The invitation/recovery acceptance destination must be checked against the candidate, whose integration is not authorized here. Have the owner finish confirmation and a real authenticated login. Read back the actual confirmed Auth UUID and email. Only then may a privileged commissioning action add owner_members from that verified account, and save OMNI_OWNER_ID/OMNI_OWNER_EMAIL using managed server configuration. Membership must remain unmodifiable by clients. Do not auto-grant by an email string or user-editable metadata.

The auth configuration tool successfully set `disable_signup=true` and `external_anonymous_users_enabled=false`. Email/password sign-in was subsequently enabled for owner provisioning; the tool reports that signup restrictions, anonymous access and email confirmation are left unchanged. Default email confirmation was not changed and auto-confirm was not enabled. Independent auth HTTP settings read is blocked; no password or social-provider changes were made in this task.

## Server configuration and compatibility

Managed server secrets successfully created:

- `OMNI_SUPABASE_URL`: actual managed Cloud custom HTTPS base URL from the project-info tool, not a fabricated conventional project URL.
- `OMNI_SUPABASE_PUBLISHABLE_KEY`: verified modern `sb_publishable_` key; value never recorded here.
- `OMNI_APP_ORIGIN`: exact preview origin above, **preview only**, not a production origin or localhost.

Held/unset: `OMNI_OWNER_ID`, `OMNI_OWNER_EMAIL` (owner verification pending). `OMNI_PREVIEW_MODE` is not in managed secret inventory; none was set. Production configuration and absence of preview mode in a future deployment still require verification.

Managed stack variables found in generated setup: `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, project-ID variants. The VITE values are managed public connectivity metadata, not private credentials. Candidate uses the OMNI names; aliases were explicitly stored above, not changed in source. Generated privileged client also expects `SUPABASE_SERVICE_ROLE_KEY`; it was neither used nor accessed for commissioning or normal persistence, and must not replace caller authorization. No VITE-prefixed owner/session/private secret was added. Secret creation confirms storage, not candidate runtime consumption or live login.

## Remaining blockers and completion gates

1. Secure owner provisioning, confirmation, authenticated login, verified immutable UUID; protected membership insertion; verified OMNI_OWNER_ID/OMNI_OWNER_EMAIL.
2. Review candidate PR without merging; verify custom Cloud URL compatibility, caller bearer forwarding, exact RPC JSON/error contract, CSRF/origin boundary and auth/session configuration. No app lock until owner access is verified.
3. Repeat direct PostgREST probes with real confirmed owner/non-owner and anonymous requests from an environment that receives actual JSON; verify private schema exposure, envelope rejection, conflicts and atomic audit. Concurrent revisions/capacity tests were not multi-session load-tested.
4. **One-hour maximum sessions, server-side MFA challenge/AAL enforcement and immediate session/device revocation are NOT implemented/verified.** Official Cloud docs expose no classic-account session-lifetime control and do not document Cloud MFA setup. Require candidate-side enforceable session age and current revocation validation, enroll/test MFA, test token refresh and emergency logout; no second auth stack. Membership revocation was proven immediate for this RPC in SQL only, not every future server action.
5. Credential vault operations/approval enforcement, secure secret-name allowlists, grant/revoke/rotation procedures, gateway routing and spending controls remain unimplemented. Metadata does not grant permission to use a secret; Lovable Secrets remains source of truth. No real keys accessed or rotated.
6. Backup/restore retention and restore drill, disaster recovery and audit retention procedures remain unverified. Use Lovable database export/settings and an isolated restore exercise; no production dump or destructive test.
7. Persistent conversations, artifacts, missions, agents, skills and plugins are not part of this migration. Current session-only UI is deliberately unchanged. Add future versioned tables with explicit owner/project authorization and audit only when commissioned.
8. Code-security review completed with no findings; supply-chain result was stale. Maintain G0 preview availability and unpublished state throughout commissioning.

## Session assurance (2026-12-29)

Second-factor sign-in, the one-hour rule and revocation are implemented in the server boundary behind the inactive gate; the matching database migration 0001 is proposed and **not applied**. Until it is applied the database does not know `session_status`, so an activated boundary would refuse every owner request (fail closed). Details, rehearsal evidence and the approval steps: [G1 session assurance](G1_SESSION_ASSURANCE.md).
