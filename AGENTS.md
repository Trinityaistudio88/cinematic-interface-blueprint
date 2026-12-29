<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Trinity Omni project rules

Read `docs/NEXT_ACTIONS.md` and `docs/IMPLEMENTATION_LEDGER.md` before changing anything. Work proceeds one numbered prompt at a time; update the `docs/` files with every prompt.

- Screens are data: add or change a screen in `src/lib/registry/environments.ts`, never as a new route file. Why: one registry feeds routes, navigation, palette, inspector and the feature registry.
- Feature IDs come from list position; only append to an environment's list. Why: IDs must stay stable. Regenerate `docs/FEATURE_REGISTRY.md` with `bun scripts/generate-feature-registry.ts`.
- Routes are `/` plus `/$env`, `/$env/` and `/$env/$section`; custom screens live in `src/features/screens` and are registered in its `index.tsx`. Why: lazy loading per screen without route sprawl.
- Every backend call goes through `services` in `src/lib/api/client.ts`, which returns a typed "not available" result until implemented. Never simulate success. Why: truthful interface.
- Slash commands, modes and capabilities resolve through `src/lib/registry/commands.ts` only. Why: one intelligence surface, no per-feature engines.
- All providers use the one `Connection` contract and `PROTOCOL_FIELDS` in `src/lib/registry/connectors.ts`. Why: provider independence.
- Owner-created records live in the session store (`src/lib/store/omni-store.ts`); demo records stay in `demo-data.ts` and carry `origin: "demo"`. Why: demo content must never mix with real data.
- No key or secret is ever typed, stored or shown in the frontend. Imported scripts and commands are never executed. Why: security rules from the owner.
- Colors, fonts and effects are tokens in `src/styles.css`; components use semantic classes only. Why: one design system, light and dark.
- An environment shows at most six screens in its main row (`PRIMARY_SECTIONS` in `environments.ts`); every other screen sits under "More". Why: the owner asked for an interface that is easy to manage.
- Routing order, capability evidence and verification checks are pure rules in `src/lib/registry/gateway.ts`; requests may only route to verified, unpaused connections. Why: one gateway rule set, testable without a backend.
- Forms show only what is required; optional settings go under a collapsed "More options" with defaults. Why: zero-friction setup.


- G1 persistence uses only public.omni_g1 with admin-controlled owner membership, private tables and atomic audit; never expose private mutation helpers or integrate a second auth stack. Why: one owner-only persistence boundary.
