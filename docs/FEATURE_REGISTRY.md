# Feature registry

Generated from `src/lib/registry/environments.ts` by `bun scripts/generate-feature-registry.ts`. Do not edit by hand.

IDs are stable and append-only: add new screens at the end of an environment's list.

Ledger status for every row below is **UI implemented** (Prompt 01 and Prompt 02). None is Backend implemented, Integration configured or Verified live.
Evidence for each row: the route renders (browser tour, docs/TEST_MATRIX.md) and the view named in the last column exists.

## Omni Command

| ID | Screen | Route | In-app status | Needs | View |
| --- | --- | --- | --- | --- | --- |
| CMD-001 | Command center | `/` | UI ready | Nothing | custom: command-home |
| CMD-002 | JARVIS | `/command/jarvis` | Backend required | AI model provider, Model gateway | custom: jarvis |
| CMD-003 | Proactive intelligence | `/command/proactive` | Backend required | Execution workers, AI model provider | custom: proactive |
| CMD-004 | Projects | `/command/projects` | UI ready | Persistent storage | custom: projects |
| CMD-005 | Approvals & safety | `/command/approvals` | Backend required | Execution workers | custom: approvals |
| CMD-006 | Execution activity | `/command/activity` | Backend required | Execution workers | custom: activity |

## Omni Intelligence

| ID | Screen | Route | In-app status | Needs | View |
| --- | --- | --- | --- | --- | --- |
| INT-001 | Workspace | `/intelligence` | Backend required | AI model provider, Model gateway | custom: intelligence |
| INT-002 | Artifacts | `/intelligence/artifacts` | UI ready | Persistent storage | custom: artifacts |
| INT-003 | Model comparison | `/intelligence/compare` | Backend required | AI model provider, Model gateway | custom: compare |
| INT-004 | Conversation branches | `/intelligence/branches` | Backend required | AI model provider, Persistent storage | remote |
| INT-005 | Memory & context | `/intelligence/memory` | UI ready | Persistent storage | custom: memory |

## Omni Developer

| ID | Screen | Route | In-app status | Needs | View |
| --- | --- | --- | --- | --- | --- |
| DEV-001 | Workbench | `/developer` | Backend required | GitHub connection, Execution workers | custom: workbench |
| DEV-002 | Repositories | `/developer/repositories` | Connection not configured | GitHub connection | remote |
| DEV-003 | Pull requests | `/developer/pull-requests` | Connection not configured | GitHub connection | remote |
| DEV-004 | Issues | `/developer/issues` | Connection not configured | GitHub connection | remote |
| DEV-005 | Terminal | `/developer/terminal` | Backend required | Execution workers | console |
| DEV-006 | Builds & tests | `/developer/builds` | Backend required | Execution workers, GitHub connection | console |
| DEV-007 | Application preview | `/developer/preview` | Backend required | Execution workers, Hosting connection | console |
| DEV-008 | Deployments | `/developer/deployments` | Connection not configured | Hosting connection, GitHub connection | remote |
| DEV-009 | Environments | `/developer/environments` | Backend required | Encrypted credential vault, Hosting connection | remote |
| DEV-010 | Project instructions | `/developer/instructions` | UI ready | Persistent storage | editor |
| DEV-011 | Development missions | `/developer/history` | Backend required | Execution workers, GitHub connection | remote |
| DEV-012 | Developer overview | `/developer/overview` | Backend required | GitHub connection, Execution workers | custom: developer-overview |
| DEV-013 | Coding studio | `/developer/coding` | Backend required | Execution workers, GitHub connection | custom: coding-studio |
| DEV-014 | Development missions | `/developer/missions` | Backend required | Execution workers, AI model provider | custom: development-missions |
| DEV-015 | Code review | `/developer/review` | Backend required | Execution workers, AI model provider | custom: code-review |
| DEV-016 | Testing lab | `/developer/testing` | Backend required | Execution workers | custom: testing-lab |
| DEV-017 | Bug intelligence | `/developer/bugs` | Backend required | AI model provider, Persistent storage | custom: bug-intelligence |
| DEV-018 | Deployments | `/developer/deploy` | Connection not configured | Hosting connection, GitHub connection | custom: deployments |
| DEV-019 | Developer environments | `/developer/envs` | Backend required | Encrypted credential vault, Execution workers | custom: developer-environments |
| DEV-020 | Software factory | `/developer/factory` | Backend required | Execution workers, AI model provider | custom: software-factory |
| DEV-021 | Architecture explorer | `/developer/architecture` | Backend required | Execution workers, Persistent storage | custom: architecture-explorer |
| DEV-022 | Terminal sessions | `/developer/terminals` | Backend required | Execution workers | custom: terminal-sessions |
| DEV-023 | Execution environments | `/developer/exec-envs` | Backend required | Execution workers, Encrypted credential vault | custom: execution-environments |
| DEV-024 | Recovery center | `/developer/recovery` | Backend required | Execution workers, Persistent storage | custom: recovery-center |
| DEV-025 | Commercial readiness | `/developer/readiness` | Backend required | AI model provider, Execution workers | custom: commercial-readiness |
| DEV-026 | Development activity | `/developer/activity` | Backend required | Execution workers, Persistent storage | custom: development-activity |
| DEV-027 | Development memory | `/developer/memory` | Backend required | AI model provider, Persistent storage | custom: development-memory |
| DEV-028 | Dependencies | `/developer/deps` | Connection not configured | GitHub connection | custom: dependencies |
| DEV-029 | Developer documentation | `/developer/docs` | Backend required | AI model provider, Persistent storage | custom: developer-documentation |
| DEV-030 | Infrastructure connections | `/developer/infra` | Connection not configured | Hosting connection, Execution workers | custom: infrastructure-connections |
| DEV-031 | Developer settings | `/developer/settings` | UI ready | Nothing | custom: developer-settings |

## Omni Studio

| ID | Screen | Route | In-app status | Needs | View |
| --- | --- | --- | --- | --- | --- |
| STU-001 | Production | `/studio` | UI ready | Persistent storage, Media provider | custom: studio |
| STU-002 | Brands | `/studio/brands` | UI ready | Persistent storage | board |
| STU-003 | Campaigns | `/studio/campaigns` | UI ready | Persistent storage | board |
| STU-004 | Creative brief | `/studio/brief` | UI ready | Persistent storage | editor |
| STU-005 | Storyboard | `/studio/storyboard` | UI ready | Persistent storage, Media provider | board |
| STU-006 | Shot list | `/studio/shots` | UI ready | Persistent storage | board |
| STU-007 | Script | `/studio/script` | UI ready | Persistent storage | editor |
| STU-008 | Image | `/studio/image` | Connection not configured | Media provider | generator |
| STU-009 | Video | `/studio/video` | Connection not configured | Media provider | generator |
| STU-010 | Audio | `/studio/audio` | Connection not configured | Media provider | generator |
| STU-011 | Voice | `/studio/voice` | Connection not configured | Media provider | generator |
| STU-012 | Reels | `/studio/reels` | Connection not configured | Media provider | generator |
| STU-013 | Carousels | `/studio/carousels` | UI ready | Persistent storage | board |
| STU-014 | Timeline | `/studio/timeline` | Backend required | Media provider, Persistent storage | custom: timeline |
| STU-015 | Subtitles | `/studio/subtitles` | UI ready | Persistent storage | editor |
| STU-016 | Asset library | `/studio/assets` | Backend required | Persistent storage | remote |
| STU-017 | Review & quality | `/studio/review` | Backend required | Persistent storage | remote |
| STU-018 | Export center | `/studio/export` | Backend required | Execution workers, Persistent storage | remote |
| STU-019 | Publishing calendar | `/studio/calendar` | UI ready | Persistent storage, Social channel connection | board |
| STU-020 | Social channels | `/studio/channels` | Connection not configured | Social channel connection | remote |

## Omni Automation

| ID | Screen | Route | In-app status | Needs | View |
| --- | --- | --- | --- | --- | --- |
| AUT-001 | AI employees | `/automation` | Backend required | Agent runtime, AI model provider | custom: agents |
| AUT-002 | Mission control | `/automation/missions` | Backend required | Execution workers, AI model provider | custom: missions |
| AUT-003 | Scheduled tasks | `/automation/schedules` | Backend required | Execution workers | remote |
| AUT-004 | Automation library | `/automation/library` | Connection not configured | n8n connection | remote |
| AUT-005 | Event triggers | `/automation/triggers` | Backend required | Execution workers | remote |
| AUT-006 | Execution history | `/automation/history` | Backend required | Execution workers | remote |
| AUT-007 | Recovery & intervention | `/automation/recovery` | Backend required | Execution workers | remote |
| AUT-008 | Browser control | `/automation/browser` | Connection not configured | Cloud browser | custom: session-browser |
| AUT-009 | Computer control | `/automation/computer` | Connection not configured | Desktop companion app | custom: session-computer |
| AUT-010 | Phone control | `/automation/phone` | Connection not configured | Mobile companion app | custom: session-phone |
| AUT-011 | MUSE & external agents | `/automation/muse` | Connection not configured | MUSE connection | custom: muse |

## Omni Control

| ID | Screen | Route | In-app status | Needs | View |
| --- | --- | --- | --- | --- | --- |
| CTL-001 | System overview | `/control` | UI ready | Nothing | custom: control-home |
| CTL-002 | Connections | `/control/connections` | Integration pending | Encrypted credential vault, Connection gateway | custom: connections |
| CTL-003 | MCP servers | `/control/mcp` | Integration pending | Connection gateway, Desktop companion app | custom: mcp |
| CTL-004 | Claude configuration import | `/control/import` | UI ready | Connection gateway | custom: config-import |
| CTL-005 | Skills | `/control/skills` | Integration pending | Agent runtime, Package inspector | custom: skills |
| CTL-006 | Plugins | `/control/plugins` | Integration pending | Agent runtime, Package inspector | custom: plugins |
| CTL-007 | Model registry | `/control/models` | Backend required | AI model provider, Connection gateway | custom: models |
| CTL-008 | Credentials | `/control/credentials` | Backend required | Encrypted credential vault, Owner sign-in | custom: credentials |
| CTL-009 | Usage & budgets | `/control/usage` | Backend required | Model gateway | custom: usage |
| CTL-010 | Security center | `/control/security` | UI ready | Owner sign-in, Encrypted credential vault | custom: security |
| CTL-011 | Audit log | `/control/audit` | Backend required | Persistent storage, Owner sign-in | remote |
| CTL-012 | Permission policies | `/control/permissions` | UI ready | Agent runtime | custom: policies |
| CTL-013 | Infrastructure | `/control/infrastructure` | Connection not configured | Hosting connection, Execution workers | remote |
| CTL-014 | Settings | `/control/settings` | UI ready | Nothing | custom: settings |
| CTL-015 | Gateway | `/control/gateway` | Backend required | Model gateway, AI model provider, Encrypted credential vault | custom: gateway |
