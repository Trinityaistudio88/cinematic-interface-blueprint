# Trinity Omni

Private, owner-first AI workspace. Six environments: Command, Intelligence, Developer, Studio, Automation and Control.

**Status:** G0 recovery and CI passed; G1 database schema applied and 85 synthetic SQL probes passed. Owner-authentication and project/memory application code is implemented behind the inactive gate; migration 0001 is recorded in the managed ledger with matching source SHA-256. Live account, MFA, session and restore certification remain outstanding. Live owner access stays inactive until commissioning and security acceptance; preview data is session-only. Model routing, agent runtime, credential vault and live developer execution are not commissioned. See [G1 commissioning](docs/G1_COMMISSIONING.md) and [implementation ledger](docs/IMPLEMENTATION_LEDGER.md).

## Development

Use Node 22+ and Bun (the checked-in `bun.lock` is the dependency lock).
```sh
bun install --frozen-lockfile
bun run typecheck
bun run test
bun run build
```

Never enter provider keys in the browser or repository. The Lovable-managed configuration and generated files must be updated through the supported Lovable workflow. See AGENTS.md. Use feature branches and PRs; never rewrite connected Git history.

## Supabase project mapping

Read [Supabase mapping](docs/SUPABASE_MAPPING.md) before setting any Supabase
environment variable. The ref currently in `supabase/config.toml` is quarantined
(unknown owner) and the proposed replacement is **not approved** yet; do not
apply a database or ref change from this repository without explicit owner
approval.
