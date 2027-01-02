import {
  Check,
  Copy,
  Download,
  FileUp,
  History,
  Plus,
  Puzzle,
  ShieldAlert,
  Trash2,
  Zap,
} from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

import {
  EmptyState,
  explainUnavailable,
  Field,
  formatWhen,
  OriginTag,
  Panel,
  RequirementList,
  SessionNote,
  Tag,
} from "@/components/omni/primitives";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { ScreenHeader } from "@/features/generic/screen-header";
import { SkillDirectory } from "@/features/screens/skill-directory";
import { SkillLibrary } from "@/features/screens/skill-library";
import { services } from "@/lib/api/client";
import type { InstallStatus, Plugin, Skill } from "@/lib/contracts";
import { downloadText } from "@/lib/download";
import { inspectSkillArchive } from "@/lib/skills/archive";
import { fetchPublicSkill } from "@/lib/skills/github";
import type { Section } from "@/lib/registry/environments";
import {
  type ParsedPlugin,
  type ParsedSkill,
  parsePluginManifest,
  parseSkillMarkdown,
} from "@/lib/skills/parse";
import { newId, omni, useCollection } from "@/lib/store/omni-store";
import { cn } from "@/lib/utils";

type Props = { section: Section };

const INSTALL_LABEL: Record<InstallStatus, string> = {
  quarantined: "Quarantined",
  "awaiting-approval": "Awaiting approval",
  enabled: "Enabled",
  disabled: "Disabled",
};
const INSTALL_TONE: Record<InstallStatus, string> = {
  quarantined: "border-warning/50 text-warning",
  "awaiting-approval": "border-line-strong text-muted-foreground",
  enabled: "border-primary/60 text-primary",
  disabled: "border-line text-muted-foreground",
};

function skillFile(skill: Skill): string {
  return `---\nname: ${skill.name}\ndescription: ${skill.description}\nversion: ${skill.version}\nauthor: ${skill.author}\nlicense: ${skill.license}\n---\n\n${skill.body}\n`;
}

function PreviewRows({ rows }: { rows: Array<[string, string]> }) {
  return (
    <dl className="grid gap-2 text-sm">
      {rows.map(([label, value]) => (
        <div key={label} className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-3">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="min-w-0 break-words">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/* ================= Add skill ================= */

function AddSkillDialog({
  open,
  onClose,
  onAdded,
}: {
  open: boolean;
  onClose: () => void;
  onAdded: (id: string) => void;
}) {
  const [text, setText] = useState("");
  const [source, setSource] = useState("Pasted instructions");
  const [parsed, setParsed] = useState<ParsedSkill | null>(null);
  const [githubUrl, setGithubUrl] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const archive = useRef<HTMLInputElement>(null);

  const reset = () => {
    setText("");
    setParsed(null);
    setGithubUrl("");
    setSource("Pasted instructions");
  };

  const install = () => {
    if (!parsed) return;
    const id = newId("skill");
    omni.add("skills", {
      id,
      name: parsed.name,
      description: parsed.description,
      version: parsed.version,
      source,
      author: parsed.author,
      license: parsed.license,
      installStatus: parsed.hasScripts ? "quarantined" : "enabled",
      requiredTools: parsed.requiredTools,
      permissions: parsed.hasScripts ? ["Run scripts (blocked until reviewed)"] : [],
      dependencies: parsed.dependencies,
      hasScripts: parsed.hasScripts,
      scope: "global",
      activation: "automatic",
      assignedAgents: [],
      assignedProjects: [],
      securityReview: "not-reviewed",
      testStatus: "untested",
      body: parsed.body,
      history: [],
      origin: "session",
      updatedAt: new Date().toISOString(),
    });
    toast(parsed.hasScripts ? "Skill added in quarantine" : "Skill added", {
      description: parsed.hasScripts
        ? "It references scripts. Review it before enabling. Scripts are never run automatically."
        : "It becomes active once an agent runtime exists.",
    });
    onAdded(id);
    reset();
    onClose();
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          reset();
          onClose();
        }
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <p className="eyebrow">{parsed ? "Step 2 of 2 · Review" : "Step 1 of 2 · Source"}</p>
          <DialogTitle className="headline text-2xl">Add skill</DialogTitle>
          <DialogDescription>
            {parsed
              ? "This is what will be installed and what it asks for."
              : "Paste or upload a SKILL.md. It is inspected here in your browser; nothing in it is run."}
          </DialogDescription>
        </DialogHeader>

        {parsed ? (
          <div className="grid gap-4">
            <PreviewRows
              rows={[
                ["Name", parsed.name],
                ["Description", parsed.description || "None"],
                ["Version", parsed.version],
                ["Author", parsed.author],
                ["License", parsed.license],
                ["Source", source],
                ["Required tools", parsed.requiredTools.join(", ") || "None"],
                ["Dependencies", parsed.dependencies.join(", ") || "None"],
                ["Permissions", parsed.hasScripts ? "Wants to run scripts" : "None requested"],
                ["Security review", "Not reviewed"],
              ]}
            />
            {parsed.warnings.length > 0 ? (
              <ul className="grid gap-1.5 rounded-sm border border-warning/40 p-3 text-sm">
                {parsed.warnings.map((warning) => (
                  <li key={warning} className="flex gap-2">
                    <ShieldAlert className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />{" "}
                    {warning}
                  </li>
                ))}
              </ul>
            ) : null}
            <details className="rounded-sm border border-line">
              <summary className="cursor-pointer px-3 py-2 text-sm">Instructions</summary>
              <pre className="max-h-56 overflow-auto border-t border-line p-3 font-mono text-xs whitespace-pre-wrap">
                {parsed.body || "(empty)"}
              </pre>
            </details>
            <div className="flex items-center justify-between gap-2 border-t border-line pt-4">
              <Button variant="ghost" onClick={() => setParsed(null)}>
                Back
              </Button>
              <Button onClick={install}>
                <Check /> {parsed.hasScripts ? "Add in quarantine" : "Approve and add"}
              </Button>
            </div>
          </div>
        ) : (
          <Tabs defaultValue="paste">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="paste">Paste</TabsTrigger>
              <TabsTrigger value="file">File</TabsTrigger>
              <TabsTrigger value="zip">ZIP</TabsTrigger>
              <TabsTrigger value="github">GitHub</TabsTrigger>
            </TabsList>
            <TabsContent value="paste" className="mt-4 grid gap-3">
              <label htmlFor="skill-text" className="sr-only">
                Skill instructions
              </label>
              <Textarea
                id="skill-text"
                rows={10}
                value={text}
                onChange={(event) => setText(event.target.value)}
                className="font-mono text-xs"
                placeholder={
                  "---\nname: brand-voice\ndescription: Keeps copy inside the brand voice.\n---\n\n# Brand voice\n\nShort sentences. No exclamation marks."
                }
              />
              <Button
                className="justify-self-end"
                disabled={!text.trim()}
                onClick={() => {
                  setSource("Pasted instructions");
                  setParsed(parseSkillMarkdown(text));
                }}
              >
                Inspect
              </Button>
            </TabsContent>
            <TabsContent value="file" className="mt-4">
              <input
                ref={file}
                type="file"
                accept=".md,.markdown,.txt,text/markdown,text/plain"
                className="sr-only"
                tabIndex={-1}
                aria-hidden
                onChange={async (event) => {
                  const picked = event.target.files?.[0];
                  event.target.value = "";
                  if (!picked) return;
                  setSource(`Uploaded file: ${picked.name}`);
                  setParsed(parseSkillMarkdown(await picked.text()));
                }}
              />
              <button
                type="button"
                onClick={() => file.current?.click()}
                className="flex w-full flex-col items-center gap-2 rounded-md border border-dashed border-line-strong px-6 py-10 text-center hover:border-primary"
              >
                <FileUp className="size-6 text-muted-foreground" aria-hidden />
                <span className="text-sm font-medium">Choose a SKILL.md file</span>
                <span className="text-xs text-muted-foreground">
                  Read in your browser. Nothing is uploaded.
                </span>
              </button>
            </TabsContent>
            <TabsContent value="zip" className="mt-4">
              <input
                ref={archive}
                type="file"
                accept=".zip"
                className="sr-only"
                tabIndex={-1}
                aria-hidden
                onChange={async (event) => {
                  const picked = event.target.files?.[0];
                  event.target.value = "";
                  if (!picked) return;
                  try {
                    const found = await inspectSkillArchive(picked);
                    if (!found.skillText) {
                      toast("No skill found in this package", {
                        description: found.hasPluginManifest
                          ? "It looks like a plugin. Add it from the Plugins screen."
                          : `It holds ${found.files.length} files but no SKILL.md.`,
                      });
                      return;
                    }
                    const skill = parseSkillMarkdown(found.skillText);
                    setSource(`ZIP package: ${picked.name} (${found.files.length} files)`);
                    setParsed(
                      found.scripts.length > 0
                        ? {
                            ...skill,
                            hasScripts: true,
                            warnings: [
                              ...skill.warnings,
                              `The package contains ${found.scripts.length} script file${found.scripts.length === 1 ? "" : "s"} (${found.scripts.slice(0, 3).join(", ")}${found.scripts.length > 3 ? ", …" : ""}). They were not run.`,
                            ],
                          }
                        : skill,
                    );
                  } catch (cause) {
                    toast("Package not opened", {
                      description:
                        cause instanceof Error ? cause.message : "The package could not be read.",
                    });
                  }
                }}
              />
              <button
                type="button"
                onClick={() => archive.current?.click()}
                className="flex w-full flex-col items-center gap-2 rounded-md border border-dashed border-line-strong px-6 py-10 text-center hover:border-primary"
              >
                <FileUp className="size-6 text-muted-foreground" aria-hidden />
                <span className="text-sm font-medium">Choose a ZIP package</span>
                <span className="text-xs text-muted-foreground">
                  Opened in your browser to list its files and read SKILL.md. Nothing inside is run.
                </span>
              </button>
            </TabsContent>
            <TabsContent value="github" className="mt-4 grid gap-3">
              <Field label="Repository or folder URL" htmlFor="skill-github">
                <Input
                  id="skill-github"
                  value={githubUrl}
                  onChange={(event) => setGithubUrl(event.target.value)}
                  placeholder="https://github.com/owner/repo/tree/main/skills/name"
                  className="font-mono text-sm"
                />
              </Field>
              <Button
                className="justify-self-end"
                disabled={!githubUrl.trim()}
                onClick={async () => {
                  const result = await fetchPublicSkill(githubUrl);
                  if (!result.ok) {
                    toast("Skill not imported", { description: result.message, duration: 7000 });
                    return;
                  }
                  setSource(result.source);
                  setParsed(parseSkillMarkdown(result.text));
                }}
              >
                Find skill
              </Button>
              <p className="text-xs text-muted-foreground">
                Works with public repositories: your browser reads the SKILL.md file directly.
                Private repositories need a GitHub connection.
              </p>
            </TabsContent>
          </Tabs>
        )}
      </DialogContent>
    </Dialog>
  );
}

/* ================= Skills library ================= */

export function Skills({ section }: Props) {
  const skills = useCollection("skills");
  const [adding, setAdding] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const selected = skills.find((skill) => skill.id === selectedId) ?? skills[0];
  const shown = skills.filter((skill) =>
    `${skill.name} ${skill.description}`.toLowerCase().includes(query.toLowerCase()),
  );

  const update = (patch: Partial<Skill>) => {
    if (selected)
      omni.patch("skills", selected.id, { ...patch, updatedAt: new Date().toISOString() });
  };

  const saveEdit = () => {
    if (!selected || editing === null) return;
    update({
      body: editing,
      history: [
        ...selected.history,
        { version: selected.version, body: selected.body, savedAt: new Date().toISOString() },
      ],
    });
    setEditing(null);
    toast.success("Skill updated. The previous text is kept for rollback.");
  };

  const duplicate = () => {
    if (!selected) return;
    const id = newId("skill");
    omni.add("skills", {
      ...selected,
      id,
      name: `${selected.name}-copy`,
      origin: "session",
      history: [],
      assignedAgents: [],
      assignedProjects: [],
      updatedAt: new Date().toISOString(),
    });
    setSelectedId(id);
  };

  return (
    <>
      <ScreenHeader
        section={section}
        actions={
          <Button onClick={() => setAdding(true)}>
            <Plus /> Add skill
          </Button>
        }
      />
      <div className="px-4 pt-4 sm:px-6 sm:pt-6 lg:px-8 lg:pt-8">
        <SkillLibrary />
      </div>
      <div className="grid gap-4 p-4 sm:p-6 lg:grid-cols-[20rem_minmax(0,1fr)] lg:p-8">
        <Panel title="Library" eyebrow={`${skills.length} skills`} bodyClassName="p-0">
          <div className="border-b border-line p-3">
            <Input
              aria-label="Search skills"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search skills"
              className="h-8"
            />
          </div>
          {shown.length === 0 ? (
            <p className="p-4 text-sm text-muted-foreground">
              {skills.length === 0 ? "No skills yet." : "No skill matches."}
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {shown.map((skill) => (
                <li key={skill.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedId(skill.id);
                      setEditing(null);
                    }}
                    aria-current={selected?.id === skill.id}
                    className={cn(
                      "block w-full px-4 py-3 text-left hover:bg-accent/50",
                      selected?.id === skill.id && "bg-accent",
                    )}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate font-mono text-sm">{skill.name}</span>
                      <OriginTag origin={skill.origin} />
                    </span>
                    <span className="mt-1 line-clamp-2 block text-xs text-muted-foreground">
                      {skill.description}
                    </span>
                    <Tag className={cn("mt-2", INSTALL_TONE[skill.installStatus])}>
                      {INSTALL_LABEL[skill.installStatus]}
                    </Tag>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        {selected ? (
          <div className="grid content-start gap-4">
            <Panel
              title={selected.name}
              eyebrow={`Version ${selected.version} · ${selected.source}`}
              action={
                <>
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    aria-label="Duplicate skill"
                    onClick={duplicate}
                  >
                    <Copy />
                  </Button>
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    aria-label="Export skill"
                    onClick={() => downloadText("SKILL.md", skillFile(selected), "text/markdown")}
                  >
                    <Download />
                  </Button>
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    aria-label="Uninstall skill"
                    onClick={() => {
                      omni.remove("skills", selected.id);
                      setSelectedId(null);
                    }}
                  >
                    <Trash2 />
                  </Button>
                </>
              }
            >
              <p className="text-sm text-muted-foreground">
                {selected.description || "No description."}
              </p>

              {selected.installStatus === "quarantined" ? (
                <div className="mt-4 rounded-sm border border-warning/40 p-3">
                  <p className="flex items-center gap-2 text-sm font-medium">
                    <ShieldAlert className="size-4 text-warning" aria-hidden /> In quarantine
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    This skill references executable scripts. Read its instructions below. Releasing
                    it lets agents read the instructions; its scripts still need their own
                    authorization and are never run automatically.
                  </p>
                  <Button
                    size="sm"
                    variant="outline"
                    className="mt-3"
                    onClick={() => update({ installStatus: "disabled", securityReview: "passed" })}
                  >
                    I reviewed it — release from quarantine
                  </Button>
                </div>
              ) : (
                <label className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-4 text-sm">
                  <span>
                    <span className="block font-medium">Enabled</span>
                    <span className="block text-muted-foreground">
                      Enabled skills load once an agent runtime exists.
                    </span>
                  </span>
                  <Switch
                    checked={selected.installStatus === "enabled"}
                    onCheckedChange={(checked) =>
                      update({ installStatus: checked ? "enabled" : "disabled" })
                    }
                    aria-label="Enabled"
                  />
                </label>
              )}

              <div className="mt-4 grid gap-4 border-t border-line pt-4 sm:grid-cols-2">
                <Field label="Available to">
                  <Select
                    value={selected.scope}
                    onValueChange={(value) => update({ scope: value as Skill["scope"] })}
                  >
                    <SelectTrigger aria-label="Available to">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="global">Everything (global)</SelectItem>
                      <SelectItem value="project">Assigned projects only</SelectItem>
                      <SelectItem value="agent">Assigned agents only</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
                <Field label="Activation">
                  <Select
                    value={selected.activation}
                    onValueChange={(value) => update({ activation: value as Skill["activation"] })}
                  >
                    <SelectTrigger aria-label="Activation">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="automatic">Automatic when relevant</SelectItem>
                      <SelectItem value="manual">Only when I choose it</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
              </div>

              <dl className="mt-4 grid gap-x-6 gap-y-2 border-t border-line pt-4 text-sm sm:grid-cols-2">
                {[
                  ["Author", selected.author],
                  ["License", selected.license],
                  ["Required tools", selected.requiredTools.join(", ") || "None"],
                  ["Dependencies", selected.dependencies.join(", ") || "None"],
                  ["Permissions", selected.permissions.join(", ") || "None"],
                  ["Security review", selected.securityReview.replace("-", " ")],
                  ["Test status", selected.testStatus],
                  ["Updated", formatWhen(selected.updatedAt)],
                ].map(([label, value]) => (
                  <div key={label} className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-2">
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd className="min-w-0 break-words capitalize first-letter:uppercase">
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>
              <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={async () =>
                    explainUnavailable(
                      await services.packages.activate(selected.id),
                      "Skill not tested",
                    )
                  }
                >
                  Test skill
                </Button>
              </div>
            </Panel>

            <Panel
              title="Instructions"
              bodyClassName="p-0"
              action={
                editing === null ? (
                  <Button size="sm" variant="outline" onClick={() => setEditing(selected.body)}>
                    Edit
                  </Button>
                ) : (
                  <>
                    <Button size="sm" variant="ghost" onClick={() => setEditing(null)}>
                      Cancel
                    </Button>
                    <Button size="sm" onClick={saveEdit}>
                      Save
                    </Button>
                  </>
                )
              }
            >
              {editing === null ? (
                <pre className="max-h-96 overflow-auto p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap">
                  {selected.body || "(empty)"}
                </pre>
              ) : (
                <Textarea
                  aria-label="Skill instructions"
                  value={editing}
                  onChange={(event) => setEditing(event.target.value)}
                  className="min-h-72 rounded-none border-0 bg-transparent p-4 font-mono text-xs shadow-none focus-visible:ring-0"
                />
              )}
              {selected.history.length > 0 ? (
                <div className="border-t border-line p-3">
                  <p className="eyebrow mb-2 flex items-center gap-1.5">
                    <History className="size-3" aria-hidden /> Earlier versions
                  </p>
                  <ul className="grid gap-1.5">
                    {selected.history.map((entry, index) => (
                      <li key={index} className="flex items-center justify-between gap-2 text-sm">
                        <span className="text-muted-foreground">
                          Saved {formatWhen(entry.savedAt)} · {entry.body.length} characters
                        </span>
                        <Button
                          size="xs"
                          variant="outline"
                          onClick={() => {
                            update({
                              body: entry.body,
                              history: selected.history.filter((_, position) => position !== index),
                            });
                            toast.success("Rolled back");
                          }}
                        >
                          Roll back
                        </Button>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </Panel>
            <SessionNote />
          </div>
        ) : (
          <div className="grid content-start gap-4">
            <Panel>
              <EmptyState
                icon={Zap}
                title="Add your first skill"
                body="A skill is a set of instructions the system can follow. Paste or upload a SKILL.md, review what it asks for, and approve it."
                action={
                  <Button onClick={() => setAdding(true)}>
                    <Plus /> Add skill
                  </Button>
                }
              />
            </Panel>
            <Panel title="Needed to go live">
              <RequirementList requires={section.requires} />
            </Panel>
          </div>
        )}
      </div>
      <div className="px-4 pb-4 sm:px-6 sm:pb-6 lg:px-8 lg:pb-8">
        <SkillDirectory />
      </div>
      <AddSkillDialog open={adding} onClose={() => setAdding(false)} onAdded={setSelectedId} />
    </>
  );
}

/* ================= Plugins ================= */

const CATEGORIES = [
  "Productivity",
  "Software development",
  "Research",
  "Design",
  "Creative production",
  "Video",
  "Social media",
  "Business",
  "Sales",
  "Marketing",
  "Finance",
  "Automation",
  "Infrastructure",
  "Knowledge",
  "Personal assistance",
  "Browser control",
  "Computer control",
];

export function Plugins({ section }: Props) {
  const plugins = useCollection("plugins");
  const [text, setText] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0] ?? "");
  const [parsed, setParsed] = useState<ParsedPlugin | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState("all");
  const file = useRef<HTMLInputElement>(null);
  const shown = plugins.filter((plugin) => filter === "all" || plugin.category === filter);

  const inspect = (source: string) => {
    try {
      setParsed(parsePluginManifest(source));
      setError(null);
    } catch (cause) {
      setParsed(null);
      setError(
        cause instanceof SyntaxError
          ? "This is not valid JSON. Paste the whole plugin.json."
          : cause instanceof Error
            ? cause.message
            : "The manifest could not be read.",
      );
    }
  };

  const install = () => {
    if (!parsed) return;
    const plugin: Plugin = {
      id: newId("plugin"),
      name: parsed.name,
      description: parsed.description,
      category,
      version: parsed.version,
      source: "Manifest",
      author: parsed.author,
      license: parsed.license,
      adds: parsed.adds,
      permissions: parsed.hasScripts ? ["Run hooks or commands (blocked until reviewed)"] : [],
      needsCredentials: parsed.needsCredentials,
      hasScripts: parsed.hasScripts,
      compatibility: parsed.adds.hooks > 0 ? "partial" : "unknown",
      installStatus: parsed.hasScripts ? "quarantined" : "disabled",
      origin: "session",
      updatedAt: new Date().toISOString(),
    };
    omni.add("plugins", plugin);
    setParsed(null);
    setText("");
    toast("Plugin added", {
      description: parsed.hasScripts
        ? "It is quarantined because it contains hooks or commands."
        : "It is disabled until you enable it.",
    });
  };

  return (
    <>
      <ScreenHeader section={section} />
      <div className="grid gap-4 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_24rem] lg:p-8">
        <div className="grid content-start gap-4">
          <div className="flex items-center justify-between gap-3">
            <p className="eyebrow">Installed · {plugins.length}</p>
            <Select value={filter} onValueChange={setFilter}>
              <SelectTrigger className="h-8 w-52 text-xs" aria-label="Filter by category">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All categories</SelectItem>
                {CATEGORIES.map((item) => (
                  <SelectItem key={item} value={item}>
                    {item}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {shown.length === 0 ? (
            <Panel>
              <EmptyState
                icon={Puzzle}
                title="No plugins installed"
                body="A plugin bundles skills, agents, commands and servers. Add one from its manifest and review exactly what it brings. No marketplace is connected yet, so there is nothing to browse."
              />
            </Panel>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2">
              {shown.map((plugin) => (
                <li
                  key={plugin.id}
                  className="flex flex-col rounded-md border border-line bg-surface p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-display text-base leading-tight font-extrabold">
                      {plugin.name}
                    </p>
                    <OriginTag origin={plugin.origin} />
                  </div>
                  <p className="mt-1.5 text-sm text-muted-foreground">
                    {plugin.description || "No description."}
                  </p>
                  <p className="mt-3 flex flex-wrap gap-1.5">
                    <Tag>{plugin.category}</Tag>
                    <Tag>v{plugin.version}</Tag>
                    <Tag>{plugin.license}</Tag>
                    <Tag className={INSTALL_TONE[plugin.installStatus]}>
                      {INSTALL_LABEL[plugin.installStatus]}
                    </Tag>
                    <Tag>
                      {plugin.compatibility === "compatible"
                        ? "Compatible"
                        : plugin.compatibility === "partial"
                          ? "Partly compatible"
                          : "Compatibility unknown"}
                    </Tag>
                  </p>
                  <p className="mt-3 text-xs text-muted-foreground">
                    Adds {plugin.adds.skills} skills · {plugin.adds.agents} agents ·{" "}
                    {plugin.adds.commands} commands · {plugin.adds.mcpServers} servers ·{" "}
                    {plugin.adds.hooks} hooks
                    {plugin.needsCredentials ? " · needs credentials" : ""}
                  </p>
                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-3">
                    {plugin.installStatus === "quarantined" ||
                    plugin.installStatus === "awaiting-approval" ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          omni.patch("plugins", plugin.id, { installStatus: "disabled" })
                        }
                      >
                        Reviewed — release
                      </Button>
                    ) : (
                      <label className="flex items-center gap-2 text-sm">
                        <Switch
                          checked={plugin.installStatus === "enabled"}
                          onCheckedChange={(checked) =>
                            omni.patch("plugins", plugin.id, {
                              installStatus: checked ? "enabled" : "disabled",
                            })
                          }
                          aria-label={`Enable ${plugin.name}`}
                        />
                        Enabled
                      </label>
                    )}
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      aria-label={`Remove ${plugin.name}`}
                      onClick={() => omni.remove("plugins", plugin.id)}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="grid content-start gap-4">
          <Panel title="Add a plugin" eyebrow=".claude-plugin/plugin.json">
            {parsed ? (
              <div className="grid gap-4">
                <PreviewRows
                  rows={[
                    ["Name", parsed.name],
                    ["Description", parsed.description || "None"],
                    ["Version", parsed.version],
                    ["Author", parsed.author],
                    ["License", parsed.license],
                    [
                      "Adds",
                      `${parsed.adds.skills} skills, ${parsed.adds.agents} agents, ${parsed.adds.commands} commands, ${parsed.adds.mcpServers} servers, ${parsed.adds.hooks} hooks`,
                    ],
                    [
                      "Credentials",
                      parsed.needsCredentials ? "Requires external credentials" : "None found",
                    ],
                    ["Scripts", parsed.hasScripts ? "Contains hooks or commands" : "None found"],
                  ]}
                />
                {parsed.adds.hooks > 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Hooks written for Anthropic's products are not assumed to work here. They stay
                    off until a compatibility layer supports them.
                  </p>
                ) : null}
                <Field label="Category">
                  <Select value={category} onValueChange={setCategory}>
                    <SelectTrigger aria-label="Category">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CATEGORIES.map((item) => (
                        <SelectItem key={item} value={item}>
                          {item}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                <div className="flex justify-between gap-2">
                  <Button variant="ghost" onClick={() => setParsed(null)}>
                    Back
                  </Button>
                  <Button onClick={install}>
                    <Check /> Approve and add
                  </Button>
                </div>
              </div>
            ) : (
              <div className="grid gap-3">
                <label htmlFor="plugin-text" className="sr-only">
                  Plugin manifest JSON
                </label>
                <Textarea
                  id="plugin-text"
                  rows={9}
                  value={text}
                  onChange={(event) => setText(event.target.value)}
                  className="font-mono text-xs"
                  placeholder={
                    '{\n  "name": "git-workflow",\n  "version": "1.0.0",\n  "description": "Commands for branches and pull requests",\n  "commands": ["./commands/commit.md"]\n}'
                  }
                />
                {error ? (
                  <p role="alert" className="text-sm text-destructive">
                    {error}
                  </p>
                ) : null}
                <input
                  ref={file}
                  type="file"
                  accept=".json,application/json"
                  className="sr-only"
                  tabIndex={-1}
                  aria-hidden
                  onChange={async (event) => {
                    const picked = event.target.files?.[0];
                    event.target.value = "";
                    if (picked) inspect(await picked.text());
                  }}
                />
                <div className="flex flex-wrap gap-2">
                  <Button disabled={!text.trim()} onClick={() => inspect(text)}>
                    Inspect
                  </Button>
                  <Button variant="outline" onClick={() => file.current?.click()}>
                    <FileUp /> Upload manifest
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  GitHub, marketplace and ZIP installs need the package inspector. Imported content
                  is treated as untrusted until reviewed.
                </p>
              </div>
            )}
          </Panel>
          <Panel title="Needed to go live">
            <RequirementList requires={section.requires} compact />
          </Panel>
        </div>
      </div>
    </>
  );
}
