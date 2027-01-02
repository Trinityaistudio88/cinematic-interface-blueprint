import { useNavigate } from "@tanstack/react-router";
import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";

import { SectionLink } from "@/components/omni/section-link";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { type Environment, PRIMARY_SECTIONS } from "@/lib/registry/environments";
import { cn } from "@/lib/utils";
import { useCurrentScreen } from "./nav-data";

const tab =
  "relative flex h-11 items-center gap-2 px-2.5 text-[13px] whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground";
const tabActive =
  "text-foreground after:absolute after:inset-x-2.5 after:bottom-0 after:h-0.5 after:bg-primary";

/** An environment's own navigation: its main screens, with the rest one click away under "More". */
export function EnvFrame({
  environment,
  children,
}: {
  environment: Environment;
  children: ReactNode;
}) {
  const navigate = useNavigate();
  const { section: current } = useCurrentScreen();
  const primaryIds = PRIMARY_SECTIONS[environment.id];
  const primary = environment.sections.filter((section) => primaryIds.includes(section.id));
  const more = environment.sections.filter((section) => !primaryIds.includes(section.id));
  const inMore = more.find((section) => section.id === current?.id);

  return (
    <div className="flex min-h-full flex-col">
      <nav
        aria-label={`${environment.name} screens`}
        className="sticky top-0 z-20 border-b border-line bg-background/95 backdrop-blur-sm"
      >
        <ul className="flex gap-0.5 overflow-x-auto px-2 sm:px-4 lg:px-6">
          {primary.map((section) => (
            <li key={section.id} className="shrink-0">
              <SectionLink
                env={environment.id}
                section={section.id}
                className={tab}
                activeClassName={tabActive}
              >
                <section.icon className="size-3.5" aria-hidden />
                {section.title}
              </SectionLink>
            </li>
          ))}
          {more.length > 0 ? (
            <li className="shrink-0">
              <DropdownMenu>
                <DropdownMenuTrigger
                  className={cn(
                    tab,
                    "outline-hidden focus-visible:text-foreground",
                    inMore && tabActive,
                  )}
                  aria-label={`More ${environment.short} screens`}
                >
                  {inMore ? inMore.title : "More"}
                  <ChevronDown className="size-3.5" aria-hidden />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="max-h-[70dvh] w-64 overflow-y-auto">
                  {more.map((section) => (
                    <DropdownMenuItem
                      key={section.id}
                      onSelect={() =>
                        void navigate({
                          to: "/$env/$section",
                          params: { env: environment.id, section: section.id },
                        })
                      }
                    >
                      <section.icon className="size-4" aria-hidden />
                      {section.title}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </li>
          ) : null}
        </ul>
      </nav>
      <div className="flex-1">{children}</div>
    </div>
  );
}
