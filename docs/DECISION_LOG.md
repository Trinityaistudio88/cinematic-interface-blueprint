# Decision log

| Date | Decision | Why |
| --- | --- | --- |
| 2026-12-27 | Screens are registry data rendered by `/$env/$section` | 67 screens without 67 route files; one source for nav, palette, inspector, docs |
| 2026-12-27 | Shared systems (skills, plugins, connections, memory, missions, sessions) live inside environments rather than at top-level routes | Avoids duplicated navigation |
| 2026-12-27 | Owner-created records are kept in memory for the visit; only interface preferences use browser storage | No sign-in exists, so a shared database would expose private data |
| 2026-12-27 | Demo mode is off by default and never shows usage or cost figures | Truthful interface |
| 2026-12-27 | The connection wizard has no key input at all | Keys must go only to a future server-side vault |
| 2026-12-27 | Code editing uses a plain text area with line numbers | Avoids a heavy editor until real repositories are connected |
| 2026-12-27 | Prompts 01 and 02 built together at the owner's request | Owner approved a combined plan |

## 2026-12-27 — Prompt 03 and simplification

- Prompt 03 built from its title in Prompt 02; the owner declined to send a document.
- Navigation limited to six main screens per environment, rest under More; breadcrumb removed; mission and approval icons in the top bar appear only when there is something to show.
- Connection form reduced to one step; verification moved to a detail panel.
- Provider addresses are prefilled only where well known; otherwise the owner enters them.
- ZIP and public GitHub skill import run in the browser (read-only, nothing executed) instead of waiting for the server inspector.

## 2026-12-27 — Prompt 04 (skill/plugin OS)

- Catalog collection merges session + demo entries unconditionally so the marketplace is browsable without demo mode; other collections remain demo-gated.
- Agent capability bindings are separate records (`agentBindings`) rather than fields on `Agent`, matching the contract shape and allowing multiple bindings per agent in future.
- Skill effectiveness is computed client-side from `SkillUsageEvent` outcomes and owner ratings; no server scoring yet.
- Marketplace install creates a `Skill` or `Plugin` record with `marketplaceId`, `pinnedVersion`, `format`, `expandedTiers`, `agentLoadable`, `effectiveness`, `useCount`, `lastUsedAt` populated honestly (null/0 until runtime data exists).
- All new API surface (`searchCatalog`, `installFromCatalog`, `recordSkillUsage`, `computeSkillEffectiveness`, `agentRuntime.*`) returns typed `pending` results naming the missing backend requirement.
- `marketplace` added to `REQUIREMENTS` so screens can reference it in "Needed to go live" panels.

## 2026-12-27 — Prompt 05 (Omni Developer)

- 21 new developer screens appended to the existing 11-section DEVELOPER registry; IDs remain positional and append-only.
- New `developer-extended.tsx` module holds all Prompt 05 custom screens; existing `developer.tsx` Workbench remains the `index` screen.
- 19 new store collections added for repositories, devMissions, pullRequests, issues, bugs, deployments, executionEnvironments, terminalSessions, testResults, buildResults, archComponents, archEdges, developmentEvents, jobs, envVariables, codeChanges, reviewFindings, commits.
- `Commit` type uses `sha` as natural key; excluded from `IdentifiableCollectionKey` since it has no `id` field.
- 18 new service groups added to `OmniServices` covering repositories, files, branches, commits, diffs, pullRequests, issues, devMissions, workspaces, terminals, tests, builds, previews, deployments, security, recovery, evidence — all return typed `pending` results.
- 8 new requirement IDs added: `dev-runtime`, `git-provider`, `terminal-session`, `preview-hosting`, `ci-pipeline`, `database-dev`, `deployment-target`.
- Demo data extended with 18 new collection arrays containing realistic synthetic records for all developer domain entities.

## 2026-12-27 recovery
Restore the previously coherent session store and route ordering; retain new developer contracts; consolidate overlapping developer views; keep published history intact. Evidence and remaining gates: REPOSITORY_AUDIT_AND_IMPLEMENTATION_PLAN.md.

## 2027-01-02 — Private engine
The owner chose a private copy of the Trinity engine, with its own database, as the brain behind Jarvis. Model calls made there use the model set on that engine, not Lovable's gateway. Details: PRIVATE_ENGINE.md.
