import {
  ChevronsLeft,
  ChevronsRight,
  ChevronsUpDown,
  FolderKanban,
  GalleryHorizontalEnd,
  Settings,
  ShieldCheck,
  Target,
} from "lucide-react";

import { OmniMark, OmniWordmark } from "@/components/omni/brand";
import { SectionLink } from "@/components/omni/section-link";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Switch } from "@/components/ui/switch";
import { ENVIRONMENTS } from "@/lib/registry/environments";
import { omni, useCollection, usePrefs } from "@/lib/store/omni-store";
import { cn } from "@/lib/utils";

const itemBase =
  "group relative flex h-9 items-center gap-3 rounded-sm px-2.5 text-sm text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground";
const itemActive =
  "bg-sidebar-accent text-foreground before:absolute before:inset-y-2 before:left-0 before:w-0.5 before:bg-primary";

const SHORTCUTS = [
  { env: "command", section: "projects", label: "Projects", icon: FolderKanban },
  { env: "automation", section: "missions", label: "Missions", icon: Target },
  { env: "command", section: "approvals", label: "Approvals", icon: ShieldCheck },
  { env: "intelligence", section: "artifacts", label: "Artifacts", icon: GalleryHorizontalEnd },
] as const;

export function SidebarContent({
  collapsed,
  onNavigate,
}: {
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  const prefs = usePrefs();
  const approvals = useCollection("approvals");
  const pending = approvals.filter((approval) => approval.status === "pending").length;
  const nav = onNavigate ? { onClick: onNavigate } : {};

  return (
    <div className="flex h-full flex-col">
      <div
        className={cn(
          "flex h-14 shrink-0 items-center border-b border-sidebar-border",
          collapsed ? "justify-center" : "px-3",
        )}
      >
        <DropdownMenu>
          <DropdownMenuTrigger
            className={cn(
              "flex items-center gap-2.5 rounded-sm outline-hidden hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-ring",
              collapsed ? "p-1.5" : "w-full px-1.5 py-1.5",
            )}
            aria-label="Switch workspace"
          >
            <OmniMark />
            {collapsed ? null : (
              <>
                <span className="min-w-0 flex-1 text-left">
                  <OmniWordmark />
                  <span className="mt-1 block truncate text-[11px] text-muted-foreground">
                    Private owner workspace
                  </span>
                </span>
                <ChevronsUpDown className="size-3.5 text-muted-foreground" aria-hidden />
              </>
            )}
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-64">
            <DropdownMenuLabel>Workspaces</DropdownMenuLabel>
            <DropdownMenuItem>
              <span className="size-1.5 rounded-full bg-primary" aria-hidden /> Private owner
              workspace
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem disabled>
              Additional workspaces arrive with the commercial edition
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <nav aria-label="Environments" className="flex-1 overflow-y-auto p-2">
        {collapsed ? null : <p className="eyebrow px-2.5 pt-2 pb-2">Environments</p>}
        <ul className="grid gap-0.5">
          {ENVIRONMENTS.map((environment) => (
            <li key={environment.id}>
              <SectionLink
                env={environment.id}
                className={cn(itemBase, collapsed && "justify-center px-0")}
                activeClassName={itemActive}
                title={environment.name}
                aria-label={environment.name}
                {...nav}
              >
                <environment.icon className="size-4 shrink-0" aria-hidden />
                {collapsed ? null : <span className="truncate">{environment.short}</span>}
              </SectionLink>
            </li>
          ))}
        </ul>

        {collapsed ? (
          <div className="my-3 border-t border-sidebar-border" />
        ) : (
          <p className="eyebrow px-2.5 pt-6 pb-2">Work</p>
        )}
        <ul className="grid gap-0.5">
          {SHORTCUTS.map((shortcut) => (
            <li key={shortcut.label}>
              <SectionLink
                env={shortcut.env}
                section={shortcut.section}
                className={cn(itemBase, collapsed && "justify-center px-0")}
                activeClassName={itemActive}
                title={shortcut.label}
                aria-label={shortcut.label}
                {...nav}
              >
                <shortcut.icon className="size-4 shrink-0" aria-hidden />
                {collapsed ? null : <span className="flex-1 truncate">{shortcut.label}</span>}
                {shortcut.label === "Approvals" && pending > 0 ? (
                  <span
                    className={cn(
                      "rounded-sm bg-primary px-1.5 text-[11px] font-semibold text-primary-foreground",
                      collapsed && "absolute top-0.5 right-0.5 px-1",
                    )}
                  >
                    {pending}
                  </span>
                ) : null}
              </SectionLink>
            </li>
          ))}
        </ul>
      </nav>

      <div className="shrink-0 border-t border-sidebar-border p-2">
        {collapsed ? null : (
          <label className="mb-1 flex h-9 cursor-pointer items-center justify-between gap-3 rounded-sm px-2.5 text-sm text-muted-foreground hover:bg-sidebar-accent">
            <span>Demo mode</span>
            <Switch
              checked={prefs.demo}
              onCheckedChange={(demo) => omni.setPrefs({ demo })}
              aria-label="Demo mode"
            />
          </label>
        )}
        <SectionLink
          env="control"
          section="settings"
          className={cn(itemBase, collapsed && "justify-center px-0")}
          activeClassName={itemActive}
          title="Settings"
          aria-label="Settings"
          {...nav}
        >
          <Settings className="size-4 shrink-0" aria-hidden />
          {collapsed ? null : <span>Settings</span>}
        </SectionLink>
        {onNavigate ? null : (
          <button
            type="button"
            onClick={() => omni.setPrefs({ sidebarCollapsed: !collapsed })}
            className={cn(itemBase, "w-full", collapsed && "justify-center px-0")}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <ChevronsRight className="size-4" aria-hidden />
            ) : (
              <ChevronsLeft className="size-4" aria-hidden />
            )}
            {collapsed ? null : <span>Collapse</span>}
          </button>
        )}
      </div>
    </div>
  );
}

export function Sidebar() {
  const { sidebarCollapsed } = usePrefs();
  return (
    <aside
      className={cn(
        "hidden shrink-0 border-r border-sidebar-border bg-sidebar transition-[width] duration-200 md:block",
        sidebarCollapsed ? "w-14" : "w-60",
      )}
    >
      <SidebarContent collapsed={sidebarCollapsed} />
    </aside>
  );
}
