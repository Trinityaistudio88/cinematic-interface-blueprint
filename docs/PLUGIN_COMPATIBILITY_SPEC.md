# Plugin compatibility

- Format: `.claude-plugin/plugin.json` manifest. Parser: `parsePluginManifest`. Install preview shows what it adds (skills, agents, commands, MCP servers, hooks), permissions, credentials and scripts.
- Compatibility is explicit: compatible, partial or unknown. Anthropic-specific hooks are not assumed to work.
- Works now: manifest upload or paste, preview, enable, disable, remove. Pending: ZIP and GitHub plugin packages, marketplace feeds, version pinning with update review, execution.
