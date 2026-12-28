import { useEffect, useState } from "react";

import { useOmniStore } from "./omni-store";
import { DEMO_COLLECTIONS } from "./demo-collections";
import { OmniProvider } from "./omni-provider";

/**
 * Loads demo data on first mount. Demo data is illustrative: every entry is tagged
 * `origin: "demo"`, and screens say what each item cannot do yet.
 * The store persists in localStorage, so demo data is loaded only once.
 */
export function DemoDataLoader({ children }: { children: React.ReactNode }) {
  const hydrated = useOmniStore((s) => s.hydrated);
  const loadDemoData = useOmniStore((s) => s.loadDemoData);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (hydrated && !loaded) {
      loadDemoData();
      setLoaded(true);
    }
  }, [hydrated, loaded, loadDemoData]);

  return <>{children}</>;
}

export function withOmniProvider(children: React.ReactNode) {
  return (
    <OmniProvider>
      <DemoDataLoader>{children}</DemoDataLoader>
    </OmniProvider>
  );
}
