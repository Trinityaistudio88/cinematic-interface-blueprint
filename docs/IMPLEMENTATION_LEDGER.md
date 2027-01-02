# Implementation ledger
**No feature is certified live.** Source inspection and local compile/test/build are not backend verification.
| Prompt | Actual scope | State |
|---|---|---|
| 01 | Six environments, routing, command center, session projects, preferences | UI implemented; desktop/mobile route smoke passed |
| 02 | Artifact editor, conversational shell, agent/mission drafts, device control setup | Partial UI; live execution pending |
| 03 | Unified connection and gateway contracts, provider templates, credential-reference UI | Partial UI; live providers/vault pending |
| 04 | Local skill/plugin inspection, quarantine, export, compatibility/telemetry contracts | Partial UI; catalog and runtime pending |
| 05 | Existing workbench plus registered developer views, typed services, honest pending panels | Partial UI; remote operations pending |
| 06 | Universal Brain | Prompt delivered; no implementation verified |
| 07–15 | Remaining roadmap | Planned |
| Audit | Restore coherent frontend architecture, fix type errors, guard imports, add checks and implementation plan | Frozen install, local build, 170 hydrated route checks and four browser interactions passed; remote CI/live QA pending |
| G1 commissioning | Dedicated private schema, single owner RPC, versioned project/memory persistence, immutable audit, credential-reference metadata; auth registration restrictions and server aliases | Applied; 85 synthetic rollback SQL probes passed; 6 direct HTTP checks blocked; owner invitation address confirmed and email sign-in enabled, but no owner account/login yet; MFA/session/revocation, vault/gateway and restore incomplete; G0 UI unchanged |
| G1 session assurance | Second-factor sign-in, aal2 + one-hour rule, database session check on every boundary, revoking sign-out, stricter origin rule; proposed migration 0001 (revocation ledger, `session_status`, `revoke_sessions`) | Code merged behind inactive gate, 70/70 tests; migration 0001 recorded in managed ledger; live catalog/hash verified 2027-01-02; local rehearsal 72+13 v2, 46 session, 9 real-evidence probes passed; nothing verified live; enrolment flow, vault, restore outstanding |
| Private engine | Owner-only engine boundary, real chat (send, list, open, delete), honest refusals; first-authenticator enrolment behind its own switch; sign-in pages now send a usable `Origin` | Unit tests, plus a local browser run of enrolment, sign-in, chat, reload and delete with the real engine code, a stand-in sign-in provider and a stand-in model; nothing verified live |
| Skill library | 14 bundled text-only skills (v2 workflows) with one-tap add on the Skills screen | UI implemented, unit tested; session-only, no runtime; see [skill library](SKILL_LIBRARY.md) |
| Portfolio intake 00 | Strict local JSON manifest validation, candidate-only launch checklist, identity classification and regression tests | Local UI/contract only; no persisted registry, external lookup, payment or publication. CI pending on change. |
See [G1 commissioning](G1_COMMISSIONING.md) for evidence and secure owner steps, and [G1 session assurance](G1_SESSION_ASSURANCE.md).

See [repository audit and roadmap](REPOSITORY_AUDIT_AND_IMPLEMENTATION_PLAN.md) for authoritative readiness gates.

- Owner chat, read-only GitHub, authenticator setup, project edit/delete and structured request logging: implemented and tested locally (PR #3). Migrations 0002 and 0003 proposed, not applied. No live provider verification.
- Background missions (read and draft only): runner, migration 0004 and Mission control wiring implemented; tested locally, including the runner against a local database. Not deployed.
