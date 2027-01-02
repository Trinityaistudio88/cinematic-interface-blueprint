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
  "private-engine": {
    label: "Private engine",
    detail:
      "Your own copy of the Trinity engine, which keeps conversations and talks to the AI model.",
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
  storage: {
    label: "Persistent storage",
    detail: "A database so work is kept between visits and across devices.",
    template: "supabase",
  },
  github: {
    label: "GitHub connection",
    detail: "Access to your repositories, pull requests and issues.",
    template: "github",
  },
  supabase: {
    label: "Supabase project connection",
    detail: "Access to a Supabase project's database and settings.",
    template: "supabase",
  },
  n8n: {
    label: "n8n connection",
    detail: "Access to your n8n workflows and triggers.",
    template: "n8n",
  },
  hosting: {
    label: "Hosting connection",
    detail: "Vercel, Render or Contabo for deployments and infrastructure.",
    template: "vercel",
  },
  "media-provider": {
    label: "Media provider",
    detail: "A provider for image, video, audio or voice generation.",
    template: "media-provider",
  },
  "social-channel": {
    label: "Social channel connection",
    detail: "A connected social account for scheduling and publishing.",
    template: "social-channel",
  },
  "execution-worker": {
    label: "Execution workers",
    detail: "Server workers that run missions, terminals, builds and schedules.",
    template: null,
  },
  "agent-runtime": {
    label: "Agent runtime",
    detail: "The service that loads skills and tools and runs agents.",
    template: null,
  },
  "package-inspector": {
    label: "Package inspector",
    detail: "A server sandbox that unpacks and security-checks skills and plugins.",
    template: null,
  },
  muse: {
    label: "MUSE connection",
    detail: "An authenticated connection to the external MUSE worker.",
    template: "muse",
  },
  "cloud-browser": {
    label: "Cloud browser",
    detail: "An authorized remote browser the system can operate.",
    template: "cloud-browser",
  },
  "desktop-companion": {
    label: "Desktop companion app",
    detail: "A paired app on your computer. It does not exist yet.",
    template: "desktop-companion",
  },
  "mobile-companion": {
    label: "Mobile companion app",
    detail: "A paired app on your phone. It does not exist yet.",
    template: "mobile-companion",
  },
  marketplace: {
    label: "Marketplace index",
    detail: "A catalog of candidate skills and plugins.",
    template: null,
  },
  "dev-runtime": {
    label: "Development runtime",
    detail:
      "Server-side service that orchestrates repositories, missions, builds, tests, deployments and recovery.",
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
