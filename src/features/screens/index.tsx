import { type ComponentType, lazy, type LazyExoticComponent } from "react";

import type { Section } from "@/lib/registry/environments";

export type ScreenComponent = ComponentType<{ section: Section }>;

const pick = <M, K extends keyof M>(load: () => Promise<M>, key: K) =>
  lazy(async () => ({ default: (await load())[key] as ScreenComponent }));

/** Custom screens, loaded only when opened. Keys match SectionView "custom" keys in the registry. */
export const CUSTOM_SCREENS: Record<string, LazyExoticComponent<ScreenComponent>> = {
  "command-home": pick(() => import("./command"), "CommandHome"),
  jarvis: pick(() => import("./command"), "Jarvis"),
  proactive: pick(() => import("./command"), "Proactive"),
  projects: pick(() => import("./command"), "Projects"),
  approvals: pick(() => import("./command"), "Approvals"),
  activity: pick(() => import("./command"), "ActivityLog"),
  policies: pick(() => import("./command"), "Policies"),
  intelligence: pick(() => import("./intelligence"), "Workspace"),
  compare: pick(() => import("./intelligence"), "Compare"),
  artifacts: pick(() => import("./artifacts"), "Artifacts"),
  memory: pick(() => import("./memory"), "Memory"),
  workbench: pick(() => import("./developer"), "Workbench"),
  "developer-overview": pick(() => import("./developer-extended"), "DeveloperOverview"),
  "coding-studio": pick(() => import("./developer-extended"), "CodingStudio"),
  "dev-missions": pick(() => import("./developer-extended"), "DevelopmentMissions"),
  "code-review": pick(() => import("./developer-extended"), "CodeReview"),
  "testing-lab": pick(() => import("./developer-extended"), "TestingLab"),
  "bug-intelligence": pick(() => import("./developer-extended"), "BugIntelligence"),
  deployments: pick(() => import("./developer-extended"), "Deployments"),
  "dev-environments": pick(() => import("./developer-extended"), "DeveloperEnvironments"),
  "software-factory": pick(() => import("./developer-extended"), "SoftwareFactory"),
  "architecture-explorer": pick(() => import("./developer-extended"), "ArchitectureExplorer"),
  "terminal-sessions": pick(() => import("./developer-extended"), "TerminalSessions"),
  "execution-environments": pick(() => import("./developer-extended"), "ExecutionEnvironments"),
  "recovery-center": pick(() => import("./developer-extended"), "RecoveryCenter"),
  "commercial-readiness": pick(() => import("./developer-extended"), "CommercialReadiness"),
  "development-activity": pick(() => import("./developer-extended"), "DevelopmentActivity"),
  "development-memory": pick(() => import("./developer-extended"), "DevelopmentMemory"),
  dependencies: pick(() => import("./developer-extended"), "Dependencies"),
  "developer-documentation": pick(() => import("./developer-extended"), "DeveloperDocumentation"),
  "infrastructure-connections": pick(() => import("./developer-extended"), "InfrastructureConnections"),
  "developer-settings": pick(() => import("./developer-extended"), "DeveloperSettings"),
  studio: pick(() => import("./studio"), "Studio"),
  timeline: pick(() => import("./studio"), "Timeline"),
  agents: pick(() => import("./automation"), "Agents"),
  missions: pick(() => import("./automation"), "Missions"),
  "session-browser": pick(() => import("./automation"), "BrowserSession"),
  "session-computer": pick(() => import("./automation"), "ComputerSession"),
  "session-phone": pick(() => import("./automation"), "PhoneSession"),
  muse: pick(() => import("./automation"), "Muse"),
  "control-home": pick(() => import("./control"), "ControlHome"),
  models: pick(() => import("./control"), "Models"),
  usage: pick(() => import("./control"), "Usage"),
  security: pick(() => import("./control"), "Security"),
  settings: pick(() => import("./control"), "SettingsScreen"),
  connections: pick(() => import("./connections"), "Connections"),
  mcp: pick(() => import("./connections"), "McpServers"),
  "config-import": pick(() => import("./connections"), "ConfigImport"),
  gateway: pick(() => import("./gateway"), "Gateway"),
  credentials: pick(() => import("./gateway"), "Credentials"),
  skills: pick(() => import("./packages"), "Skills"),
  plugins: pick(() => import("./packages"), "Plugins"),
};
