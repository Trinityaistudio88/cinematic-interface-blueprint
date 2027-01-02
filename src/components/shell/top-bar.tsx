import { useNavigate } from "@tanstack/react-router";
import {
  Activity,
  Bell,
  BrainCircuit,
  Check,
  ChevronDown,
  FolderKanban,
  Gauge,
  Menu,
  PanelRight,
  Search,
  ShieldCheck,
  Target,
} from "lucide-react";
import { useState } from "react";

import { OmniMark } from "@/components/omni/brand";
import { OriginTag, StatusBadge } from "@/components/omni/primitives";
import { SectionLink } from "@/components/omni/section-link";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { connectionStatus } from "@/lib/contracts";
import { omni, useCollection, useOmniState } from "@/lib/store/omni-store";
import { cn } from "@/lib/utils";
import { SidebarContent } from "./sidebar";

const iconButton =
  "relative inline-flex size-9 shrink-0 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground";

function CountDot({ count }: { count: number }) {
  if (count === 0) return null;
  return (
    <span className="absolute top-1 right-1 flex min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] leading-4 font-semibold text-primary-foreground">
      {count}
    </span>
  );
}

function ProjectSwitcher() {
  const projects = useCollection("projects");
  const { activeProjectId } = useOmniState();
  const navigate = useNavigate();
  const active = projects.find((project) => project.id === activeProjectId);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="inline-flex h-9 max-w-44 items-center gap-2 rounded-sm border border-line px-2.5 text-sm hover:bg-accent"
        aria-label="Switch project"
      >
        <FolderKanban className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        <span className="truncate">{active?.name ?? "All projects"}</span>
        <ChevronDown className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72">
        <DropdownMenuLabel>Project</DropdownMenuLabel>
        <DropdownMenuItem onSelect={() => omni.setActiveProject(null)}>
          <Check
            className={cn("size-4", activeProjectId ? "opacity-0" : "text-primary")}
            aria-hidden
          />{" "}
          All projects
        </DropdownMenuItem>
        {projects.map((project) => (
          <DropdownMenuItem key={project.id} onSelect={() => omni.setActiveProject(project.id)}>
            <Check
              className={cn(
                "size-4",
                activeProjectId === project.id ? "text-primary" : "opacity-0",
              )}
              aria-hidden
            />
            <span className="min-w-0 flex-1 truncate">{project.name}</span>
            {project.origin === "session" ? null : <OriginTag origin={project.origin} />}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={() =>
            void navigate({ to: "/$env/$section", params: { env: "command", section: "projects" } })
          }
        >
          Manage projects
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function ModelSelector() {
  const models = useCollection("models");
  const { activeModelId } = useOmniState();
  const active = models.find((model) => model.id === activeModelId);
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        className="hidden h-9 max-w-44 items-center gap-2 rounded-sm border border-line px-2.5 text-sm hover:bg-accent lg:inline-flex"
        aria-label="Choose AI model"
      >
        <BrainCircuit
          className={cn("size-4 shrink-0", active ? "text-primary" : "text-muted-foreground")}
          aria-hidden
        />
        <span className="truncate">{active?.name ?? "No model"}</span>
        <ChevronDown className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="border-b border-line px-4 py-3">
          <p className="eyebrow">AI model</p>
          <p className="mt-1 text-sm">Used for new conversations and missions.</p>
        </div>
        {models.length === 0 ? (
          <div className="px-4 py-5">
            <p className="text-sm font-medium">No models available</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Models appear here after a provider is connected and its models are discovered.
            </p>
            <SectionLink
              env="control"
              section="connections"
              className="mt-3 inline-flex h-8 items-center rounded-sm bg-primary px-3 text-xs font-semibold text-primary-foreground"
              onClick={() => setOpen(false)}
            >
              Connect a provider
            </SectionLink>
          </div>
        ) : (
          <ul className="max-h-72 overflow-y-auto p-1.5">
            {models.map((model) => (
              <li key={model.id}>
                <button
                  type="button"
                  onClick={() => {
                    omni.setActiveModel(model.id);
                    setOpen(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-sm px-2.5 py-2 text-left text-sm hover:bg-accent"
                >
                  <Check
                    className={cn(
                      "size-4 shrink-0",
                      activeModelId === model.id ? "text-primary" : "opacity-0",
                    )}
                    aria-hidden
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">{model.name}</span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {model.providerName}
                    </span>
                  </span>
                  {model.origin === "session" ? null : <OriginTag origin={model.origin} />}
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="border-t border-line px-4 py-2.5 text-xs text-muted-foreground">
          Automatic routing and fallbacks need the model gateway.
        </div>
      </PopoverContent>
    </Popover>
  );
}

function Notifications() {
  const activity = useCollection("activity");
  const connections = useCollection("connections");
  const notices = [
    ...(connections.length === 0
      ? [
          {
            id: "n-provider",
            title: "No AI provider connected",
            detail: "Connect RelayModels or another provider to prepare for live answers.",
          },
        ]
      : []),
    {
      id: "n-session",
      title: "Work is kept for this visit only",
      detail: "Permanent storage and sign-in arrive in a later stage.",
    },
  ];
  return (
    <Popover>
      <PopoverTrigger className={iconButton} aria-label="Notifications">
        <Bell className="size-4" aria-hidden />
        <CountDot count={activity.length > 0 ? activity.length : 0} />
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="border-b border-line px-4 py-3">
          <p className="eyebrow">Notifications</p>
        </div>
        <ul className="max-h-80 divide-y divide-line overflow-y-auto">
          {activity.slice(0, 5).map((event) => (
            <li key={event.id} className="px-4 py-3">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-sm font-medium">{event.title}</p>
                <OriginTag origin={event.origin} />
              </div>
              <p className="mt-0.5 text-xs text-muted-foreground">{event.detail}</p>
            </li>
          ))}
          {notices.map((notice) => (
            <li key={notice.id} className="px-4 py-3">
              <p className="text-sm font-medium">{notice.title}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{notice.detail}</p>
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  );
}

function SystemHealth() {
  const connections = useCollection("connections");
  const live = connections.filter(
    (connection) => connectionStatus(connection) === "verified-live",
  ).length;
  return (
    <Popover>
      <PopoverTrigger
        className={cn(iconButton, "hidden lg:inline-flex")}
        aria-label="Connection health"
      >
        <Activity className="size-4" aria-hidden />
        <span
          className={cn(
            "absolute top-2 right-2 size-1.5 rounded-full",
            live > 0 ? "bg-success" : "bg-muted-foreground",
          )}
          aria-hidden
        />
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="border-b border-line px-4 py-3">
          <p className="eyebrow">Connection health</p>
          <p className="mt-1 text-sm">
            {live} verified live · {connections.length} saved
          </p>
        </div>
        {connections.length === 0 ? (
          <p className="px-4 py-4 text-sm text-muted-foreground">Nothing is connected yet.</p>
        ) : (
          <ul className="divide-y divide-line">
            {connections.map((connection) => (
              <li
                key={connection.id}
                className="flex items-center justify-between gap-3 px-4 py-2.5"
              >
                <span className="truncate text-sm">{connection.name}</span>
                <StatusBadge status={connectionStatus(connection)} />
              </li>
            ))}
          </ul>
        )}
        <div className="border-t border-line p-2">
          <SectionLink
            env="control"
            className="block rounded-sm px-2 py-1.5 text-sm text-primary hover:bg-accent"
          >
            Open system overview
          </SectionLink>
        </div>
      </PopoverContent>
    </Popover>
  );
}

function UsageIndicator() {
  return (
    <Popover>
      <PopoverTrigger className={cn(iconButton, "hidden lg:inline-flex")} aria-label="AI usage">
        <Gauge className="size-4" aria-hidden />
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72">
        <p className="eyebrow">AI usage</p>
        <p className="mt-2 text-sm font-medium">No usage recorded</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Usage, cost and prepaid balance appear once requests run through the model gateway. No
          figures are shown until they are real.
        </p>
        <SectionLink
          env="control"
          section="usage"
          className="mt-3 inline-block text-sm text-primary hover:underline"
        >
          Usage & budgets
        </SectionLink>
      </PopoverContent>
    </Popover>
  );
}

export function TopBar() {
  const { prefs } = useOmniState();
  const missions = useCollection("missions");
  const approvals = useCollection("approvals");
  const running = missions.filter((mission) => mission.status === "running").length;
  const pending = approvals.filter((approval) => approval.status === "pending").length;
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b border-line bg-background px-3 sm:px-4">
      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetTrigger className={cn(iconButton, "md:hidden")} aria-label="Open navigation">
          <Menu className="size-5" aria-hidden />
        </SheetTrigger>
        <SheetContent side="left" className="w-72 bg-sidebar p-0">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SheetDescription className="sr-only">Environments and shortcuts</SheetDescription>
          <SidebarContent collapsed={false} onNavigate={() => setMenuOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 items-center gap-2 md:hidden">
        <OmniMark className="size-6" />
      </div>

      <button
        type="button"
        onClick={() => omni.setPalette(true)}
        className="ml-auto flex h-9 min-w-0 items-center gap-2 rounded-sm border border-line px-2.5 text-sm text-muted-foreground hover:bg-accent hover:text-foreground md:ml-0 md:max-w-md md:flex-1"
        aria-label="Search and commands"
      >
        <Search className="size-4 shrink-0" aria-hidden />
        <span className="hidden truncate sm:inline">Search or run a command</span>
        <kbd className="ml-auto hidden rounded-sm border border-line px-1.5 font-mono text-[10px] md:inline">
          ⌘K
        </kbd>
      </button>

      <div className="flex items-center gap-1 md:ml-auto">
        <ProjectSwitcher />
        <ModelSelector />
        {running > 0 ? (
          <SectionLink
            env="automation"
            section="missions"
            className={cn(iconButton, "hidden sm:inline-flex")}
            aria-label={`Active missions: ${running}`}
            title="Active missions"
          >
            <Target className={cn("size-4", running > 0 && "pulse-dot text-primary")} aria-hidden />
            <CountDot count={running} />
          </SectionLink>
        ) : null}
        {pending > 0 ? (
          <SectionLink
            env="command"
            section="approvals"
            className={iconButton}
            aria-label={`Pending approvals: ${pending}`}
            title="Approvals"
          >
            <ShieldCheck className="size-4" aria-hidden />
            <CountDot count={pending} />
          </SectionLink>
        ) : null}
        <Notifications />
        <SystemHealth />
        <UsageIndicator />
        <Button
          variant="ghost"
          size="icon"
          className={cn(
            "hidden text-muted-foreground xl:inline-flex",
            prefs.inspectorOpen && "bg-accent text-foreground",
          )}
          onClick={() => omni.setPrefs({ inspectorOpen: !prefs.inspectorOpen })}
          aria-label="Toggle inspector"
          aria-pressed={prefs.inspectorOpen}
        >
          <PanelRight />
        </Button>
      </div>
    </header>
  );
}
