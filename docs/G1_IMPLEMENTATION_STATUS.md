# G1 — Candidate implementation status
2026-12-28. Main G0 merge 5e3cfda7eb1534036394075ef7acaae4cacdc45b; post-merge CI 52206791197 passed.

## Implemented in candidate
- Fail-closed server owner boundary with HTTPS origin, immutable confirmed owner UUID/email, short-lived Secure HttpOnly SameSite cookie, server-side provider validation and no service-role key.
- Explicit loopback QA and exact existing Lovable commissioning-origin session-only preview (no private data or provider calls). Owner access requires deliberate activation after certification.
- Strict typed API and request/response schemas; bounded payload; scope validation; optimistic memory revision contract; sanitized error reporting; no caching.
- Existing projects and memory screens call the single services API, display Saved only after valid storage responses, use project context and private visibility. Session-only demo drafts remain separate; no remote fallback that pretends persistence.
- Owner sign-out and status in existing Control settings; no new application route registry or duplicate provider store.
- Approval confirmation for saved memory deletion. No agent access is granted.
- Thirteen synthetic security tests cover failure boundaries. No test connects to a real account.

## Not certified, release blockers
Lovable applied the dedicated schema migration and recorded 85/85 rollback-only SQL probes; six direct HTTP checks remain blocked. No owner user exists and no production or other brand database was touched. Live login, MFA, refresh, immediate revocation, rate-limit verification, RLS/audit, vault secret reference lifecycle, backup restore, remaining domain persistence, page-wide cross-context assurance and desktop/mobile live acceptance are outstanding. The reconciled code may be integrated without activating owner access only after passing CI. OMNI_OWNER_ACCESS_ENABLED must remain unset or 0 until live acceptance; no publication. G1 is partial, not a passed implementation gate.

## Verification
Local strict TypeScript and production build passed; 51/51 tests in seven suites passed, including 13 new boundary tests. bun.lock unchanged (SHA256 71c613e3e74727822185d4a0e36dc2bcbba3e2aa655e5a852a3a10271a9e8af6). Initial browser regression exposed lazy-route status hydration mismatch, corrected by gating owner status per mounted component. Re-run full route regression and GitHub CI on the reconciled head; actual auth/RLS not yet tested against a deployed Supabase project.
