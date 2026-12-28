# Known issues
See [repository audit and implementation plan](REPOSITORY_AUDIT_AND_IMPLEMENTATION_PLAN.md) for findings and gates.
- P0 release blocker: frontend only; no authentication, persistent authoritative data, vault, backend runtime or live integrations.
- P0 release blocker: remote CI / frozen Bun installation and desktop/mobile browser QA still require verification.
- P1: original Prompt 04/05 descriptions exceed implemented scope; code now restores working session UI and truthful service availability. Catalog and execution stay pending.
- P1: hardening is defense in depth only; production ingestion, RLS, server execution and independent security review are missing.
- P2: legacy formatting and lint warnings may remain; separate formatting cleanup from behavioral review.
- Preserve all Git history; do not squash/rebase published commits or force push.
