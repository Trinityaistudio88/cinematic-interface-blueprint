# Trinity Omni

Private, owner-first AI workspace. Six environments: Command, Intelligence, Developer, Studio, Automation and Control.

**Status:** frontend only; no authenticated backend, live model routing, agent runtime, credential vault or live developer execution has been commissioned. Prompts 01–05 have partial UI/contracts; Prompt 06 and subsequent work require implementation. See [audit and roadmap](docs/REPOSITORY_AUDIT_AND_IMPLEMENTATION_PLAN.md) and [implementation ledger](docs/IMPLEMENTATION_LEDGER.md).

## Development

Use Node 22+ and Bun (the checked-in `bun.lock` is the dependency lock).
```sh
bun install --frozen-lockfile
bun run typecheck
bun run test
bun run build
```

Never enter provider keys in the browser or repository. The Lovable-managed configuration and generated files must be updated through the supported Lovable workflow. See AGENTS.md. Use feature branches and PRs; never rewrite connected Git history.
