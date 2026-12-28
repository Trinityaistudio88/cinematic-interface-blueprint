# TRINITY OMNI — repository recovery and production implementation plan
Date: 2026-12-27. Audited repository: Trinityaistudio88/cinematic-interface-blueprint. Base: 4803e9956ab4262427770b3490ea1f07923cc7af. Initial recursive tree snapshot: ee3a3abeeac0c7d1e5a9ab1cb6c01c4371ea579e (158 files; no truncation); three subsequent commits reviewed; source pulled via authorized GitHub connector.

## Decision summary
- This is Omni, not TRIAPP, Trinity Shops or the separate commercial product repository. Do not cross-link confidential business data without approval. The personal edition needs no commercial billing.
- Source was frontend-only. No service in the centralized API is a live backend implementation. A route, type, test stub, demo, or UI screen is not a production capability.
- Restore the last coherent Prompt 03 session-store, package import UI, dependency manifest, requirements and original route ordering from commit 142486cf9243b2037f0c314acdf7905aece3f32f. Retain new developer service contracts and feature routes. Replace incompatible developer module with a consolidated honest adapter-facing interface; reuse existing workbench, memory, activity and connection registry. Old implementation remains in history; it is not safe to delete user data or rewrite history.
- Preserve stable pre-regression feature IDs. The attempted Prompt 05 reordering shifted IDs and repeated responsibilities; earlier registered routes are authoritative. New features append only.
- Do not change generated files, Lovable-managed schema or gateway by hand. Backend commissioning requires actual infrastructure and authorized keys; rotate the exposed historic RelayModels credential before using a replacement. Never copy it into Git.
- No literal duplicate files or high-confidence credential patterns were found in the inspected textual snapshot; this is not a full historical secret scan or proof of no logical duplication.

## Critical findings and disposition
| ID | Severity | Finding | Treatment |
|---|---|---|---|
| A01 | P0 | JSX in demo-data.ts prevented parsing | Restore real typed demo fixtures |
| A02 | P0 | Zustand persisted store incompatible with existing calls, missing package and collection names; browser persistence violated project rules | Restore single in-memory store and preferences-only persistence |
| A03 | P0 | Developer screens used nonexistent models, primitives and API methods | Rebuild against canonical Section and typed service contract; defer actions requiring backend |
| A04 | P0 | Prompt 05 registry removed/reordered existing screens, invalid icons/requirement IDs | Restore prior route order, append new screens, shared views |
| A05 | P0 | Package manifest drifted from checked-in lock and existing Vite config | Restore lock-compatible dependencies and add typecheck |
| A06 | P1 | Prompt 04 screens regressed mature upload, parsing, quarantine & inspection | Restore prior package-management UI; catalog remains pending |
| A07 | P1 | API contracts referred to nonexistent metadata types; tests imported invented demo exports | Supply real types; test actual behavior, evidence, route uniqueness and previous IDs |
| A08 | P1 | ZIP compressed-size-only guard; URL/config imports may expose secrets | Preflight bounded ZIP, limit decompressed skill text, restrict GitHub scheme/credentials, bound fetch, omit config args and strip URL credentials |
| A09 | P1 | Sandbox iframe did not block external subresources | Add CSP and honest preview statement; complete hostile HTML/navigation testing still needed |
| A10 | P0 release blocker | No authenticated owner or persistence, authorization, live routing, agents or workers | Implement through gates below; never claim production |
| A11 | P1 | Docs inconsistent and some suggested destructive history rewriting | Supersede statuses; retain history; require PR gates |
| A12 | P1 | No CI or repeatable certification | Add CI candidate and require clean independent runs; browser tests pending |
| A13 | P1 | Untrusted MCP config and package inputs still need server-side verification, encrypted vault and policy enforcement | Commission only after P0 platform |
| A14 | P2 | Large screen modules, sparse runtime tests and generic view placeholders | Split by feature once stable shared boundaries exist, not for aesthetics alone |

## Quantified verification
Baseline initial TypeScript run stopped at four parse diagnostics in demo-data.ts. After restoring the core, 296 developer-screen type diagnostics plus contract/test errors surfaced. The repair replaces those incompatible call sites rather than suppressing compiler errors. Local strict typecheck, 38 tests / 6 suites and production Vite build passed on the reconstructed snapshot with locally resolved npm dependencies. Frozen Bun dependency installation and remote CI are separate checks; do not mark passed without evidence. Source import/load audit and pattern scan are not equivalent to penetration testing, browser QA or live integration.

## Target architecture (one source of truth)
- UI: existing TanStack route registry, shared design tokens, lazy feature panels, command registry. No separate model/provider lists per screen.
- Client: one typed services boundary. Server transport returns structured failure, evidence, request IDs; input/output validation and cancellation. Session drafts remain separate from authoritative persisted data.
- Identity: owner-only authentication first through approved identity provider. Server-side session validation for every read/write; scoped resources and project isolation. Later multi-tenant commercial edition is separate.
- Backend: authenticated API gateway with explicit ports for model routing, connectors, memory retrieval, artifact storage and execution. Reuse authoritative TRIAPP services only after verifying compatible interfaces and explicit authorization; no hard dependency on private hosts from browser.
- Data: PostgreSQL/Supabase as authoritative state with RLS, object storage for assets, transactional outbox and audit events. Lovable manages migrations; no manual edits to managed schema. Separate credential vault with encrypted secret references, not plaintext in app data.
- Execution: a durable queue with leases, idempotency, cancellation, retry/backoff and dead-letter handling; isolated Contabo workers, ephemeral development branches, read-only by default, short-lived scoped credentials. Use NEXUS orchestration if available. n8n remains workflow adapter, not extra job source of truth.
- Intelligence: Universal Brain uses indexed provenance and scoped retrieval; JARVIS is the interaction layer, APEX priority, MUSE/HERMES authorized external workers, SENTINEL independent evidence. Provider routing, quotas, approval enforcement happen on server.
- Control: central policy, budgets (prepaid, no auto topups), kill switch, telemetry and cost reconciliation. Device companions need explicit pairing and visible stop controls.

## Delivery gates (ordered; every gate needs evidence)
| Gate | Work package | Acceptance evidence | Dependency |
|---|---|---|---|
| G0 | Recover baseline, branch review, lock determinism, CI, accessibility & mobile browser smoke | clean install; typecheck; all tests; production build; actual screen screenshots on mobile/desktop; no broken routes | none |
| G1 | Owner identity, server auth, tenant/project scoping, RLS, vault, audit | unauthorized requests denied even directly; cross-project adversarial tests; no secrets in bundle/logs; backup/restore; rotation | G0 |
| G2 | Real API gateway, connector registry, OAuth/PKCE, RelayModels/OpenAI-compatible, GitHub, Supabase, n8n | real authenticated read request; provider health with timestamps, revocation; safe timeouts; usage/cost events; blocked unsafe URLs | G1 |
| G3 | Universal Brain (Prompt 06): memory, docs, context assembler, project/brand scopes, prompt registry, retrieval, provenance, deletion | persistent cross-device conversation; source-grounded search; correction/deletion propagation; injection and isolation tests; context budgets | G1–G2 |
| G4 | Extension runtime (Prompt 04): manifests, compatibility, version pinning, quarantine, approved scoped sandbox, capability selection, skill eval | upload/pin/review/activate/rollback; malicious archive fixture; prohibited tools rejected; actual agent uses approved skill; cost/evidence | G1–G3 |
| G5 | Workforce (Prompt 07): JARVIS, MUSE, Hermes, APEX, NEXUS, SENTINEL; capability assignments, durable missions | worker contracts verified; survive closed browser/restart; cancellation; independent verifier; parallel work isolation and budget cap | G1–G4 |
| G6 | Developer execution (Prompt 05): repo indexing, branch, file edits, diff, tests, preview, PRs, deployment and rollback | one synthetic repo mission through PR and isolated preview; no default-branch writes; secrets masked; failing tests prevent promotion | G2–G5 |
| G7 | Studio (08): brand kits, asset provenance, generation, storyboard, editing, quality, durable media storage | original test campaign, rendered output, provider evidence, independent QC, failed job recovery | G2–G5 |
| G8 | Social (09): calendar, channel APIs, approval, upload, publishing, attribution | authorized test channel publish verified by external ID; idempotent retry; no unapproved publish; performance feedback | G7 |
| G9 | Automation (10): n8n, scheduled jobs, event triggers, watchdogs | real scheduled job after session close, time-zone handling, dedup, pause/stop, audit and dead-letter | G2–G5 |
| G10 | Infrastructure (11): Contabo isolated workers, Render/Vercel, Supabase health, observability, rollback | encrypted transport, health probes, logs/metrics, restore drill and failure simulation | G1–G6 |
| G11 | Cost controls (12): prepaid usage ledger, routing, failover, reservations, limits | concurrent calls cannot exceed balance; zero unauthorized spend; authoritative provider reconciliation | G2–G5 |
| G12 | Mobile (13): responsive PWA, manifest/install, voice, notification, desktop/mobile companion | install from Android/iOS supported paths; permission tests; background execution on server; device revocation and emergency stop | G1–G5 |
| G13 | Backend handoff (14): typed contracts, feature registry, migration and integration runbooks | versioned interfaces, integration evidence, no pending adapter for scoped release, deployment guide | G0–G12 |
| G14 | Certification (15): end-to-end, performance, security, backups, disaster recovery, usability | every required gate passes; zero open P0/P1; independent acceptance; clean release and owner sign-off | all |

## Detailed implementation backlog
1. **P0 foundation:** choose one authoritative backend and data ownership, verify existing private interfaces; create owner auth flow, secure cookies and CSRF protection; enforce permissions with server identity, test RLS and cross-tenant denial; provision vault references; store only authorized records; protect API routes with rate limits, schema validation, allowlist and audit. Add live connection health and telemetry; no public unauthenticated private API.
2. **P0 workflow:** define mission state machine and idempotency token, transactional job claim, worker heartbeats, failover, retries, cancellation and approval transitions; implement budget reservations before paid calls, settle actual costs with receipts, never top up. Integrate existing NEXUS/OmniRoute only via verified contracts. Keep all agent capabilities in one registry; evaluate MUSE/Hermes adapters without assuming APIs.
3. **P1 intelligence:** create scoped memory/knowledge records, source versions, embedding and sparse indexes, provenance, ranked retrieval, context budgets and privacy; support corrections, contradictions, export and deletion. No agent self-grant or self-rewrite. Use actual documents and repo metadata; run benchmark with synthetic fixtures.
4. **P1 extensions:** one package version and capability registry; parse and validate supported skill/plugin structures, manifest hashes, license and source metadata; safe ZIP handling on backend, no remote code auto-execute; scoped sandbox; compatibility tests; installation transaction, approval and rollback; preserve official skill instructions as data.
5. **P1 developer:** implement read-only GitHub integration first; repository selection, onboarding, file access, architecture evidence, branch-scoped workspace; isolated previews, terminal, CI events and PR review. Add write operations only after authorization and regression checks. Separate proposed patch, applied patch, tested commit and deployed commit. Never auto-merge or auto-delete code on similarity alone.
6. **P1 productivity and media:** real artifacts (safe rendering, export, storage metadata); original media workflows with provider adapters, generation jobs, durable storage, technical quality checks; brand-specific settings; publish through approved social provider with idempotent external receipt. n8n scheduled automations use authoritative job and event IDs.
7. **P1 reliability:** tracing, structured log redaction, error taxonomy, retry/backoff, SLOs, kill switch, incident and recovery runbooks, environment isolation and verified backup/restore. Run failure drills. No production credentials in worker sandboxes beyond narrow mission scope.
8. **P2 UX:** user-customizable theme, layout/shortcuts, accessible responsive controls; voice dictation and model-backed conversation distinguished; installable manifest and offline-safe shell without storing private content; browser and desktop/Android companion consent. iOS restrictions remain explicit.
9. **P2 commercial (optional, not owner edition):** use a separate product/tenant, central licensing/entitlement service, GHL checkout and Stripe reconciliation, tenant provisioning, usage quota and refund revocation. Never bundle private Omni workspace with customers.

## Architecture cleanup rules
- Delete only demonstrably unused code after search, consumer inventory, runtime/route coverage, backup and equivalent implementation. Do not delete shadcn components solely because not currently imported: some are scaffold assets for forthcoming phases.
- No real duplicate database/agent cleanup before live system access. Map data ownership before merging. Retain historical commits and never force-push.
- Keep `src/features/screens` for UI, `src/lib/contracts` for domain contracts, `src/lib/api` for typed transport, `src/lib/registry` for authoritative definitions; extracted pure helpers and tests by capability. Avoid duplicate developer memory/command/workbench.
- Make backend statuses server-derived; unknown is not success. Independently test cross-tenant, negative paths, failure and recovery. Update this roadmap with actual commits and evidence.

## Release definition
100% means every explicitly agreed scoped requirement has implemented code, reproducible tests, required integration proof, security approval, owner acceptance and operating evidence. It does not mean mathematically bug-free. Do not equate prompt count with software completion. No production or billing actions performed in this audit. 
