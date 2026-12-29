# G1 — Lovable-managed owner identity and persistence commissioning

> Historical candidate specification. The database migration has since been applied; see [current commissioning evidence](G1_COMMISSIONING.md). Owner access remains inactive until complete live testing and security acceptance. Set OMNI_OWNER_ACCESS_ENABLED only after that acceptance.
Date: 2026-12-28. This is a commissioning specification, **not an applied migration**. No live project, credential, database row or deployment has been changed. GitHub contains the candidate application adapter, contract and tests. The connected Lovable project must provision the authoritative backend; do not create another independent database or reuse TRIAPP's production project.

## 1. Owner identity and environment

In the **existing OMNI Lovable project**, identify its actual backend project, project ID and deployment origin. Confirm it is independent of TRIAPP, TELESHOP and the commercial licensing platform. Use Lovable's database/configuration and Secrets UI (per AGENTS.md). Create/pre-provision exactly the authorized owner account, confirm its email, disable public registration and anonymous sign-in. Confirm Daniela's owner email in the secure editor; the configured immutable Auth user UUID is authoritative. Do not infer it from other projects. Use a strong unique password and provider-side rate limiting. Configure MFA and session revocation before production release; the candidate password flow currently supports only short-lived access tokens and does not yet implement MFA challenge or refresh. Do not enable production access until those have been tested.

Set the following **server environment** values, never VITE-prefixed or committed:
- OMNI_APP_ORIGIN — exact HTTPS deployment origin, no path.
- OMNI_SUPABASE_URL — exact HTTPS project URL under supabase.co.
- OMNI_SUPABASE_PUBLISHABLE_KEY — the project's modern sb_publishable_ key, NOT a service role/secret.
- OMNI_OWNER_ID — the immutable Auth UUID of the pre-provisioned owner.
- OMNI_OWNER_EMAIL — confirmed owner email.
- OMNI_PREVIEW_MODE — only for local isolated UI QA; set to 1 on loopback; unset in production.

The server rejects missing/invalid configuration rather than opening private routes. Keep the current deployed main branch while commissioning is incomplete. Do not send any key/password in chat or Git. The candidate uses an HTTPS-only HttpOnly SameSite=Strict __Host cookie and provider user verification on each protected request. Maximum browser cookie lifetime is one hour, no refresh token retained. Configure provider JWT lifetime <= one hour as well. Logout clears the cookie and requests provider logout, but an already issued token can remain valid to its expiry; immediate revocation requires server-side session validation, which must be implemented before production. Implement provider MFA and verified session assurance in the same application boundary, not a second incompatible auth stack.

## 2. Persistence contract — one RPC boundary, real RLS

Implement exactly the versioned application contract in src/lib/contracts/foundation.ts and src/lib/server/foundation.ts. Apply schema changes **through Lovable**, after inspecting existing schema and migrations. No generic arbitrary SQL endpoint. The candidate calls POST /rest/v1/rpc/omni_g1 with {operation, payload}, using the caller's verified JWT and publishable key. Return JSON directly (not wrapped in an array). The RPC must authorize the immutable registered owner UUID on **every** operation, including direct PostgREST calls. Use a private, admin-controlled owner registry; never trust user-editable metadata, request-supplied owner IDs, JWT role alone, or a browser role flag.

Authoritative tables (reuse equivalent existing tables rather than duplicate):
- owner membership: provisioned immutable Auth UUID; no authenticated/anon write or read grants unless strictly needed.
- projects: UUID PK, owner UUID FK, name (1–160), summary (<=4000), kind enum, created_at; owner+id unique key for scoped FKs.
- memory: UUID PK, owner UUID, nullable project UUID, scope enum global/personal/project, title (1–160), content (1–20000), source (1–300), version integer positive, created_at and updated_at. Scope project iff project_id non-null. Composite (owner_id,project_id) foreign key to owner project. Private visibility only; agents have no access. Prevent changing owner/project or silently moving records. Server/database assigns IDs/timestamps/revisions; audit all writes.
- audit events: immutable actor UUID, operation, target ID, timestamp, request ID, result; no raw memory content, credentials or passwords. No direct client writes, updates or deletes. Create transactional audit from trusted database trigger with carefully restricted privileges and fixed search_path; no privileged public function. Include audit read policy and retention.
- Existing conversation/artifact/mission/agent/skill/plugin records must remain session drafts until their own schema, strict validation, explicit scope, policy, CRUD and tests are implemented. Do not store entire opaque browser state in one row or persist demo records.

RLS enabled on every exposed table. Restrict row read/write by both auth.uid() and immutable owner membership, with USING and WITH CHECK on updates. Secure direct Data API exposure as well as RPC. Prefer SECURITY INVOKER, explicitly revoke EXECUTE from PUBLIC and anon, grant only the minimum authenticated access. Use fixed search_path/fully qualified names. If a narrowly scoped trigger definer is necessary, isolate it in non-exposed schema and check caller context. No service-role bypass in application. Do not grant unrestricted schema, table or function access. If direct table grants are necessary for invoker functions, database constraints, RLS, immutable columns and audit triggers must enforce the same invariants for direct callers. Validate all JSON fields and reject extras in SQL too. No unbounded result sets.

### Operation contract

| operation | payload | return |
|---|---|---|
| list_projects | {} | ProjectRow[] |
| create_project | {name,summary,kind} | ProjectRow |
| list_memory | {projectId: UUID or null} | MemoryRow[] for exactly that scope (null excludes project-bound rows) |
| create_memory | MemoryInput | MemoryRow |
| update_memory | {id,revision,data:MemoryInput} | MemoryRow, revision incremented exactly once |
| delete_memory | {id,revision,projectId} | {deleted:true} |

ProjectRow: id, name, summary, kind, createdAt ISO timestamp. MemoryRow: id, projectId, scope, title, content, source, createdAt, updatedAt, revision (positive integer). Exact camelCase JSON keys. Reject unknown operations and malformed payloads, including extra/owner fields. Derive owner only from auth.uid(). Return 403 for unauthorized/cross-scope request and 409 for stale revision, missing or conflicting record (no disclosure of other records). For updates/deletes use atomic WHERE owner_id AND id AND exact project scope AND revision; reject no-match. Audit in the same transaction. Enforce bounded results; add cursor-based pagination and idempotent create requests before production scale. Current adapter supports up to 500 returned rows and fails closed instead of silently accepting malformed output. Do not create/return demo fixture data as real data.

## 3. Credential vault and approvals

Use Lovable-managed Secrets for provider keys; no browser key entry, raw secret retrieval, or app table plaintext secrets. Rotate any historically exposed provider secret before use. Commission opaque secret reference registry with owner/purpose/provider/scope, version, last rotation and revocation status only. Restrict service access by explicit capabilities; require reauthentication, approval and audit for adding/rotating/revoking references. Validate against the actual provider only in the server gateway. Never promise that a secret is encrypted, connected or deleted until verified. Keep Lovable AI gateway as the routing surface (AGENTS.md). Do not replace it with a parallel paid gateway. Prepaid-only limits, no automatic top-ups. Vault integration, durable audit read UI and device/session management still pending.

## 4. Required live commissioning evidence

Run on the isolated actual OMNI project, using synthetic test records and a second unauthorized identity. Confirm anonymous and other user get 401/403 via HTTP and direct REST/RPC; owner login works with verified UUID; origin mismatch blocked; short-lived session and reauthentication, MFA, revocation and no cached private response. Test duplicate or stale writes, crossing project UUIDs, direct table writes, modified user metadata, project deletion, audit append-only, valid scope list and delete, durable reload and second device, backup and restore drill, vault reference rotation/revocation, and no secrets in browser bundles, logs or storage. Confirm GitHub Actions both verify/browser jobs. Do not merge candidate until provisioning plus end-to-end security acceptance and a rollback plan are documented. Update implementation ledger with actual test results, not promises.

Supabase references reviewed: https://supabase.com/changelog.md ; https://supabase.com/docs/reference/javascript/auth-getuser ; https://supabase.com/docs/guides/auth/sessions ; https://supabase.com/docs/guides/getting-started/api-keys ; https://supabase.com/docs/guides/api/securing-your-api .
