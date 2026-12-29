# Owner setup: sign-in, saved chat and read-only GitHub

Nothing here has been run against a live Supabase project, model provider or GitHub account.
Local checks use a disposable database and synthetic providers.

## Steps, in order
1. Supabase SQL editor: apply the foundation migration (0000) if it is not applied, then
   `docs/evidence/g1/proposed/0001_*.sql`, then `docs/evidence/g1/proposed/0002_omni_chat.sql`.
2. Supabase Auth: create the single owner user and keep public sign-up off.
3. Server environment (see `.env.example`): the owner-access settings, then
   `OMNI_AI_BASE_URL`, `OMNI_AI_API_KEY`, `OMNI_AI_MODEL`, `OMNI_AI_MONTHLY_TOKEN_LIMIT`
   and `OMNI_GITHUB_TOKEN`. Never put these in a `VITE_` variable.
4. Set `OMNI_MFA_ENROLMENT=1`, open `/api/omni/v1/auth/enrol`, add the authenticator,
   then set it back to `0`.
5. GitHub token: fine-grained, selected repositories, read-only Contents, Issues,
   Pull requests and Metadata.

## Data flow
Browser -> `/api/omni/v1` (owner cookie, second factor, same origin) ->
Supabase RPC `omni_chat` (history, memory, budget) -> model provider (server-sent events) ->
browser; the finished turn and token count are then written back.
GitHub requests are GET only; the token never leaves the server.

## Modules
| Responsibility | Module |
| --- | --- |
| HTTP helpers / Supabase calls | `src/lib/server/http.ts`, `supabase.ts` |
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
Agents, missions and workers; code execution and terminal; browser, computer and phone
companions; media generation; structured metrics and tracing. Those screens are unchanged.
