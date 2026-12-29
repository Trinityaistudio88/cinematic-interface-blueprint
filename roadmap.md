# Current commissioning tasks

- [x] Verify dedicated database/schema; apply additive G1 migration and restrictive grants/RLS.
- [x] Run synthetic rollback-only authorization, contract, audit, version and 500-row probes (85 passed).
- [x] Disable public signup/anonymous sign-in; store verified preview/Cloud connection server aliases.
- [x] Preserve and check the existing G0 preview; record commissioning evidence.
- [ ] Secure owner provisioning, confirmation and live login; invitation address confirmed, no account yet; waits on secure Users editor. Documented invitation flow requires publishing, which remains forbidden in this task.
- [ ] Verified owner membership and owner server configuration; waits on confirmed actual Auth UUID/account.
- [ ] Direct HTTP owner/non-owner/anonymous tests; waits on functioning JSON API access and provisioned owner.
- [ ] Candidate one-hour sessions, MFA, immediate revocation, vault/gateway and backup/restore; outside this commissioning-only change, needs candidate review/authorization and owner access.
- [x] Read completed deep security review: no code/MCP findings; supply-chain result stale (not a fresh dependency audit).
- [x] Session assurance code and tests behind the inactive gate (second factor, one-hour rule, database session check, revoking sign-out).
- [ ] Apply proposed migration 0001 and run v2 + session probes; waits on owner approval.
- [ ] Authenticator enrolment for the real owner and live verification of sign-in, expiry and revocation; waits on the secure owner account.
- [ ] Apply approved migration 0001, run 131 rollback-only probes, validate catalog before/after and record evidence.
