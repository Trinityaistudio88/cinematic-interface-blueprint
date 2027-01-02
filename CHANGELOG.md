## Recovery audit (2026-12-27)
- Restored one coherent store, package management and route registry.
- Consolidated incompatible developer views with explicit backend blockers, retained service contracts.
- Added bounded extension input handling, negative tests and production implementation gates.

# CHANGELOG

All notable changes to the Trinity Omni project will be documented in this file.

## [Unreleased]

### Added

- Starter skill library: 14 text-only skills with one-tap add on Control > Skills (session only; no agent runtime yet).
- Skill directory: 62 searchable third-party links on Control > Skills (links only, nothing installed).
- Starter skills 2.0: every skill now has a full workflow, templates and quality checks.
- **Prompt 05: Omni Developer environment** — complete frontend implementation with 20 new screens covering repository management, coding studio, development missions, code review, testing, bug intelligence, deployments, environments, software factory, architecture explorer, terminal sessions, execution environments, recovery center, commercial readiness, development activity, development memory, dependencies, documentation, infrastructure connections, and developer settings
- Developer API service contracts for repositories, files, branches, commits, diffs, pull requests, issues, dev missions, workspaces, terminals, tests, builds, previews, deployments, security, recovery, and evidence
- New contracts for Repository, Branch, PullRequest, ReviewFinding, Issue, DevMission, Workspace, TerminalSession, TestResult, BuildResult, Preview, Deployment, and related types
- Extended session store with developer domain collections (repositories, branches, commits, pullRequests, issues, devMissions, workspaces, terminals, tests, builds, previews, deployments, securityFindings, recoveryPoints, evidence, architectureNodes, architectureEdges, dependencies, developerDocs, infrastructureConnections)
- 20 new custom screen components in `developer-extended.tsx` with full UI implementation
- Registry updates for 20 new developer sections with appropriate requirements

### Changed
- `src/lib/api/client.ts` — added complete developer service group with pending() implementations for all backend operations
- `src/lib/contracts/index.ts` — added Developer domain section with 30+ new types and interfaces
- `src/lib/store/omni-store.ts` — extended Collections interface and emptyCollections() with developer domain
- `src/lib/registry/environments.ts` — added 20 new sections to DEVELOPER environment (28 total)
- `src/features/screens/index.tsx` — added 20 new custom screen mappings
- `docs/FEATURE_REGISTRY.md` — regenerated with Prompt 05 screens (DEV-012 through DEV-031)

### Fixed
- `.gitignore` — restored proper gitignore content after test pollution

## [Previous]

### Added
- **Prompt 04: Skill/plugin operating system** — skills and plugins management screens
- **Prompt 03: Intelligence workspace** — artifacts, model comparison, conversation branches, memory
- **Prompt 02: Automation environment** — AI employees, mission control, browser/computer/phone control, MUSE integration
- **Prompt 01: Foundation** — command center, JARVIS, proactive intelligence, projects, approvals, activity

- Owner chat with saved history, read-only GitHub and authenticator setup (see docs/OWNER_SETUP.md). Migration 0002 is proposed, not applied.
- Project edit and delete (proposed migration 0003) and structured request logging with trace ids.
- Background missions that read and draft (proposed migration 0004, `workers/mission-runner`).
