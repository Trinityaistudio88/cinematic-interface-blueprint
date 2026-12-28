# Implementation ledger

Statuses: Planned, UI implemented, Backend implemented, Integration configured, Tested, Verified live, Blocked, Deprecated.
Nothing in this project is beyond **UI implemented** / **Tested** (frontend rules only).

## Routes

| Route file | Renders |
| --- | --- |
| `src/routes/__root.tsx` | App shell around every page, fonts, metadata |
| `src/routes/index.tsx` | Command center (CMD-001) |
| `src/routes/$env.tsx` | Environment layout, validates the environment, error boundary |
| `src/routes/$env.index.tsx` | Environment landing screen; `/command` redirects to `/` |
| `src/routes/$env.$section.tsx` | Any registered screen; unknown screens show not found |

## Modules

| Area | Files | Status | Evidence |
| --- | --- | --- | --- |
| Design tokens | `src/styles.css` | UI implemented | Screens render in dark and light |
| Shell | `src/components/shell/*` | UI implemented | Browser tour, desktop and 390px |
| Shared primitives | `src/components/omni/*` | UI implemented | Used by every screen |
| Screen registry | `src/lib/registry/environments.ts` | UI implemented | 88 screens, `docs/FEATURE_REGISTRY.md` |
| Capability and command registry | `src/lib/registry/commands.ts` | Tested | `src/test/omni-rules.test.ts` |
| Connector registry and wizard fields | `src/lib/registry/connectors.ts` | Tested | `src/test/omni-rules.test.ts` |
| Contracts and status rule | `src/lib/contracts/*` | Tested | `src/test/omni-rules.test.ts` |
| Service contracts (pending backend) | `src/lib/api/client.ts` | UI implemented | Every method returns a typed unavailable result |
| Gateway rules (routing order, capability evidence, checks) | `src/lib/registry/gateway.ts` | Tested | `src/test/gateway-rules.test.ts` |
| Connection detail panel | `src/features/connections/connection-detail.tsx` | UI implemented | Browser flow |
| Gateway and Credentials screens | `src/features/screens/gateway.tsx` | UI implemented | Browser flow |
| ZIP and public GitHub skill import | `src/lib/skills/archive.ts`, `github.ts` | Tested (rules), UI implemented | `src/test/gateway-rules.test.ts`, browser flow for ZIP |
| Session store and demo data | `src/lib/store/*` | UI implemented | Browser flows |
| Package inspection | `src/lib/skills/parse.ts` | Tested | `src/test/omni-rules.test.ts` |
| Skill/plugin OS contracts | `src/lib/contracts/index.ts` | Tested | `src/test/omni-rules.test.ts` |
| Catalog, skill usage, agent bindings store | `src/lib/store/omni-store.ts`, `demo-data.ts` | UI implemented | Browser flows |
| Agent capability assignment UI | `src/features/screens/automation.tsx` | UI implemented | Browser flow |
| Marketplace browsing and install | `src/features/screens/packages.tsx` | UI implemented | Browser flow |
| Skill effectiveness scoring | `src/features/screens/packages.tsx`, `automation.tsx` | UI implemented | Computed client-side from usage events |
| Service contracts for skill/plugin runtime | `src/lib/api/client.ts` | UI implemented | All methods return typed pending results |
| Developer domain contracts | `src/lib/contracts/index.ts` | Tested | `src/test/prompt05.test.ts` |
| Developer store collections (19 new) | `src/lib/store/omni-store.ts`, `demo-data.ts` | UI implemented | Browser flows |
| Developer screens (21 new) | `src/features/screens/developer-extended.tsx` | UI implemented | Browser flows |
| Developer service contracts (18 groups) | `src/lib/api/client.ts` | UI implemented | All methods return typed pending results |
| Developer requirements (8 new) | `src/lib/registry/requirements.ts` | Tested | `src/test/prompt05.test.ts` |
| Generic views (remote, editor, board, console, generator) | `src/features/generic/*` | UI implemented | Browser tour |
| Custom screens | `src/features/screens/*` | UI implemented | Browser tour and flows |
| Composer | `src/features/intelligence/composer.tsx` | UI implemented | Browser flow: slash autocomplete, send, notice |
| Dictation | `src/hooks/use-dictation.ts` | UI implemented | Uses browser speech recognition; not verified in a real browser with a microphone |

## Dependencies added

`react-markdown`, `remark-gfm`, `remark-math`, `rehype-katex`, `katex`, `jszip`.

## Unresolved

See `docs/KNOWN_ISSUES.md`.
