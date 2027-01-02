# Intelligence workspace

Files: `src/features/screens/intelligence.tsx`, `src/features/intelligence/composer.tsx`, registry `src/lib/registry/commands.ts`.

- Three resizable panels on desktop (navigation, conversation, adaptive panel); full-screen views on phones.
- Composer: modes, slash commands, @ references, attachments (names only), dictation. Sending calls `services.intelligence.send`, which reaches the owner's [private engine](PRIVATE_ENGINE.md), and shows why when nothing was sent.
- Messages render Markdown, tables, code and mathematical expressions (`src/components/omni/markdown.tsx`).
- Built: pin, archive, search, export. Not built: folders, favorites, branching actions, streaming, citations, media playback in messages.
- No hidden reasoning is shown; `Message.evidence` carries only observable facts.
