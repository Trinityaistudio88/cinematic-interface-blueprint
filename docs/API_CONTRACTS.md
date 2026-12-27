# API contracts (proposed, pending backend)

Single source: `OmniServices` in `src/lib/api/client.ts`. Every method returns `ServiceResult<T>`; today each returns `ok: false, reason: "backend-required"` with the requirements it needs. No endpoint exists and none has been invented.

| Service | Methods | Needs |
| --- | --- | --- |
| intelligence | send | model provider, model gateway |
| gateway | route | model gateway, model provider |
| connections | test, runCheck, discoverModels, discoverTools, verifyCapabilities, startOAuth | connection gateway (and vault) |
| connections (vault) | storeCredential, rotateCredential, revokeCredential | credential vault, sign-in |
| packages | inspectArchive (deep server scan), importFromGitHub (private repositories), activate | package inspector, GitHub, agent runtime |
| missions | start | execution workers, model provider |
| media | generate | media provider |
| sessions | pair | cloud browser, desktop or mobile companion |
| voice | startConversation | model provider, model gateway |

Real in the browser today (no backend): ZIP package listing (`src/lib/skills/archive.ts`), public GitHub SKILL.md fetch (`src/lib/skills/github.ts`), SKILL.md, plugin manifest and Claude configuration inspection (`src/lib/skills/parse.ts`), dictation.

Streaming and events: execution events will use the status set Queued, Planning, Awaiting permission, Running, Paused, Awaiting external service, Verifying, Completed, Failed, Cancelled, Blocked. Not implemented.
