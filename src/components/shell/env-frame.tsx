import type { ReactNode } from "react";

import { SectionLink } from "@/components/omni/section-link";
import type { Environment } from "@/lib/registry/environments";

/** An environment's own navigation above its screens. */
export function EnvFrame({ environment, children }: { environment: Environment; children: ReactNode }) {
  return (
    <div className="flex min-h-full flex-col">
      <nav aria-label={`${environment.name} screens`} className="sticky top-0 z-20 border-b border-line bg-background/95 backdrop-blur-sm">
        <ul className="flex gap-0.5 overflow-x-auto px-2 sm:px-4 lg:px-6">
          {environment.sections.map((section) => (
            <li key={section.id} className="shrink-0">
              <SectionLink
                env={environment.id}
                section={section.id}
                className="relative flex h-11 items-center gap-2 px-2.5 text-[13px] whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground"
                activeClassName="text-foreground after:absolute after:inset-x-2.5 after:bottom-0 after:h-0.5 after:bg-primary"
              >
                <section.icon className="size-3.5" aria-hidden />
                {section.title}
              </SectionLink>
            </li>
          ))}
        </ul>
      </nav>
      <div className="flex-1">{children}</div>
    </div>
  );
}
