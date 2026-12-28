# Test matrix

| Check | How | Result (2026-12-27) |
| --- | --- | --- |
| Status rule, slash resolution, wizard fields per protocol, RelayModels template, skill and config inspection | `bunx vitest run` (`src/test/omni-rules.test.ts`) | 11 passed |
| Home route matches | `src/test/app-routing.test.tsx` | Passed |
| 34 routes render at 1440x900 and 390x844 | Playwright tour | All returned 200 and rendered |
| Composer: slash autocomplete, send, "Not sent" notice, capability resolution | Playwright flow | Passed |
| Connection wizard: RelayModels base URL, no key field, saved as Integration pending | Playwright flow | Passed |
| Add skill by paste, review, approve | Playwright flow | Passed |
| Demo mode banner and labeled sample content | Playwright flow | Passed |
| Typecheck and build | Platform build log | See latest entry |
| Light theme review, real-device phone review, microphone dictation, accessibility audit | — | Not done |
| Gateway routing, capability evidence, checks per protocol, named providers, navigation limit, GitHub link reading, script detection | `src/test/gateway-rules.test.ts` | 9 passed |
| Catalog compatibility labels, agent binding shape, skill effectiveness scoring, marketplace install flow | `src/test/prompt04.test.ts` | 9 passed |
| Developer environment sections, custom view keys, requirements, service groups, store collections, demo data | `src/test/prompt05.test.ts` | 8 passed |

## Recovery audit
Local strict typecheck, 38 tests across 6 suites, and build passed on the reconstructed source with locally resolved npm dependencies. Frozen Bun install, remote CI, browser QA, security and every live connector remain separate pending gates.
