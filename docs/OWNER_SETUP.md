# Owner setup: sign-in, saved chat and read-only GitHub

Nothing here has been run against a live Supabase project, model provider or GitHub account.
Local checks use a disposable database and synthetic providers.

## Steps, in order
1. The database is managed by Lovable Cloud (only 0000 is applied there, checked 2026-12-29).
   In the SQL editor of that database, apply the foundation migration (0000) if it is not applied, then
   `docs/evidence/g1/proposed/0001_*.sql`, then `docs/evidence/g1/proposed/0002_omni_chat.sql`
   and `0003_omni_projects.sql` (project edit and delete).
2. Supabase Auth: create the single owner user and keep public sign-up off.
3. Server environment (see `.env.example`): the owner-access settings, then
   `OMNI_AI_BASE_URL`, `OMNI_AI_API_KEY`, `OMNI_AI_MODEL`, `OMNI_AI_MONTHLY_TOKEN_LIMIT`
   and `OMNI_GITHUB_TOKEN`. Never put these in a `VITE_` variable.
4. Set `OMNI_MFA_ENROLMENT=1`, open `/api/omni/v1/auth/enrol`, add the authenticator,
   then set it back to `0`.
5. GitHub token: fine-grained, selected repositories, read-only Contents, Issues,
   Pull requests and Metadata.

## Background missions
A Cloudflare Worker (`workers/mission-runner`) runs every minute, claims open missions and
advances them. It can only read (GitHub and saved memory) and returns a draft.

1. Apply `docs/evidence/g1/proposed/0004_omni_missions.sql`.
2. Make a key: `openssl rand -base64 32 | tr '+/' '-_' | tr -d '='`.
3. In the SQL editor, register its hash (replace both placeholders):
   `insert into omni_private.worker_keys(key_sha256, owner_id) values (sha256(convert_to('<key>','UTF8')), '<owner user id>');`
4. In `workers/mission-runner`, run `npx wrangler secret put <NAME> --config wrangler.jsonc` for
   `OMNI_SUPABASE_URL`, `OMNI_SUPABASE_PUBLISHABLE_KEY`, `OMNI_WORKER_KEY`, `OMNI_AI_BASE_URL`,
   `OMNI_AI_API_KEY`, `OMNI_AI_MODEL`, `OMNI_AI_MONTHLY_TOKEN_LIMIT` and `OMNI_GITHUB_TOKEN`,
   then `npx wrangler deploy --config wrangler.jsonc`.
5. Set `OMNI_MISSIONS_ENABLED=1` on the app.

Missions and chat share one monthly token budget. Signing out everywhere does not stop queued
missions: cancel them, or set `revoked_at` on the worker key.

**Design choice.** Cloudflare Workflows would have held a second copy of progress outside the
database. A leased step machine in Postgres keeps one source of truth and is testable locally;
the cost is up to a minute before a mission starts. There are no approvals yet because no
mission tool can change anything.

## Data flow
Browser -> `/api/omni/v1` (owner cookie, second factor, same origin) ->
Supabase RPC `omni_chat` (history, memory, budget) -> model provider (server-sent events) ->
browser; the finished turn and token count are then written back.
GitHub requests are GET only; the token never leaves the server.

## Logs, metrics and tracing
Each request writes one JSON line (`event: "request"`) and one per upstream call
(`event: "upstream"`, `target`: `auth`, `db:<function>`, `model` or `github`), joined by
`traceId`; the response carries `X-Request-Id`. Latency is `durationMs`, throughput is the
line count, error rate is the share with `level: "error"`. To debug a report, find the
`requestId`, then read every line with its `traceId`. There is no dashboard or alerting yet,
and upstream duration measures time to first response, not a whole streamed reply.

## Modules
| Responsibility | Module |
| --- | --- |
| HTTP helpers / Supabase calls | `src/lib/server/http.ts`, `supabase.ts` |
| Request logging | `src/lib/server/telemetry.ts` |
| Chat / GitHub routes | `src/lib/server/chat.ts`, `github.ts` |
| Contracts | `src/lib/contracts/chat.ts`, `github.ts` |
| Browser services | `src/lib/api/chat.ts`, `github.ts`, `request.ts` |
| UI state | `src/hooks/use-chat.ts`, `use-github.ts`, `src/features/developer/` |

## Decisions and tradeoffs
- Model calls use any OpenAI-compatible endpoint, not the Lovable gateway (owner instruction:
  no Lovable credits). This departs from the AGENTS.md gateway rule.
- A GitHub token is simpler than a GitHub App and fits one owner; it must be rotated by hand.
- If the server is stopped mid-reply, that turn may not be saved and its token reservation
  stays counted until the month ends.
- Only the default branch is browsable. Attached files are not sent to the model.

## Not built
Custom agents, mission schedules and approvals; write actions; code execution and terminal; browser, computer and phone
companions; media generation; dashboards and alerts. Those screens are unchanged.
