# Supabase mapping — Our App Jarvis (quarantine, not approved to switch)

Status date: 2027-01-02. This document records a mapping decision that is
**pending owner approval**. It does not authorize changing
`supabase/config.toml`, applying migrations, or pointing any environment at a
different Supabase project.

## Corrected repository mapping

- **Our App Jarvis = `Trinityaistudio88/cinematic-interface-blueprint`** (this
  repository).
- **Client Jarvis = `advanced-implementation-plan`** (a different repository;
  its database mapping is decided there, not here).

Earlier labels that swapped these two repositories are superseded.

## Project refs

| Ref | What it is | Status |
| --- | --- | --- |
| `kvzcwvwktqplwgdrqfhz` | Ref currently in `supabase/config.toml` (`project_id`) | **Quarantined — unknown owner.** Do not use it as a backend, do not apply schema to it, do not copy keys for it into any environment. |
| `fboljvcgbtoijbfbojjs` | Project `Trinityai` under the owner's `daniela@` account | **Proposed only — NOT approved.** No ref change, database apply, or key provisioning is authorized by this document. |

`supabase/config.toml` is intentionally left unchanged in the PR that added
this file: changing the ref is part of the approval-gated switch below, not a
drive-by edit, so the repository never silently claims a project that has not
been verified end to end.

## Environment variable names (all blank in `.env.example`)

Two naming families exist because two code paths read them; they must all
describe the **same single approved project** once one is approved:

| Variable | Read by | Exposure |
| --- | --- | --- |
| `OMNI_SUPABASE_URL`, `OMNI_SUPABASE_PUBLISHABLE_KEY` | `src/lib/server/foundation.ts` (`readFoundationConfig`) | Server-only |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` | Generated client `src/integrations/supabase/client.ts` | Browser-visible; publishable key only |
| `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` | Generated `client.ts` (SSR fallback), `auth-middleware.ts`, and the managed-URL match in `foundation.ts` | Server-side |
| `SUPABASE_SERVICE_ROLE_KEY` | Generated `src/integrations/supabase/client.server.ts` | Server-only, bypasses RLS; never `VITE_`-prefixed, never committed |

Correction to an earlier audit note: `OMNI_SUPABASE_*` **is** read by the
server foundation code, so those names stay. The bug was that the generated
client's `VITE_SUPABASE_*` / `SUPABASE_*` names were missing from
`.env.example`, which made a correct setup look complete while the client
would still throw "Missing Supabase environment variable(s)".

Never commit values for any of these. Publishable keys are not secrets in the
same sense as a service-role key, but they are still provisioned per approved
project through the hosting/Lovable secrets workflow, not pasted into git.

## Fail-closed guard

`readFoundationConfig` in `src/lib/server/foundation.ts` returns `null`
(the existing fail-closed result: owner access stays inactive) when
`OMNI_SUPABASE_URL` resolves to the quarantined host
`kvzcwvwktqplwgdrqfhz.supabase.co`, or when the managed `SUPABASE_URL`
contains that host. Covered by `src/test/supabase-mapping.test.ts` with
synthetic values only; no test contacts a real project.

The generated files under `src/integrations/supabase/` are Lovable-managed
and are not hand-edited here, so this guard covers the server foundation
path. That is another reason the switch below is a managed-workflow step,
not only a repository edit.

## Switch checklist (requires explicit owner approval first)

1. Owner approves `Trinityai` (`fboljvcgbtoijbfbojjs`) — or another verified
   project — for Our App Jarvis specifically, under the corrected mapping.
2. Verify ownership/organization, region, and that no other business lane
   already uses the project.
3. Through the supported Lovable/hosting workflow, set every variable above
   to that one project; confirm `OMNI_*`, `VITE_*`, and `SUPABASE_*` agree.
4. Only then update `supabase/config.toml` `project_id` in its own PR, and
   apply/verify schema through the managed database workflow — never by
   hand-editing `supabase/migrations/` or `drizzle/` (see `AGENTS.md`).
5. Re-run typecheck, lint, tests, and build on the exact head; verify owner
   sign-in/MFA/session and restore acceptance before enabling owner access.
6. Decide the quarantined ref's fate separately (identify owner, rotate any
   keys that ever pointed at it, then retire); do not reuse it by default.

Until step 1 happens: no database apply, no ref change, no keys provisioned
for the proposed project, and the quarantined ref stays blocked in code.
