import { FlaskConical } from "lucide-react";
import { type CSSProperties, type ReactNode, useEffect, useState } from "react";

import { Toaster } from "@/components/ui/sonner";

import { useFoundationProjects } from "@/hooks/use-foundation";
import { omni, usePrefs } from "@/lib/store/omni-store";
import { CommandPalette } from "./command-palette";
import { Inspector } from "./inspector";
import { MobileNav } from "./mobile-nav";
import { Sidebar } from "./sidebar";
import { TopBar } from "./top-bar";

export function AppShell({ children }: { children: ReactNode }) {
  const prefs = usePrefs();
  const { session } = useFoundationProjects();
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    omni.hydratePrefs();
    setHydrated(true);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", prefs.theme === "dark");
    root.classList.toggle("reduce-motion", prefs.reducedMotion);
  }, [prefs.theme, prefs.reducedMotion]);

  return (
    <div
      data-omni-hydrated={hydrated ? "true" : "false"}
      className="flex h-dvh overflow-hidden bg-background text-foreground"
      style={{ "--chrome-extra": prefs.demo ? "1.75rem" : "0rem" } as CSSProperties}
    >
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-sm focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:text-primary-foreground"
      >
        Skip to content
      </a>
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        {session.data?.ok === true && session.data.data.mode === "preview" ? (
          <div
            role="status"
            className="shrink-0 bg-surface px-3 py-1 text-center text-xs text-muted-foreground"
          >
            Local preview — session drafts only.
          </div>
        ) : null}
        {prefs.demo ? (
          <div
            role="status"
            className="flex shrink-0 items-center justify-center gap-2 bg-primary h-7 px-3 text-center text-xs font-semibold text-primary-foreground"
          >
            <FlaskConical className="size-3.5 shrink-0" aria-hidden />
            <span>
              Demo mode — sample content for visual review. Nothing shown as Demo is real.
            </span>
            <button
              type="button"
              className="underline underline-offset-2"
              onClick={() => omni.setPrefs({ demo: false })}
            >
              Turn off
            </button>
          </div>
        ) : null}
        <TopBar />
        <div className="flex min-h-0 flex-1">
          <main id="main" tabIndex={-1} className="min-w-0 flex-1 overflow-y-auto pb-16 md:pb-0">
            {children}
          </main>
          <Inspector />
        </div>
      </div>
      <MobileNav />
      <CommandPalette />
      <Toaster theme={prefs.theme} position="bottom-right" />
    </div>
  );
}
