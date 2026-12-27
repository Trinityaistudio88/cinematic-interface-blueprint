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
