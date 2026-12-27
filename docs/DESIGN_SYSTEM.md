# Design system

Tokens live in `src/styles.css`. Components use semantic classes only.

| Token | Value | Use |
| --- | --- | --- |
| Trinity Black | #000000 | Dark canvas (`background`) |
| Graphite | #161616 | Raised surfaces (`card`, `surface-raised`) |
| Trinity Orange | #FF6A00 | `primary`: active execution, key action, selection. Used sparingly |
| Editorial White | #F4F3EF | Text on dark, light canvas |
| Smoke | #B3B3B3 | Secondary text (`muted-foreground`) |

Type: Archivo ExtraBold (`headline`, `font-display`), Inter (`font-sans`), Cormorant Garamond Italic (`statement`, `font-serif`, selective).

Utilities: `eyebrow`, `headline`, `statement`, `cine-light` (key light), `cine-grid` (canvas grid), `pulse-dot`, `rise-in`.

Rules: dark first with a coherent light theme; radius 4px; hairline borders (`line`, `line-strong`); no purple gradients, neon, heavy glass, robots, stock illustration, filler charts or made-up numbers; motion is short and off under reduced motion (device setting or Settings).

Phone: its own layout with bottom navigation (Home, Chat, Voice, Missions, Approvals); panels become sheets.
