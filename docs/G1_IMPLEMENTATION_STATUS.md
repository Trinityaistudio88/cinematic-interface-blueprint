# G1 — Candidate implementation status
2026-12-28. Main G0 merge 5e3cfda7eb1534036394075ef7acaae4cacdc45b; post-merge CI 52206791197 passed.

## Implemented in candidate
- Fail-closed server owner boundary with HTTPS origin, immutable confirmed owner UUID/email, short-lived Secure HttpOnly SameSite cookie, server-side provider validation and no service-role key.
- Explicit loopback-only session preview (no data or provider call allowed).
- Strict typed API and request/response schemas; bounded payload; scope validation; optimistic memory revision contract; sanitized error reporting; no caching.
- Existing projects and memory screens call the single services API, display Saved only after valid storage responses, use project context and private visibility. Session-only demo drafts remain separate; no remote fallback that pretends persistence.
- Owner sign-out and status in existing Control settings; no new application route registry or duplicate provider store.
- Approval confirmation for saved memory deletion. No agent access is granted.
- Thirteen synthetic security tests cover failure boundaries. No test connects to a real account.

## Not certified, release blockers
Lovable must provision the correct backend, identity and API schema using the commissioning specification. No migration applied. No production or other brand database touched. Live login, MFA, refresh, immediate revocation, rate-limit verification, RLS/audit, vault secret reference lifecycle, backup restore, remaining domain persistence, page-wide cross-context assurance and desktop/mobile live acceptance are outstanding. The candidate must remain on an audit branch until the backend is provisioned. G1 is partial, not a passed implementation gate.

## Verification
Local strict TypeScript and production build passed; 51/51 tests in seven suites passed, including 13 new boundary tests. bun.lock unchanged (SHA256 71c613e3e74727822185d4a0e36dc2bcbba3e2aa655e5a852a3a10271a9e8af6). Initial browser regression exposed lazy-route status hydration mismatch, corrected by gating owner status per mounted component. Full route regression and GitHub CI must pass on the candidate before review; actual auth/RLS not yet tested against a deployed Supabase project.
