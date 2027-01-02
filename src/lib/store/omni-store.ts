/**
 * Session store. Frontend-only phase: everything the owner creates lives in memory for
 * this visit and is labeled as such. Only interface preferences are kept in the browser.
 * Demo records are held separately and merged in only while Demo mode is on.
 */
import { useMemo, useSyncExternalStore } from "react";

import type {
  ActivityEvent,
  Agent,
  Approval,
  Artifact,
  BoardCard,
  Connection,
  Conversation,
  MemoryRecord,
  Mission,
  ModelEntry,
  Plugin,
  Project,
  Skill,
} from "@/lib/contracts";
import { DEFAULT_GATEWAY, type GatewaySettings } from "@/lib/registry/gateway";
import { DEMO, EXAMPLE_PROJECTS } from "./demo-data";

export interface Collections {
  connections: Connection[];
  models: ModelEntry[];
  projects: Project[];
  agents: Agent[];
  missions: Mission[];
  approvals: Approval[];
  skills: Skill[];
  plugins: Plugin[];
  memory: MemoryRecord[];
  artifacts: Artifact[];
  conversations: Conversation[];
  activity: ActivityEvent[];
}
export type CollectionKey = keyof Collections;

export interface Preferences {
  demo: boolean;
  theme: "dark" | "light";
  reducedMotion: boolean;
  sidebarCollapsed: boolean;
  inspectorOpen: boolean;
  ownerName: string;
}

export type PolicyChoice = "ask" | "allow" | "block";

export interface OmniState {
  prefs: Preferences;
  session: Collections;
  demo: Collections;
  docs: Record<string, string>;
  boards: Record<string, BoardCard[]>;
  policies: Record<string, PolicyChoice>;
  gateway: GatewaySettings;
  activeProjectId: string | null;
  activeModelId: string | null;
  paletteOpen: boolean;
  /** Text handed to the composer from elsewhere (command center, voice, palette). */
  draft: string;
}

const emptyCollections = (): Collections => ({
  connections: [],
  models: [],
  projects: [],
  agents: [],
  missions: [],
  approvals: [],
  skills: [],
  plugins: [],
  memory: [],
  artifacts: [],
  conversations: [],
  activity: [],
});

const DEFAULT_PREFS: Preferences = {
  demo: false,
  theme: "dark",
  reducedMotion: false,
  sidebarCollapsed: false,
  inspectorOpen: false,
  ownerName: "",
};

const initialState: OmniState = {
  prefs: DEFAULT_PREFS,
  session: emptyCollections(),
  demo: { ...emptyCollections(), ...DEMO },
  docs: {},
  boards: {},
  policies: {},
  gateway: DEFAULT_GATEWAY,
  activeProjectId: null,
  activeModelId: null,
  paletteOpen: false,
  draft: "",
};

let state: OmniState = initialState;
const listeners = new Set<() => void>();
const PREFS_KEY = "trinity-omni.preferences";

function set(next: OmniState): void {
  state = next;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getOmniState(): OmniState {
  return state;
}

export function useOmniState(): OmniState {
  return useSyncExternalStore(subscribe, getOmniState, () => initialState);
}

/** Records the owner should see: example templates, demo records (Demo mode only), session records. */
export function useCollection<K extends CollectionKey>(key: K): Collections[K] {
  const current = useOmniState();
  const session = current.session[key];
  const demo = current.demo[key];
  const demoOn = current.prefs.demo;
  return useMemo(() => {
    const examples = key === "projects" ? (EXAMPLE_PROJECTS as Collections[K]) : [];
    return [...examples, ...(demoOn ? demo : []), ...session] as Collections[K];
  }, [key, session, demo, demoOn]);
}

export function usePrefs(): Preferences {
  return useOmniState().prefs;
}

/** Client-only id. Call from event handlers or effects, never at module scope. */
export function newId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export const omni = {
  /** Swap in what the server holds, keeping everything created only for this visit. */
  replacePersisted<K extends "projects" | "conversations" | "missions">(
    key: K,
    rows: Collections[K],
  ): void {
    const current = state.session[key] as Array<Collections[K][number]>;
    const incoming = rows.filter((row) => row.origin === "persisted");
    const ids = new Set(incoming.map((row) => row.id));
    const next = [
      ...current.filter((row) => row.origin !== "persisted" && !ids.has(row.id)),
      ...incoming,
    ] as Collections[K];
    const stale =
      key === "projects" &&
      current.some((p) => p.origin === "persisted" && p.id === state.activeProjectId) &&
      !next.some((p) => p.id === state.activeProjectId);
    set({
      ...state,
      activeProjectId: stale ? null : state.activeProjectId,
      session: { ...state.session, [key]: next },
    });
  },
  find<K extends CollectionKey>(key: K, id: string): Collections[K][number] | undefined {
    return (state.session[key] as Array<Collections[K][number]>).find((item) => item.id === id);
  },
  /** The engine's list wins; what only this visit knows (pins, project, loaded messages) is kept. */
  replacePersistedConversations(
    list: Array<Pick<Conversation, "id" | "title" | "updatedAt">>,
  ): void {
    const current = new Map(state.session.conversations.map((item) => [item.id, item]));
    const ids = new Set(list.map((item) => item.id));
    const saved = list.map((item): Conversation => ({
      projectId: null,
      pinned: false,
      archived: false,
      messages: [],
      ...current.get(item.id),
      ...item,
      origin: "persisted",
    }));
    const drafts = state.session.conversations.filter(
      (item) => item.origin !== "persisted" && !ids.has(item.id),
    );
    set({ ...state, session: { ...state.session, conversations: [...drafts, ...saved] } });
  },
  /** Load interface preferences saved in this browser. Call once after hydration. */
  hydratePrefs(): void {
    try {
      const raw = window.localStorage.getItem(PREFS_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw) as Partial<Preferences>;
      set({ ...state, prefs: { ...DEFAULT_PREFS, ...saved } });
    } catch {
      /* unreadable preferences are ignored */
    }
  },
  setPrefs(patch: Partial<Preferences>): void {
    const prefs = { ...state.prefs, ...patch };
    set({ ...state, prefs });
    try {
      window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {
      /* storage unavailable: preference applies for this visit only */
    }
  },
  setPalette(open: boolean): void {
    set({ ...state, paletteOpen: open });
  },
  setDraft(draft: string): void {
    set({ ...state, draft });
  },
  setActiveProject(id: string | null): void {
    set({ ...state, activeProjectId: id });
  },
  setActiveModel(id: string | null): void {
    set({ ...state, activeModelId: id });
  },
  add<K extends CollectionKey>(key: K, item: Collections[K][number]): void {
    const list = [...state.session[key], item] as Collections[K];
    set({ ...state, session: { ...state.session, [key]: list } });
  },
  /** Patch a record wherever it lives (session or demo). */
  patch<K extends CollectionKey>(key: K, id: string, patch: Partial<Collections[K][number]>): void {
    const apply = (list: Collections[K]): Collections[K] =>
      list.map((item) => (item.id === id ? { ...item, ...patch } : item)) as Collections[K];
    set({
      ...state,
      session: { ...state.session, [key]: apply(state.session[key]) },
      demo: { ...state.demo, [key]: apply(state.demo[key]) },
    });
  },
  remove<K extends CollectionKey>(key: K, id: string): void {
    const drop = (list: Collections[K]): Collections[K] =>
      list.filter((item) => item.id !== id) as Collections[K];
    set({
      ...state,
      session: { ...state.session, [key]: drop(state.session[key]) },
      demo: { ...state.demo, [key]: drop(state.demo[key]) },
    });
  },
  setDoc(key: string, value: string): void {
    set({ ...state, docs: { ...state.docs, [key]: value } });
  },
  addCard(boardKey: string, card: BoardCard): void {
    const cards = [...(state.boards[boardKey] ?? []), card];
    set({ ...state, boards: { ...state.boards, [boardKey]: cards } });
  },
  moveCard(boardKey: string, id: string, column: string): void {
    const cards = (state.boards[boardKey] ?? []).map((card) =>
      card.id === id ? { ...card, column } : card,
    );
    set({ ...state, boards: { ...state.boards, [boardKey]: cards } });
  },
  removeCard(boardKey: string, id: string): void {
    const cards = (state.boards[boardKey] ?? []).filter((card) => card.id !== id);
    set({ ...state, boards: { ...state.boards, [boardKey]: cards } });
  },
  setGateway(patch: Partial<GatewaySettings>): void {
    set({ ...state, gateway: { ...state.gateway, ...patch } });
  },
  setPolicy(key: string, choice: PolicyChoice): void {
    set({ ...state, policies: { ...state.policies, [key]: choice } });
  },
};
