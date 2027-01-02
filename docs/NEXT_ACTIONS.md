# Next actions
1. Recovery diff reconciled, frozen installation verified and 170 hydrated desktop/mobile checks and four browser interactions passed. Verify remote CI on exact recovery commit. Never rewrite main history.
2. Complete the remaining G0 acceptance checklist in [repository audit and plan](REPOSITORY_AUDIT_AND_IMPLEMENTATION_PLAN.md).
3. G1 schema and RPC applied; 85 rollback-only SQL probes passed. Complete secure owner provisioning (invitation address confirmed; no account yet), confirmed login/membership, owner server configuration, direct HTTP verification, one-hour sessions/MFA/revocation and backup/restore before certification. See [G1 commissioning](G1_COMMISSIONING.md). Keep G0 UI unlocked and unchanged; do not publish. PR #2 is merged with the gate inactive. Session/MFA/revocation code is in place; **approve and apply proposed migration 0001, then run the v2 and session probes** ([G1 session assurance](G1_SESSION_ASSURANCE.md)). Still open: owner creation, authenticator enrolment, live verification, vault, restore.
   Built, not live: authenticator enrolment and the [private engine connection](PRIVATE_ENGINE.md).
4. Commission model/provider and connector gateway (G2), then Universal Brain (G3), then extension runtime and workforce.
5. Complete the remaining gates in order. Do not send new features into production before P0 security and evidence.
