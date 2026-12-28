/** Things a screen can depend on. Each maps to a connector template or a future service. */
export const REQUIREMENTS = {
  "model-provider": {
    label: "AI model provider",
    detail: "A connected provider such as RelayModels or any OpenAI-compatible API.",
    template: "relaymodels",
  },
  "model-gateway": {
    label: "Model gateway",
    detail: "Server-side routing that sends requests to your providers and tracks usage.",
    template: null,
  },
  "connection-gateway": {
    label: "Connection gateway",
    detail: "Server-side service that tests connections and discovers models and tools.",
    template: null,
  },
  "credential-vault": {
    label: "Encrypted credential vault",
    detail: "Secure server-side storage for keys. Keys are never kept in the browser.",
    template: null,
  },
  "sign-in": {
    label: "Owner sign-in",
    detail: "Account sign-in so private data belongs to you alone.",
    template: null,
  },
  "persistent-storage": {
    label: "Persistent storage",
    detail: "A database so your conversations, projects and settings survive a reload.",
    template: "supabase",
  },
  "github": {
    label: "GitHub connection",
    detail: "Read repositories, branches, pull requests and issues.",
    template: "github",
  },
  "hosting": {
    label: "Hosting connection",
    detail: "Deploy applications and check what is live.",
    template: "vercel",
  },
  "supabase": {
    label: "Supabase project connection",
    detail: "Read schema, tables and edge functions for linked projects.",
    template: "supabase",
  },
  "storage": {
    label: "File storage",
    detail: "Store uploaded files, exports and generated assets.",
    template: "s3",
  },
  "n8n": {
    label: "n8n connection",
    detail: "Discover workflows and trigger them from missions.",
    template: "n8n",
  },
  "muse": {
    label: "MUSE connection",
    detail: "Route work to MUSE and other external agents.",
    template: "muse",
  },
  "media-provider": {
    label: "Media provider",
    detail: "Generate or edit images, video, audio and voice.",
    template: "replicate",
  },
  "browser": {
    label: "Cloud browser",
    detail: "A remote browser session the AI can operate.",
    template: null,
  },
  "desktop-companion": {
    label: "Desktop companion app",
    detail: "A small app on your computer for local files and desktop control.",
    template: null,
  },
  "mobile-companion": {
    label: "Mobile companion app",
    detail: "A phone app for voice, notifications and device control.",
    template: null,
  },
  "agent-runtime": {
    label: "Agent runtime",
    detail: "Server-side agents that execute missions, skills and tools.",
    template: null,
  },
  "execution-worker": {
    label: "Execution workers",
    detail: "Sandboxed machines that run commands, builds, tests and agents.",
    template: null,
  },
  "package-inspector": {
    label: "Package inspector",
    detail: "Server-side scanner for uploaded skills, plugins and config files.",
    template: null,
  },
  "marketplace": {
    label: "Marketplace index",
    detail: "A catalog of installable skills and plugins with metadata and compatibility.",
    template: null,
  },
  "dev-runtime": {
    label: "Development runtime",
    detail: "Server-side service that orchestrates repositories, missions, builds, tests, deployments and recovery.",
    template: null,
  },
  "git-provider": {
    label: "Git provider",
    detail: "GitHub, GitLab, Bitbucket or self-hosted Git for repository operations.",
    template: "github",
  },
  "terminal-session": {
    label: "Terminal sessions",
    detail: "Persistent terminal sessions on execution environments with full session management.",
    template: null,
  },
  "preview-hosting": {
    label: "Preview hosting",
    detail: "Ephemeral preview deployments for branches and pull requests.",
    template: null,
  },
  "ci-pipeline": {
    label: "CI pipeline",
    detail: "Continuous integration for automated testing, building and deployment.",
    template: null,
  },
  "database-dev": {
    label: "Database development",
    detail: "Database migrations, schema management and development environments.",
    template: "supabase",
  },
  "deployment-target": {
    label: "Deployment target",
    detail: "Production hosting target for application deployments.",
    template: "vercel",
  },
} as const;

export type RequirementId = keyof typeof REQUIREMENTS;
