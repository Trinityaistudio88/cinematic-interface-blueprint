# G1 — Session assurance, one-hour expiry and revocation

Status 2027-01-02: **application code merged behind the inactive gate; database migration 0001 APPLIED with owner approval and its probes passed.** G1 is not complete. No owner account exists; nothing here was exercised against a live account.

## What was inspected (managed catalog, read-only)

| Capability | Finding |
|---|---|
| Provider session rows (`id, user_id, created_at, not_after, aal, factor_id`) | Present; readable by the migration role (so by a fixed-`search_path` definer helper). 0 rows. |
| Second factors (status `verified/unverified`; types totp, webauthn, phone) | Present. 0 rows. |
| Request claims (`auth.jwt()`, `auth.uid()`, `auth.role()`) | Functions present. The claims of a **real** token (`session_id`, `aal`, `iat`, `exp`, `is_anonymous`) are **unverified** — no account exists. Missing claims deny. |
| Agent-configurable sign-in settings | Signup off, anonymous off, email sign-in on, leaked-password check, require current password. |
| **Not configurable from here** | Token lifetime, session time-box / inactivity timeout, MFA enable/enforce, single-session. Marked unsupported: enforced in the database and server boundary instead. A provider token longer than one hour is refused, never accepted. |
| Authenticator (TOTP) availability on the managed sign-in service | **Unverified.** |
| Provider behaviour: second-factor verify keeps the session row and raises it to aal2; global sign-out deletes session rows | Assumed from the provider API; **unverified live**. If untrue, access is denied (fail closed), not opened. |

## Design — one boundary, existing caller JWT and RPC

Database (migration 0001, `docs/evidence/g1/proposed/0001_omni_g1_session_assurance.sql`):
- `omni_private.is_owner()` keeps its name and signature and becomes `session_expiry() is not null`. It is already the rule behind `require_owner()`, every mutation helper and both read policies, so direct RPC, direct table reads and the app share one rule.
- An owner call needs: authenticated non-anonymous token with `sub`, `session_id`, `aal ≥ aal2`, numeric `iat`/`exp`; token ≤ 1 h old and ≤ 1 h long; a live provider session for that id and user, created < 1 h ago on the database clock, at aal2+; ≥ 1 verified factor; confirmed, unbanned, undeleted account whose email equals the membership email; active membership; no revocation. Any error returns "not owner".
- `omni_private.session_revocations`: append-only ledger (no client access, immutable, database-stamped time). A row revokes one session, or every session created at or before it.
- Two additive operations on `public.omni_g1`: `session_status {}` → `{active:true, expiresAt}`; `revoke_sessions {}` → `{revoked:true}` (audited in the same transaction). The six existing operations are unchanged.
- Audit vocabulary widened with `revoke_sessions` / `session`. No token, cookie or session content is stored.
- Emergency (administrator): insert a revocation row, or set `owner_members.revoked_at`; both take effect on the next statement.

Server boundary (`src/lib/server/foundation.ts`, inactive while `OMNI_OWNER_ACCESS_ENABLED` is not `1`):
- Sign-in needs email, password **and** a six-digit authenticator code. The password-only token never reaches the browser; the cookie is set only from the second-factor token after the database confirms `session_status`. Sign-in itself never starts enrolment.
- Every request: token pre-check (owner, aal2+, session-bound, ≤ 1 h) → provider validation → owner match → database `session_status` on pages and session endpoints; data operations are checked by the same database rule inside the operation.
- Sign-out records `revoke_sessions`, then provider sign-out everywhere; it reports success only if the revocation was recorded. A database 403 clears the cookie.
- Mutations need the exact origin and, when the browser reports it, `Sec-Fetch-Site: same-origin`. Cookie stays `__Host-`, Secure, HttpOnly, SameSite=Strict, lifetime ≤ time left in the hour. No refresh token is kept.
- Replay: stale and over-long tokens are refused; update/delete are single-use by revision; a revoked or signed-out session is dead at once. **Not implemented:** idempotency keys for `create_*` (needs a contract change).

## First authenticator (added 2027-01-02)

`/api/omni/v1/auth/enrol` works only while `OMNI_OWNER_ACCESS_ENABLED=1` and `OMNI_OWNER_ENROLMENT_ENABLED=1`, and refuses an account that already has a verified factor. Until the first factor exists, whoever holds the owner password could add theirs, so open it only for the minutes it takes. The password is asked for at both steps, so no token is stored or sent to the browser. Success ends all sessions and sets no cookie; the owner then signs in normally.

The sign-in page used `Referrer-Policy: no-referrer`, which makes browsers post its form with `Origin: null`. The boundary would have refused every real sign-in. These two pages now use `same-origin`.

## Evidence so far

- Local disposable PostgreSQL 17 rehearsal (`docs/evidence/g1/local/run.sh`, stand-in auth schema, nothing managed touched): baseline v1 72/72 + 13/13; after 0001: v2 regression 72/72 + 13/13, session probes 46/46, real-evidence probes 9/9; zero rows left; anon/service_role have no execute on any new function.
- v1 probe files are unchanged. After 0001 their owner cases correctly fail (24/72) because v1 owners have no assured session. `make_v2.py` generates v2 by adding **only** the synthetic session precondition; every probe, expectation and assertion is identical, and the non-member is given a fully assured session and must still be refused.
- Application: 70/70 tests in 8 files (16 existing boundary tests kept, 16 new session tests).

## Applied 2027-01-02

Approved by the owner, applied unchanged by Lovable's migration tool (commit `3d75752`, `drizzle/migrations/0001_omni_g1_session_assurance.sql`, SHA-256 `a590bd1c…6512a`, identical to the reviewed file). On the managed database: `omni_g1_probes_v2.sql` 72/0, `omni_g1_limits_v2.sql` 13/0, `omni_g1_session_probes.sql` 46/0. Afterwards all `omni_private` tables and the account list were empty, `session_evidence` was the real definition, and anon and service_role could not execute any of the functions. These probes use synthetic sessions; no real sign-in has been tested.

Procedure followed:

1. Apply `docs/evidence/g1/proposed/0001_omni_g1_session_assurance.sql` byte-for-byte through the managed migration tool.
2. Run, each as one rollback-only block: `omni_g1_probes_v2.sql` (expect 72/0), `omni_g1_limits_v2.sql` (13/0), `omni_g1_session_probes.sql` (46/0). They insert no auth rows; inside the rolled-back transaction they replace `session_evidence` with a stand-in reading a temporary table.
3. Confirm afterwards: all `omni_private` tables empty, `session_evidence` is the real definition, grants as rehearsed.
Rollback plan (additive): restore the 0000 body of `is_owner()` and `omni_g1` in a follow-up migration; the ledger table can stay unused.

## Remaining blockers (G1 not complete)

Secure owner creation and confirmation; authenticator enrolment for the real owner (flow built, see below; not run live); live verification of token claims, second-factor sign-in, one-hour expiry and revocation; verified live direct HTTP (anonymous / other user / owner); owner server configuration; credential vault operations; backup and restore drill; idempotent creates; remaining persistent collections.
