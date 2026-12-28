# Omni master blueprint

Trinity Omni is the owner's universal intelligence and action interface. It is provider-independent and extensible. The first edition is a private owner workspace; boundaries are kept clean for a later commercial edition.

## Environments

| Environment | Purpose | Route |
| --- | --- | --- |
| Omni Command | Executive command center, JARVIS, proactive intelligence, projects, approvals, activity | `/`, `/command/*` |
| Omni Intelligence | Conversations, artifacts, model comparison, branches, memory | `/intelligence/*` |
| Omni Developer | Workbench, repositories, pull requests, terminal, deployments | `/developer/*` |
| Omni Studio | Creative production from brief to publishing | `/studio/*` |
| Omni Automation | AI employees, missions, schedules, device control, MUSE | `/automation/*` |
| Omni Control | Connections, MCP, skills, plugins, models, usage, security, settings | `/control/*` |

## Architecture

```text
registry (environments, commands, connectors, requirements)
   |            |                 |
 routes    command palette    composer (slash, @, modes)
   |
 screens (generic views + custom screens)
   |
 session store  <->  services (single API client, pending backend)
```

- Shared intelligence: every mode, command and capability resolves through `src/lib/registry/commands.ts`.
- Shared connections: every provider is a `Connection` (see `docs/INTEGRATION_REGISTRY.md`).
- Truthful status: `src/lib/contracts/status.ts`.

## Prompt sequence

15 prompts. Completed as frontend: 01 (foundation), 02 (advanced workspace), 03 (gateway, connector marketplace, MCP management, provider discovery and credential vault contracts). Next: backend, starting with sign-in and storage.

## Recovery and release gates
The authoritative target architecture and sequenced implementation gates are in [REPOSITORY_AUDIT_AND_IMPLEMENTATION_PLAN.md](REPOSITORY_AUDIT_AND_IMPLEMENTATION_PLAN.md). This repo remains frontend-only.
