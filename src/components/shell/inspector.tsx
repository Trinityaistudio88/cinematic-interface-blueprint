import { X } from "lucide-react";

import { RequirementList, StatusBadge } from "@/components/omni/primitives";
import { STATUS_META } from "@/lib/contracts";
import { omni, usePrefs } from "@/lib/store/omni-store";
import { useCurrentScreen } from "./nav-data";

/** Contextual right-side inspector: the honest state of the screen in view. */
export function Inspector() {
  const { environment, section } = useCurrentScreen();
  const prefs = usePrefs();
  if (!prefs.inspectorOpen) return null;

  return (
    <aside
      aria-label="Inspector"
      className="hidden w-80 shrink-0 overflow-y-auto border-l border-line bg-surface xl:block"
    >
      <div className="flex h-11 items-center justify-between border-b border-line px-4">
        <p className="eyebrow">Inspector</p>
        <button
          type="button"
          onClick={() => omni.setPrefs({ inspectorOpen: false })}
          className="text-muted-foreground hover:text-foreground"
          aria-label="Close inspector"
        >
          <X className="size-4" aria-hidden />
        </button>
      </div>
      {section && environment ? (
        <div className="grid gap-6 p-4">
          <div>
            <p className="font-mono text-xs text-muted-foreground">{section.featureId}</p>
            <p className="mt-1 font-display text-lg leading-tight font-extrabold">
              {section.title}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">{environment.name}</p>
          </div>
          <div>
            <StatusBadge status={section.status} />
            <p className="mt-2 text-sm text-muted-foreground">
              {STATUS_META[section.status].description}
            </p>
          </div>
          <div>
            <p className="eyebrow mb-2">On this screen</p>
            <ul className="grid gap-1.5 text-sm">
              {section.includes.map((item) => (
                <li key={item} className="flex gap-2">
                  <span className="mt-2 size-1 shrink-0 rounded-full bg-primary" aria-hidden />
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="eyebrow mb-2">Needed to go live</p>
            <RequirementList requires={section.requires} />
          </div>
          {prefs.demo ? (
            <p className="statement border-l-2 border-primary pl-3 text-lg">
              Demo mode is on. Sample content is labeled and is never real data.
            </p>
          ) : null}
        </div>
      ) : (
        <p className="p-4 text-sm text-muted-foreground">
          Open a screen to see its status and what it needs.
        </p>
      )}
    </aside>
  );
}
