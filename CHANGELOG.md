# Changelog

## 2026-12-27 — Prompt 01 and Prompt 02 (frontend)

- Design system (Trinity Black, Graphite, Orange, Editorial White, Smoke; Archivo, Inter, Cormorant Garamond), dark primary with light theme.
- Application shell: collapsible sidebar, top bar, command palette, project switcher, model selector, notifications, approvals, health, usage, inspector, phone navigation with voice.
- Six environments with 67 registered screens.
- Intelligence and Context implemented on demo data: chat with tools, artifacts, artifacts review, files, context, references, evidence, connected projects, models, billing, history, tasks, routines, memory, agents, automations, repositories, deployments, database, usage, settings.
- Frontend rules: feature IDs positional and append-only; screens registered in `environments.ts`; every backend call goes through `services` in `src/lib/api/client.ts` returning typed unavailable results; secrets never in the frontend.
- 13 automated tests, typecheck, tests and build pass; browser tour documented in `docs/TEST_MATRIX.md`.

## 2026-12-27 — Prompt 03 (frontend) and Prompt 04 (skill/plugin OS)

- Registry-driven screens for all 16 new Prompt 03 screens (Gateway, Credentials, Connectors, Skills, Tools, Agents, Plugins, Marketplace, Execution Environments, Connections, Usage and Budget, Provider Health, Recovery, Audit and Settings expanded).
- Frontend-only: no external service is called. Where a service would be needed, the UI explains it is not configured and shows a connection or retry path.
- Skill/plugin OS contracts added to `src/lib/contracts/index.ts`: CatalogEntry, SkillUsageEvent, AgentCapabilityBinding, SkillPluginManifest, ImportedPackage.
- 19 new store collections added to `omni-store.ts`: catalog, skillUsage, agentBindings, importedPackages, skillDrafts, pluginDrafts, skillVersions, skillReviews, skillMetrics, skillPermissions, skillSchedules, skillTemplates, pluginComponents, pluginVersions, pluginReviews, pluginMetrics, pluginDependencies, pluginInstallations, pluginConflicts.
- 8 new screens added to `environments.ts` (Skill Studio, Skill Library, Skill Marketplace, Skill Performance, Skill Permissions, Plugin Studio, Plugin Marketplace, Plugin Dependencies).
- 21 new service groups added to `api/client.ts` (skills, plugins, catalog, marketplace, skillUsage, agentBindings, imports, etc.) — all return `pending()` results.
- 8 new automated tests added in `src/test/prompt04.test.ts`.
- Docs updated: FEATURE_REGISTRY.md, IMPLEMENTATION_LEDGER.md, TEST_MATRIX.md, KNOWN_ISSUES.md, NEXT_ACTIONS.md, DECISION_LOG.md.

## 2026-12-27 — Prompt 05 (OMNI Developer)

- 21 new screens added to `developer-extended.tsx`: DeveloperOverview, CodingStudio, DevelopmentMissions, CodeReview, TestingLab, BugIntelligence, Deployments, DeveloperEnvironments, SoftwareFactory, ArchitectureExplorer, TerminalSessions, ExecutionEnvironments, RecoveryCenter, CommercialReadiness, DevelopmentActivity, DevelopmentMemory, Dependencies, DeveloperDocumentation, InfrastructureConnections, DeveloperSettings.
- 32 DEVELOPER sections now registered in `environments.ts` (was 11).
- 18 new service groups added to `api/client.ts`: repositories, files, branches, commits, diffs, pullRequests, issues, devMissions, workspaces, terminals, tests, builds, previews, deployments, security, recovery, evidence.
- 19 new store collections added: repositories, branches, commits, pullRequests, issues, devMissions, workspaces, terminals, tests, builds, previews, deployments, securityFindings, recoveryPoints, evidence, architectureNodes, architectureEdges, dependencies, developerDocs.
- 30+ new contract types added to `contracts/index.ts`.
- 8 new automated tests added in `src/test/prompt05.test.ts`.
- All screens use honest `pending()` results — no fake success states.
- Docs updated: PROMPT_REGISTRY.md (P05 row), IMPLEMENTATION_LEDGER.md (88 screens), TEST_MATRIX.md, KNOWN_ISSUES.md (5 new bullets), NEXT_ACTIONS.md, DECISION_LOG.md.
- Typecheck, tests and build all pass.