# Trinity Omni — cinematic interface plan

## What you will get

One private web app that works on desktop, tablet and phone and feels like premium creative software, not an admin dashboard. It covers everything in your two documents (Prompt 01 and Prompt 02) as a complete, clickable interface, built in two stages so the foundation is solid before the advanced workspace is layered on top.

This stage is the interface only. Nothing will pretend to be connected, generated or running. Every screen says honestly what is ready and what still needs a later stage.

## Look and feel

- Colors: Trinity Black #000000, Graphite #161616, Trinity Orange #FF6A00, Editorial White #F4F3EF, Smoke #B3B3B3.
- Type: Archivo ExtraBold for headlines, Inter for the working interface, Cormorant Garamond Italic for a few editorial statements.
- Dark first, with a matching light theme prepared.
- Orange is used sparingly: active work, selected items, the main action on a screen.
- Subtle cinematic lighting behind key areas, thin precise lines, sharp or lightly rounded corners, generous space on overview screens and tighter density in working screens.
- Calm, short transitions; motion switches off for people who prefer reduced motion.
- No purple gradients, neon, heavy glass effects, robots, stock illustrations, filler charts or made-up numbers.

## How it is laid out

```text
Desktop
+------+--------------------------------------------+-----------+
| Side | Top bar: search, command palette, project,  |           |
| bar  | model, missions, approvals, health, usage   | Inspector |
| (6   +--------------------------------------------+ (context, |
| envs)|                                            | details,  |
|      |   Current environment and its sub-screens   | previews) |
|      |                                            |           |
+------+--------------------------------------------+-----------+

Phone
+--------------------------------+
| Project switcher     Alerts    |
|                                |
|   Full-screen workspace        |
|   (details open as sheets)     |
|                                |
+--------------------------------+
| Home  Chat  (Voice)  Missions  Approvals |
+--------------------------------+
```

The phone layout is its own design: voice, chat, active missions, approvals, project switching and creative previews come first, reachable with one hand.

## Stage 1 — Foundation (Prompt 01)

1. Design system: colors, fonts, spacing, lighting, light and dark themes, and the shared building blocks every screen reuses (status labels, empty states, error states, "not connected" states, "permission needed" states).
2. App frame: collapsible sidebar with an icon-only mode, top bar, command palette, global search, workspace and project switchers, model selector, notification center, approval center, active mission indicator, connection health, usage indicator, profile and settings, resizable right-side inspector, phone navigation, full keyboard navigation.
3. The six environments, each with its own sub-navigation and working screens:
   - Omni Command: welcome, central input, JARVIS entry, morning briefing, missions, projects, approvals, activity, agent status, connection health, quick actions, resume work.
   - Omni Intelligence: conversations, model and provider selection, message area ready for live answers, attachments, voice controls, skill, tool and agent selection, memory controls, artifacts, model comparison, branching, MUSE entry.
   - Omni Developer: repositories, branches, file explorer, code editor, change comparison, pull requests, issues, terminal, build and test output, preview, deployment, environments, mission history, plus phone-friendly code review.
   - Omni Studio: project library, brands, campaigns, brief, storyboard, shot list, script, image, video, audio and voice workspaces, asset library, timeline, reels, carousels, subtitles, review, quality check, revisions, export, publishing calendar, social channels.
   - Omni Automation: AI employee directory, agent creation wizard and settings, missions, timeline and dependencies, schedules, automation library, n8n connection, triggers, approval policies, history, failure recovery, human intervention.
   - Omni Control: provider marketplace, custom connections, MCP servers, skills, plugins, all service connections, credentials screen, model registry, usage and costs, budgets, security, audit log, permissions, system health, settings.
4. Shared systems used across environments:
   - One connection wizard that asks only for what the chosen connection type needs, with RelayModels ready as a template (https://api.relaymodels.com/v1). No key is ever stored in the app at this stage; the key field explains that secure storage arrives later.
   - Skills and plugins library with an install preview showing what would be added and which permissions it asks for. Nothing imported is ever run automatically.
   - Memory screens: global, personal, project, agent, conversation, business knowledge, documents, with source, date, owner and visibility on each record.
   - Projects as first-class items, with TRIAPP, TELESHOP, JARVIS and a creative campaign as templates clearly marked "Example".
   - Model registry that separates capabilities a provider claims from capabilities that have been verified.

## Stage 2 — Advanced workspace (Prompt 02)

Built on Stage 1, reusing its parts rather than duplicating them.

1. Three-panel intelligence workspace: navigation on the left, conversation in the middle, an adaptive panel on the right for artifacts, browser and computer sessions, code, logs, memory, previews and approvals. Panels resize, collapse, pin and go full screen; on phone they become full-screen views and bottom sheets.
2. Universal composer: minimal by default, expandable; typing, dictation, attachments, pasted screenshots and links; slash commands (/research, /build, /browser, /video and the rest) and @ references to agents, projects, skills, files and services, with suggestions as you type.
3. Mode selector: Ask, Research, Create, Build, Execute, Mission, Computer, Browser, Proactive, Voice, with automatic choice and manual override.
4. Easy skills: Add Skill, upload or paste, automatic inspection, preview, approve. Plus enable, disable, edit, duplicate, export, roll back, assign, test, and a visual skill editor.
5. Plugin marketplace and connector marketplace with a few-click connect flow, and an importer screen for existing Claude configuration that never shows credentials or runs commands.
6. Artifacts: create, edit, version, preview and export.
7. Proactive intelligence, mission control, JARVIS assistant, MUSE and external AI employees.
8. Browser, computer and phone control screens, including pairing, with phone limits stated accurately.
9. Approval and safety center, memory and context inspector, execution activity view, media provider connections.

## Honest behavior everywhere

- Every feature carries one clear label: UI ready, Backend required, Connection not configured, Demo preview, Integration pending, Verified live or Failed verification.
- Every important button does something real: a working action in the interface, a configuration screen, a move to another screen, or a clear explanation of what is still missing.
- An optional Demo mode, clearly labeled on screen while it is on, fills screens with sample content for visual review only.
- No sign-in in this stage, as your documents ask; the entry points for it are prepared. Until sign-in is added, anyone with the link to the published app could open it, so it holds no private information.

## Not included in this plan

Real AI answers, sign-in, secure key storage, real GitHub, Supabase, n8n or MUSE connections, real media generation, and desktop or phone companion apps. These belong to Prompts 03 to 15 and are recorded as pending.

## Final checks

Every main screen reviewed on desktop and phone sizes, keyboard navigation, loading and error states, all main buttons, no exposed secrets, nothing unconnected shown as live, and all project documents updated. Delivered with desktop and phone screenshots and a list of what remains.

## Technical details

- New TanStack Start web app (React, TypeScript strict, Tailwind, accessible primitives). Responsive web, no native app.
- Routes: `/` (Command), `/intelligence`, `/developer`, `/studio`, `/automation`, `/control`, each a layout route with nested child routes for its sub-screens; `/projects/$projectId`, `/memory`, `/missions`, `/approvals`, `/artifacts`, `/skills`, `/plugins`, `/connectors`, `/sessions/browser`, `/sessions/computer`, `/sessions/phone` for shared systems. Heavy screens (code editor, timeline, storyboard) lazy loaded; error boundaries per environment.
- Structure: `src/components/shell` (frame), `src/components/ui` (shared primitives), `src/features/<domain>` (command, intelligence, developer, studio, automation, control, connections, skills, plugins, memory, projects, missions, artifacts, approvals, sessions), `src/lib/contracts` (typed service contracts), `src/lib/api` (single client abstraction), `src/lib/registry` (capabilities, commands, connectors, models).
- One capability and command registry feeds the command palette, slash commands, @ references and mode selector, so there is a single source rather than separate engines.
- One connection model for all providers: id, provider, protocol, authentication type, credential reference (never the secret), discovered tools, requested versus verified capabilities, scopes, health, timeout, retry, budget.
- Service contracts are typed and labeled "pending backend"; the default implementation returns a "not configured" result, never a simulated success. Demo mode swaps in a clearly separate sample data source.
- No endpoints invented; no keys in code, browser storage or public environment variables.
- Design tokens in the global stylesheet; fonts loaded from Google Fonts; `prefers-reduced-motion` respected.
- Small tests for the rules that matter: registry resolution of slash commands, connection wizard fields per protocol, and status labeling never reporting "Verified live" without verification.
- Repository documents created and kept current: AGENTS.md, CLAUDE.md, README.md, CHANGELOG.md and `docs/` (OMNI_MASTER_BLUEPRINT, PROMPT_REGISTRY, IMPLEMENTATION_LEDGER, FEATURE_REGISTRY with stable ids and evidence-backed status, INTEGRATION_REGISTRY, DESIGN_SYSTEM, DECISION_LOG, KNOWN_ISSUES, TEST_MATRIX, NEXT_ACTIONS). Prompt 01 and Prompt 02 recorded separately; Prompt 03 not started.

## Optional ideas

- A short cinematic opening sequence the first time the app loads.
- Saving layout preferences (panel sizes, sidebar state) per device once sign-in exists.
