# Known issues
See [repository audit and implementation plan](REPOSITORY_AUDIT_AND_IMPLEMENTATION_PLAN.md) for findings and gates.
- P0 release blocker: Owner boundary, G1 persistence and private chat proxy exist in source; managed G1 migrations 0000/0001 are recorded. Live owner account/MFA, direct HTTP, vault, persistent execution, backup/restore and live integrations remain unverified.
- P0 release blocker: Remote CI has passed on previous main revisions; verify the exact change SHA and deployed desktop/mobile browser QA before release.
- P1: original Prompt 04/05 descriptions exceed implemented scope; code now restores working session UI and truthful service availability. Catalog and execution stay pending.
- P1: hardening is defense in depth only; production ingestion, RLS, server execution and independent security review are missing.
- P2: legacy formatting and lint warnings may remain; separate formatting cleanup from behavioral review.
- Preserve all Git history; do not squash/rebase published commits or force push.
