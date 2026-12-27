import { Suspense } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { CUSTOM_SCREENS } from "@/features/screens";
import type { Section } from "@/lib/registry/environments";
import { BoardView, ConsoleView, EditorView, GeneratorView, RemoteView } from "./views";

function Loading() {
  return (
    <div className="grid gap-4 p-4 sm:p-6 lg:p-8" role="status" aria-label="Loading screen">
      <Skeleton className="h-4 w-40" />
      <Skeleton className="h-10 w-72" />
      <Skeleton className="h-72 w-full" />
    </div>
  );
}

/** Renders any registered screen from its registry definition. */
export function SectionScreen({ section }: { section: Section }) {
  const view = section.view;
  switch (view.type) {
    case "custom": {
      const Screen = CUSTOM_SCREENS[view.key];
      if (!Screen) throw new Error(`No screen registered for "${view.key}"`);
      return (
        <Suspense fallback={<Loading />}>
          <Screen section={section} />
        </Suspense>
      );
    }
    case "remote":
      return <RemoteView section={section} view={view} />;
    case "editor":
      return <EditorView section={section} view={view} />;
    case "board":
      return <BoardView section={section} view={view} />;
    case "console":
      return <ConsoleView section={section} view={view} />;
    case "generator":
      return <GeneratorView section={section} view={view} />;
  }
}
