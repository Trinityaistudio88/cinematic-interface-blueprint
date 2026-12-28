import { createContext, useContext, type ReactNode } from "react";

import { useOmniStore, type Collections } from "./omni-store";
import { DEMO_COLLECTIONS } from "./demo-collections";

interface OmniContextValue {
  collections: Collections;
  selectedProjectId: string | null;
  setSelectedProjectId: (id: string | null) => void;
  add: <K extends keyof Collections>(key: K, item: Collections[K][number]) => void;
  patch: <K extends keyof Collections>(key: K, id: string, patch: Partial<Collections[K][number]>) => void;
  remove: <K extends keyof Collections>(key: K, id: string) => void;
  reset: () => void;
}

const OmniContext = createContext<OmniContextValue | null>(null);

export function OmniProvider({ children }: { children: ReactNode }) {
  const store = useOmniStore();

  const value: OmniContextValue = {
    collections: store.collections,
    selectedProjectId: store.selectedProjectId,
    setSelectedProjectId: (id) => useOmniStore.setState({ selectedProjectId: id }),
    add: store.add,
    patch: store.patch,
    remove: store.remove,
    reset: store.reset,
  };

  return <OmniContext.Provider value={value}>{children}</OmniContext.Provider>;
}

export function useOmni() {
  const ctx = useContext(OmniContext);
  if (!ctx) throw new Error("useOmni must be used within OmniProvider");
  return ctx;
}

export function useOmniState() {
  return useOmniStore();
}

export function useCollections() {
  return useOmniStore((s) => s.collections);
}
