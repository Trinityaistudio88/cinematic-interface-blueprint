# Known issues and limits

- No backend: no AI answers, sign-in, vault, storage, GitHub, n8n, media generation or execution. Work is lost on reload.
- No sign-in: a published app is open to anyone with the link.
- Skill import from private GitHub repositories and marketplaces, and plugin packages as ZIP, are not available. ZIP skills are only listed and read, not security-scanned.
- Connection checks, key storage, provider sign-in, model and tool discovery and gateway routing all report that the server side is missing.
- Many list screens (repositories, pull requests, deployments, audit log and similar) show table structure and requirements only.
- Voice dictation depends on the browser's speech recognition and was not checked with a real microphone.
- Automatic skill selection, conflict resolution and effectiveness tracking have no interface beyond the per-skill activation setting.
- Conversation folders, favorites and branching actions are not built; pin, archive, search and export are.
- Desktop and mobile companion apps do not exist.
- No automated accessibility audit was run; keyboard and labels were built in but not exhaustively verified.
- Light theme was implemented through tokens but not reviewed screen by screen.
