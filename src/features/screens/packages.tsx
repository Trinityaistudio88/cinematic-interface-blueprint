import { Check, Copy, Download, FileUp, History, Plus, Puzzle, ShieldAlert, Trash2, Zap } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { EmptyState, explainUnavailable, Field, formatWhen, OriginTag, Panel, RequirementList, SessionNote, Tag } from "@/components/omni/primitives";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { services } from "@/lib/api/client";
import type { CatalogEntry, Skill, SkillDraft, SkillUsageEvent, Tool } from "@/lib/contracts";
import { inspectSkillPackage } from "@/lib/skills/archive";
import { parseSkillMarkdown } from "@/lib/skills/parse";
import { DEMO } from "@/lib/store/demo-data";
import { useCollection, useOmniStore } from "@/lib/store/omni-store";
import { cn } from "@/lib/utils";

const KIND_LABEL: Record<CatalogEntry["kind"], string> = {
  skill: "Skill",
  plugin: "Plugin",
  template: "Template",
  pack: "Pack",
};

const COMPAT_LABEL: Record<CatalogEntry["compatibility"], string> = {
  compatible: "Compatible",
  "compatible-with-configuration": "Compatible with configuration",
  "compatible-through-adapter": "Compatible through adapter",
  "requires-local-companion": "Requires local companion",
  "requires-backend-worker": "Requires backend worker",
  unsupported: "Unsupported",
  "not-yet-verified": "Not yet verified",
};

const COMPAT_TONE: Record<CatalogEntry["compatibility"], "live" | "connected" | "attention" | "unknown" | "disabled"> = {
  compatible: "live",
  "compatible-with-configuration": "connected",
  "compatible-through-adapter": "connected",
  "requires-local-companion": "attention",
  "requires-backend-worker": "attention",
  unsupported: "disabled",
  "not-yet-verified": "unknown",
};

function effectScore(events: SkillUsageEvent[]): number | null {
  if (events.length === 0) return null;
  const completed = events.filter((u) => u.outcome === "completed" || u.outcome === "completed-with-corrections").length;
  const rated = events.filter((u) => u.ownerRating !== null);
  const avgRating = rated.length > 0 ? rated.reduce((s, u) => s + (u.ownerRating ?? 0), 0) / rated.length : null;
  const base = (completed / events.length) * 100;
  const ratingBonus = avgRating !== null ? (avgRating / 5) * 20 : 0;
  return Math.min(100, Math.round(base + ratingBonus));
}

export function SkillStudio() {
  const skills = useCollection("skills");
  const drafts = useCollection("skillDrafts");
  const tools = useCollection("tools");
  const skillUsage = useCollection("skillUsage");
  const [selected, setSelected] = useState<Skill | SkillDraft | null>(skills[0] ?? drafts[0] ?? null);
  const [tab, setTab] = useState<"overview" | "instructions" | "tools" | "permissions" | "versions" | "usage" | "settings">("overview");
  const [editing, setEditing] = useState(false);
  const [instructions, setInstructions] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const selectedUsage = selected ? skillUsage.filter((u) => u.skillId === selected.id) : [];
  const score = effectScore(selectedUsage);

  async function importFile(file: File) {
    if (file.name.endsWith(".md")) {
      const text = await file.text();
      const parsed = parseSkillMarkdown(file.name, text);
      setInstructions(parsed.instructions);
      toast.success(`Parsed ${parsed.name} — review and save`);
    } else if (file.name.endsWith(".zip")) {
      const result = await inspectSkillPackage(file);
      if (result.ok) {
        setInstructions(result.instructions);
        toast.success(`Inspected ${result.name} — ${result.toolCount} tools, ${result.resourceCount} resources`);
      } else {
        toast.error(result.message);
      }
    } else {
      toast.error("Unsupported file type — use .md or .zip");
    }
  }

  async function saveDraft() {
    if (!selected || !("name" in selected)) return;
    const draft: SkillDraft = {
      id: `draft-${Date.now()}`,
      name: selected.name,
      description: "description" in selected ? selected.description : "",
      instructions,
      triggers: [],
      requiredTools: [],
      permissions: [],
      inputSchema: {},
      outputSchema: {},
      version: "0.1.0",
      status: "draft",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      origin: "user-created",
      verification: "unverified",
    };
    useOmniStore.getState().add("skillDrafts", draft);
    toast.success("Draft saved");
    setEditing(false);
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
      <Panel title="Skills" aside={<Button size="sm" variant="outline" onClick={() => fileRef.current?.click()}><FileUp className="size-4" />Import</Button>}>
        <input ref={fileRef} type="file" accept=".md,.zip" className="hidden" onChange={(e) => e.target.files?.[0] && importFile(e.target.files[0])} />
        <div className="flex flex-col gap-1">
          {[...skills, ...drafts].map((s) => (
            <button key={s.id} onClick={() => { setSelected(s); setTab("overview"); setEditing(false); }}
              className={cn("rounded-md px-3 py-2 text-left text-sm", selected?.id === s.id ? "bg-accent text-accent-foreground" : "hover:bg-muted")}>
              <div className="font-medium">{s.name}</div>
              <div className="text-xs text-muted-foreground">{s.version} · {"status" in s ? s.status : "active"}</div>
            </button>
          ))}
          {skills.length === 0 && drafts.length === 0 && <EmptyState title="No skills yet" description="Import a SKILL.md or .zip to get started." />}
        </div>
      </Panel>

      <div className="flex flex-col gap-4">
        {selected ? (
          <>
            <Panel title={selected.name} aside={<div className="flex gap-2">
              <Tag tone={"status" in selected && selected.status === "published" ? "live" : "unknown"}>{"status" in selected ? selected.status : "active"}</Tag>
              <Tag tone="outline">v{selected.version}</Tag>
            </div>}>
              <p className="text-sm text-muted-foreground">{selected.description}</p>
              <div className="mt-3 flex gap-2">
                {(["overview", "instructions", "tools", "permissions", "versions", "usage", "settings"] as const).map((t) => (
                  <Button key={t} size="sm" variant={tab === t ? "secondary" : "ghost"} onClick={() => setTab(t)}>{t}</Button>
                ))}
              </div>
            </Panel>

            {tab === "overview" && (
              <div className="grid gap-4 md:grid-cols-3">
                <Panel title="Effectiveness">
                  <div className="text-3xl font-semibold">{score !== null ? `${score}%` : "—"}</div>
                  <div className="text-xs text-muted-foreground">{selectedUsage.length} recorded uses</div>
                </Panel>
                <Panel title="Origin">
                  <OriginTag origin={selected.origin} />
                  <div className="mt-2 text-xs text-muted-foreground">{selected.verification}</div>
                </Panel>
                <Panel title="Actions">
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" variant="outline" onClick={() => { setEditing(true); setInstructions("instructions" in selected ? selected.instructions : ""); }}><Pencil className="size-4" />Edit</Button>
                    <Button size="sm" variant="outline" onClick={async () => { const r = await services.skills.duplicate(selected.id); explainUnavailable(r, "Duplicate"); }}><Copy className="size-4" />Duplicate</Button>
                    <Button size="sm" variant="outline" onClick={async () => { const r = await services.skills.archive(selected.id); explainUnavailable(r, "Archive"); }}><Archive className="size-4" />Archive</Button>
                  </div>
                </Panel>
              </div>
            )}

            {tab === "instructions" && (
              <Panel title="Instructions" aside={<Button size="sm" onClick={saveDraft}>Save draft</Button>}>
                <Textarea value={instructions} onChange={(e) => setInstructions(e.target.value)} rows={12} placeholder="Write or paste SKILL.md instructions…" />
              </Panel>
            )}

            {tab === "tools" && (
              <Panel title="Required tools">
                <div className="flex flex-wrap gap-2">
                  {tools.map((t) => (
                    <Tag key={t.id} tone={selected.requiredTools.includes(t.id) ? "live" : "outline"}>{t.name}</Tag>
                  ))}
                </div>
              </Panel>
            )}

            {tab === "permissions" && (
              <Panel title="Permissions">
                <div className="flex flex-col gap-2">
                  {selected.permissions.map((p, i) => (
                    <div key={i} className="flex items-center gap-2 text-sm">
                      <ShieldAlert className="size-4 text-muted-foreground" />
                      <span>{p}</span>
                    </div>
                  ))}
                  {selected.permissions.length === 0 && <EmptyState title="No permissions declared" description="This skill declares no special permissions." />}
                </div>
              </Panel>
            )}

            {tab === "versions" && (
              <Panel title="Version history">
                <EmptyState title="No version history" description="Version tracking requires the skill runtime backend." />
              </Panel>
            )}

            {tab === "usage" && (
              <Panel title="Usage history">
                {selectedUsage.length === 0 ? (
                  <EmptyState title="No usage recorded" description="Usage is recorded when missions run with this skill." />
                ) : (
                  <div className="flex flex-col gap-2">
                    {selectedUsage.slice(0, 20).map((u) => (
                      <div key={u.id} className="flex items-center justify-between rounded-md border px-3 py-2 text-sm">
                        <div>
                          <div className="font-medium">{u.intent}</div>
                          <div className="text-xs text-muted-foreground">{formatWhen(u.at)}</div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Tag tone={u.outcome === "completed" ? "live" : u.outcome === "failed" ? "attention" : "unknown"}>{u.outcome}</Tag>
                          {u.ownerRating && <span className="text-xs">★ {u.ownerRating}</span>}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Panel>
            )}

            {tab === "settings" && (
              <Panel title="Settings">
                <div className="flex flex-col gap-4">
                  <Field label="Name"><Input defaultValue={selected.name} /></Field>
                  <Field label="Description"><Textarea defaultValue={selected.description} rows={3} /></Field>
                  <Field label="Version"><Input defaultValue={selected.version} /></Field>
                  <div className="flex gap-2">
                    <Button size="sm" onClick={saveDraft}>Save</Button>
                    <Button size="sm" variant="outline" onClick={() => setEditing(false)}>Cancel</Button>
                  </div>
                </div>
              </Panel>
            )}
          </>
        ) : (
          <EmptyState title="Select a skill" description="Choose a skill from the list or import a new one." />
        )}
      </div>
    </div>
  );
}

export function SkillLibrary() {
  const skills = useCollection("skills");
  const drafts = useCollection("skillDrafts");
  const skillUsage = useCollection("skillUsage");
  const [filter, setFilter] = useState<"all" | "active" | "draft" | "archived">("all");
  const [search, setSearch] = useState("");

  const all = [...skills, ...drafts];
  const filtered = all.filter((s) => {
    const status = "status" in s ? s.status : "active";
    if (filter === "active" && status !== "active" && status !== "published") return false;
    if (filter === "draft" && status !== "draft") return false;
    if (filter === "archived" && status !== "archived") return false;
    if (search && !s.name.toLowerCase().includes(search.toLowerCase()) && !s.description.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <Input placeholder="Search skills…" value={search} onChange={(e) => setSearch(e.target.value)} className="w-64" />
        {(["all", "active", "draft", "archived"] as const).map((f) => (
          <Button key={f} size="sm" variant={filter === f ? "secondary" : "ghost"} onClick={() => setFilter(f)}>{f}</Button>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((s) => {
          const usage = skillUsage.filter((u) => u.skillId === s.id);
          const score = effectScore(usage);
          return (
            <Panel key={s.id} title={s.name} aside={<Tag tone={"status" in s && s.status === "published" ? "live" : "unknown"}>{"status" in s ? s.status : "active"}</Tag>}>
              <p className="text-sm text-muted-foreground line-clamp-2">{s.description}</p>
              <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                <span>v{s.version}</span>
                <span>{usage.length} uses{s.score !== null ? ` · ${score}%` : ""}</span>
              </div>
            </Panel>
          );
        })}
      </div>
      {filtered.length === 0 && <EmptyState title="No skills found" description="Try a different filter or import a skill." />}
    </div>
  );
}

export function SkillMarketplace() {
  const catalog = useCollection("catalog");
  const [filter, setFilter] = useState<"all" | "skill" | "plugin" | "template" | "pack">("all");
  const [search, setSearch] = useState("");

  const filtered = catalog.filter((c) => {
    if (filter !== "all" && c.kind !== filter) return false;
    if (search && !c.name.toLowerCase().includes(search.toLowerCase()) && !c.description.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <Input placeholder="Search marketplace…" value={search} onChange={(e) => setSearch(e.target.value)} className="w-64" />
        {(["all", "skill", "plugin", "template", "pack"] as const).map((f) => (
          <Button key={f} size="sm" variant={filter === f ? "secondary" : "ghost"} onClick={() => setFilter(f)}>{f}</Button>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((c) => (
          <Panel key={c.id} title={c.name} aside={<Tag tone={COMPAT_TONE[c.compatibility]}>{COMPAT_LABEL[c.compatibility]}</Tag>}>
            <p className="text-sm text-muted-foreground line-clamp-2">{c.description}</p>
            <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
              <span>{KIND_LABEL[c.kind]} · v{c.version}</span>
              <span>{c.author}</span>
            </div>
            <div className="mt-3 flex gap-2">
              <Button size="sm" variant="outline" onClick={async () => {
                const r = await services.marketplace.install(c.id);
                explainUnavailable(r, "Install");
              }}><Download className="size-4" />Install</Button>
              <Button size="sm" variant="ghost" onClick={async () => {
                const r = await services.marketplace.preview(c.id);
                explainUnavailable(r, "Preview");
              }}>Preview</Button>
            </div>
          </Panel>
        ))}
      </div>
      {filtered.length === 0 && <EmptyState title="No packages found" description="The marketplace catalog is empty or your filter excluded everything." />}
    </div>
  );
}

export function SkillPerformance() {
  const skills = useCollection("skills");
  const skillUsage = useCollection("skillUsage");

  const rows = skills.map((s) => {
    const usage = skillUsage.filter((u) => u.skillId === s.id);
    const score = effectScore(usage);
    const completed = usage.filter((u) => u.outcome === "completed").length;
    const failed = usage.filter((u) => u.outcome === "failed").length;
    return { skill: s, usage: usage.length, score, completed, failed };
  }).sort((a, b) => (b.score ?? -1) - (a.score ?? -1));

  return (
    <Panel title="Skill performance" aside={<span className="text-xs text-muted-foreground">{rows.length} skills</span>}>
      <div className="flex flex-col gap-2">
        {rows.map((r) => (
          <div key={r.skill.id} className="flex items-center justify-between rounded-md border px-3 py-2">
            <div>
              <div className="text-sm font-medium">{r.skill.name}</div>
              <div className="text-xs text-muted-foreground">{r.usage} uses · {r.completed} completed · {r.failed} failed</div>
            </div>
            <div className="text-sm font-semibold">{r.score !== null ? `${r.score}%` : "—"}</div>
          </div>
        ))}
        {rows.length === 0 && <EmptyState title="No performance data" description="Run missions with skills to collect performance metrics." />}
      </div>
    </Panel>
  );
}

export function SkillPermissions() {
  const skills = useCollection("skills");
  const [selected, setSelected] = useState<Skill | null>(skills[0] ?? null);

  return (
    <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
      <Panel title="Skills">
        <div className="flex flex-col gap-1">
          {skills.map((s) => (
            <button key={s.id} onClick={() => setSelected(s)} className={cn("rounded-md px-3 py-2 text-left text-sm", selected?.id === s.id ? "bg-accent" : "hover:bg-muted")}>
              {s.name}
            </button>
          ))}
        </div>
      </Panel>
      <Panel title={selected ? `${selected.name} permissions` : "Select a skill"}>
        {selected ? (
          <div className="flex flex-col gap-2">
            {selected.permissions.map((p, i) => (
              <div key={i} className="flex items-center gap-2 rounded-md border px-3 py-2 text-sm">
                <ShieldAlert className="size-4 text-muted-foreground" />
                {p}
              </div>
            ))}
            {selected.permissions.length === 0 && <EmptyState title="No permissions" description="This skill declares no special permissions." />}
          </div>
        ) : (
          <EmptyState title="Select a skill" description="Choose a skill to view its permissions." />
        )}
      </Panel>
    </div>
  );
}

export function PluginStudio() {
  const plugins = useCollection("plugins");
  const drafts = useCollection("pluginDrafts");
  const [selected, setSelected] = useState<(typeof plugins)[0] | (typeof drafts)[0] | null>(plugins[0] ?? drafts[0] ?? null);
  const [tab, setTab] = useState<"overview" | "components" | "permissions" | "versions" | "dependencies" | "settings">("overview");

  return (
    <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
      <Panel title="Plugins" aside={<Button size="sm" variant="outline"><Plus className="size-4" />New</Button>}>
        <div className="flex flex-col gap-1">
          {[...plugins, ...drafts].map((p) => (
            <button key={p.id} onClick={() => setSelected(p)} className={cn("rounded-md px-3 py-2 text-left text-sm", selected?.id === p.id ? "bg-accent" : "hover:bg-muted")}>
              <div className="font-medium">{p.name}</div>
              <div className="text-xs text-muted-foreground">v{p.version}</div>
            </button>
          ))}
          {plugins.length === 0 && drafts.length === 0 && <EmptyState title="No plugins yet" description="Create or import a plugin to get started." />}
        </div>
      </Panel>

      <div className="flex flex-col gap-4">
        {selected ? (
          <>
            <Panel title={selected.name} aside={<Tag tone="outline">v{selected.version}</Tag>}>
              <p className="text-sm text-muted-foreground">{selected.description}</p>
              <div className="mt-3 flex gap-2">
                {(["overview", "components", "permissions", "versions", "dependencies", "settings"] as const).map((t) => (
                  <Button key={t} size="sm" variant={tab === t ? "secondary" : "ghost"} onClick={() => setTab(t)}>{t}</Button>
                ))}
              </div>
            </Panel>

            {tab === "overview" && (
              <div className="grid gap-4 md:grid-cols-3">
                <Panel title="Components">
                  <div className="text-3xl font-semibold">{selected.components?.length ?? 0}</div>
                  <div className="text-xs text-muted-foreground">skills, tools, UI</div>
                </Panel>
                <Panel title="Status">
                  <Tag tone={selected.status === "active" ? "live" : "unknown"}>{selected.status}</Tag>
                </Panel>
                <Panel title="Actions">
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" variant="outline" onClick={async () => { const r = await services.plugins.duplicate(selected.id); explainUnavailable(r, "Duplicate"); }}><Copy className="size-4" />Duplicate</Button>
                    <Button size="sm" variant="outline" onClick={async () => { const r = await services.plugins.archive(selected.id); explainUnavailable(r, "Archive"); }}><Archive className="size-4" />Archive</Button>
                  </div>
                </Panel>
              </div>
            )}

            {tab === "components" && (
              <Panel title="Plugin components">
                <EmptyState title="No components" description="Plugin components are defined in the plugin manifest." />
              </Panel>
            )}

            {tab === "permissions" && (
              <Panel title="Permissions">
                <div className="flex flex-col gap-2">
                  {selected.permissions.map((p, i) => (
                    <div key={i} className="flex items-center gap-2 rounded-md border px-3 py-2 text-sm">
                      <ShieldAlert className="size-4 text-muted-foreground" />
                      {p}
                    </div>
                  ))}
                  {selected.permissions.length === 0 && <EmptyState title="No permissions" description="This plugin declares no special permissions." />}
                </div>
              </Panel>
            )}

            {tab === "versions" && (
              <Panel title="Version history">
                <EmptyState title="No version history" description="Version tracking requires the plugin runtime backend." />
              </Panel>
            )}

            {tab === "dependencies" && (
              <Panel title="Dependencies">
                <EmptyState title="No dependencies" description="Plugin dependencies are declared in the manifest." />
              </Panel>
            )}

            {tab === "settings" && (
              <Panel title="Settings">
                <div className="flex flex-col gap-4">
                  <Field label="Name"><Input defaultValue={selected.name} /></Field>
                  <Field label="Description"><Textarea defaultValue={selected.description} rows={3} /></Field>
                  <Field label="Version"><Input defaultValue={selected.version} /></Field>
                  <div className="flex gap-2">
                    <Button size="sm">Save</Button>
                    <Button size="sm" variant="outline">Cancel</Button>
                  </div>
                </div>
              </Panel>
            )}
          </>
        ) : (
          <EmptyState title="Select a plugin" description="Choose a plugin from the list." />
        )}
      </div>
    </div>
  );
}

export function PluginMarketplace() {
  const catalog = useCollection("catalog");
  const plugins = catalog.filter((c) => c.kind === "plugin");
  const [search, setSearch] = useState("");

  const filtered = plugins.filter((c) => {
    if (search && !c.name.toLowerCase().includes(search.toLowerCase()) && !c.description.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="flex flex-col gap-4">
      <Input placeholder="Search plugins…" value={search} onChange={(e) => setSearch(e.target.value)} className="w-64" />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((c) => (
          <Panel key={c.id} title={c.name} aside={<Tag tone={COMPAT_TONE[c.compatibility]}>{COMPAT_LABEL[c.compatibility]}</Tag>}>
            <p className="text-sm text-muted-foreground line-clamp-2">{c.description}</p>
            <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
              <span>Plugin · v{c.version}</span>
              <span>{c.author}</span>
            </div>
            {c.adds && (
              <div className="mt-2 text-xs text-muted-foreground">
                {c.adds.skills} skills · {c.adds.tools} tools · {c.adds.ui} UI
              </div>
            )}
            <div className="mt-3 flex gap-2">
              <Button size="sm" variant="outline" onClick={async () => {
                const r = await services.marketplace.install(c.id);
                explainUnavailable(r, "Install");
              }}><Download className="size-4" />Install</Button>
              <Button size="sm" variant="ghost" onClick={async () => {
                const r = await services.marketplace.preview(c.id);
                explainUnavailable(r, "Preview");
              }}>Preview</Button>
            </div>
          </Panel>
        ))}
      </div>
      {filtered.length === 0 && <EmptyState title="No plugins found" description="The plugin marketplace is empty." />}
    </div>
  );
}

export function PluginDependencies() {
  const plugins = useCollection("plugins");
  const [selected, setSelected] = useState<(typeof plugins)[0] | null>(plugins[0] ?? null);

  return (
    <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
      <Panel title="Plugins">
        <div className="flex flex-col gap-1">
          {plugins.map((p) => (
            <button key={p.id} onClick={() => setSelected(p)} className={cn("rounded-md px-3 py-2 text-left text-sm", selected?.id === p.id ? "bg-accent" : "hover:bg-muted")}>
              {p.name}
            </button>
          ))}
        </div>
      </Panel>
      <Panel title={selected ? `${selected.name} dependencies` : "Select a plugin"}>
        {selected ? (
          <EmptyState title="No dependencies" description="Plugin dependencies are declared in the manifest and resolved at install time." />
        ) : (
          <EmptyState title="Select a plugin" description="Choose a plugin to view its dependencies." />
        )}
      </Panel>
    </div>
  );
}

// Re-export for index.tsx CUSTOM_SCREENS
export { SkillStudio as Skills, SkillLibrary as SkillLibraryScreen, SkillMarketplace as SkillMarketplaceScreen, SkillPerformance as SkillPerformanceScreen, SkillPermissions as SkillPermissionsScreen, PluginStudio as Plugins, PluginMarketplace as PluginMarketplaceScreen, PluginDependencies as PluginDependenciesScreen };
