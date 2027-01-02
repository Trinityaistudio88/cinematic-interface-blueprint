import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useOwnerSession } from "@/hooks/use-foundation";
import { services } from "@/lib/api/client";
import { BrainCircuit, Pencil, Plus, Trash2 } from "lucide-react";
import { type FormEvent, useEffect, useState } from "react";

import {
  EmptyState,
  Field,
  formatWhen,
  OriginTag,
  Panel,
  SessionNote,
  Tag,
} from "@/components/omni/primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ScreenHeader } from "@/features/generic/screen-header";
import { MEMORY_SCOPES, type MemoryRecord, type MemoryScope } from "@/lib/contracts";
import type { Section } from "@/lib/registry/environments";
import { newId, omni, useCollection, useOmniState } from "@/lib/store/omni-store";
import { cn } from "@/lib/utils";

const SCOPE_LABEL: Record<MemoryScope, string> = {
  global: "Global",
  personal: "Personal preferences",
  project: "Project",
  agent: "Agent",
  conversation: "Conversation",
  business: "Business knowledge",
  document: "Documents",
  procedure: "Learned procedures",
  decision: "Decisions",
};
const VISIBILITY: Array<{ value: MemoryRecord["visibility"]; label: string }> = [
  { value: "private", label: "Only me" },
  { value: "project", label: "This project" },
  { value: "agents", label: "My agents" },
];

const blank = {
  scope: "global" as MemoryScope,
  title: "",
  content: "",
  source: "",
  visibility: "private" as MemoryRecord["visibility"],
};

export function Memory({ section }: { section: Section }) {
  const session = useOwnerSession();
  const owner = session.data?.ok === true && session.data.data.mode === "owner";
  const preview = session.data?.ok === true && session.data.data.mode === "preview";
  const { activeProjectId } = useOmniState();
  const projects = useCollection("projects");
  const projectId = projects.some((p) => p.id === activeProjectId && p.origin === "persisted")
    ? activeProjectId
    : null;
  const validContext = activeProjectId === null || projectId !== null;
  const queryClient = useQueryClient();
  const remote = useQuery({
    queryKey: ["foundation", "memory", projectId],
    queryFn: () => services.foundation.listMemory(projectId),
    enabled: owner && validContext,
    retry: false,
  });
  const drafts = useCollection("memory");
  const saved = owner && validContext && remote.data?.ok ? remote.data.data : [];
  const memory: MemoryRecord[] = owner
    ? saved.map((m) => ({ ...m, visibility: "private", owner: "Owner", origin: "persisted" }))
    : preview
      ? drafts
      : [];
  const [saving, setSaving] = useState(false);
  const [filter, setFilter] = useState<MemoryScope | "all">("all");
  const [query, setQuery] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(blank);
  useEffect(() => {
    setEditingId(null);
    setForm(blank);
    setFilter("all");
    setQuery("");
  }, [projectId, owner]);

  const shown = memory.filter(
    (record) =>
      (filter === "all" || record.scope === filter) &&
      `${record.title} ${record.content}`.toLowerCase().includes(query.toLowerCase()),
  );

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (!form.title.trim() || !form.content.trim() || saving || (!owner && !preview)) return;
    if (owner) {
      if (!validContext) {
        toast.error("Select a saved project or All projects first.");
        return;
      }
      if (editingId && !saved.some((m) => m.id === editingId)) {
        toast.error("The record is no longer in this scope.");
        return;
      }
      const data = {
        scope: projectId
          ? ("project" as const)
          : form.scope === "personal"
            ? ("personal" as const)
            : ("global" as const),
        projectId,
        title: form.title.trim(),
        content: form.content.trim(),
        source: form.source.trim() || "Entered by owner",
      };
      setSaving(true);
      try {
        const current = saved.find((m) => m.id === editingId);
        const result = current
          ? await services.foundation.updateMemory(current.id, current.revision, data)
          : await services.foundation.createMemory(data);
        if (!result.ok) {
          toast.error(result.message);
          return;
        }
        await queryClient.invalidateQueries({ queryKey: ["foundation", "memory", projectId] });
        setEditingId(null);
        setForm(blank);
        toast.success("Memory saved privately");
      } finally {
        setSaving(false);
      }
      return;
    }
    const now = new Date().toISOString();
    const values = {
      ...form,
      title: form.title.trim(),
      content: form.content.trim(),
      source: form.source.trim() || "Entered by owner",
    };
    if (editingId) omni.patch("memory", editingId, { ...values, updatedAt: now });
    else
      omni.add("memory", {
        id: newId("memory"),
        ...values,
        owner: "Owner",
        origin: "session",
        createdAt: now,
        updatedAt: now,
      });
    setEditingId(null);
    setForm(blank);
  };

  const remove = async (record: MemoryRecord) => {
    if (preview) {
      omni.remove("memory", record.id);
      return;
    }
    const current = saved.find((m) => m.id === record.id);
    if (!owner || !current || saving || !window.confirm("Delete this saved memory permanently?"))
      return;
    setSaving(true);
    try {
      const result = await services.foundation.deleteMemory(
        current.id,
        current.revision,
        current.projectId,
      );
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      await queryClient.invalidateQueries({ queryKey: ["foundation", "memory", projectId] });
      if (editingId === current.id) {
        setEditingId(null);
        setForm(blank);
      }
    } finally {
      setSaving(false);
    }
  };
  const edit = (record: MemoryRecord) => {
    setEditingId(record.id);
    setForm({
      scope: record.scope,
      title: record.title,
      content: record.content,
      source: record.source,
      visibility: record.visibility,
    });
  };

  return (
    <>
      <ScreenHeader section={section} />
      <div className="grid gap-4 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:p-8">
        <div className="grid min-w-0 content-start gap-4">
          <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center">
            <Input
              aria-label="Search memory"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search memory"
              className="sm:max-w-xs"
            />
            <ul className="flex min-w-0 gap-1.5 overflow-x-auto" aria-label="Filter by kind">
              {(["all", ...MEMORY_SCOPES] as const).map((scope) => (
                <li key={scope} className="shrink-0">
                  <button
                    type="button"
                    onClick={() => setFilter(scope)}
                    aria-pressed={filter === scope}
                    className={cn(
                      "h-8 rounded-sm border px-2.5 text-xs whitespace-nowrap",
                      filter === scope
                        ? "border-primary text-primary"
                        : "border-line text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {scope === "all" ? "All" : SCOPE_LABEL[scope]}
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <Panel bodyClassName="p-0">
            {owner && !validContext ? (
              <p className="p-4 text-sm text-muted-foreground">
                Select a saved project or All projects.
              </p>
            ) : owner && remote.isPending ? (
              <p className="p-4 text-sm">Loading private memory…</p>
            ) : owner && remote.data?.ok === false ? (
              <p role="alert" className="p-4 text-sm">
                {remote.data.message}
              </p>
            ) : shown.length === 0 ? (
              <EmptyState
                icon={BrainCircuit}
                title="Nothing remembered here"
                body="Add what the system should know. Every record keeps its source, owner, dates and who may use it."
              />
            ) : (
              <ul className="divide-y divide-line">
                {shown.map((record) => (
                  <li key={record.id} className="px-4 py-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium">{record.title}</p>
                      <Tag>{SCOPE_LABEL[record.scope]}</Tag>
                      <OriginTag origin={record.origin} />
                      <span className="ml-auto flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          aria-label={`Edit ${record.title}`}
                          onClick={() => edit(record)}
                        >
                          <Pencil />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          aria-label={`Delete ${record.title}`}
                          disabled={saving}
                          onClick={() => void remove(record)}
                        >
                          <Trash2 />
                        </Button>
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm text-muted-foreground">{record.content}</p>
                    <dl className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
                      <div className="flex gap-1.5">
                        <dt>Source</dt>
                        <dd className="text-foreground">{record.source}</dd>
                      </div>
                      <div className="flex gap-1.5">
                        <dt>Owner</dt>
                        <dd className="text-foreground">{record.owner}</dd>
                      </div>
                      <div className="flex gap-1.5">
                        <dt>Visible to</dt>
                        <dd className="text-foreground">
                          {VISIBILITY.find((item) => item.value === record.visibility)?.label}
                        </dd>
                      </div>
                      <div className="flex gap-1.5">
                        <dt>Updated</dt>
                        <dd className="text-foreground">{formatWhen(record.updatedAt)}</dd>
                      </div>
                    </dl>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        <Panel title={editingId ? "Edit memory" : "Add memory"}>
          <form onSubmit={save} className="grid gap-4">
            <Field label="Kind">
              <Select
                value={owner && projectId ? "project" : form.scope}
                disabled={owner && !!projectId}
                onValueChange={(value) =>
                  setForm((current) => ({ ...current, scope: value as MemoryScope }))
                }
              >
                <SelectTrigger aria-label="Memory kind">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MEMORY_SCOPES.filter(
                    (scope) =>
                      !owner ||
                      (projectId
                        ? scope === "project"
                        : scope === "global" || scope === "personal"),
                  ).map((scope) => (
                    <SelectItem key={scope} value={scope}>
                      {SCOPE_LABEL[scope]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Title" htmlFor="memory-title">
              <Input
                id="memory-title"
                value={form.title}
                onChange={(event) =>
                  setForm((current) => ({ ...current, title: event.target.value }))
                }
              />
            </Field>
            <Field label="What to remember" htmlFor="memory-content">
              <Textarea
                id="memory-content"
                rows={4}
                value={form.content}
                onChange={(event) =>
                  setForm((current) => ({ ...current, content: event.target.value }))
                }
              />
            </Field>
            <Field label="Source" htmlFor="memory-source" hint="Where this came from.">
              <Input
                id="memory-source"
                value={form.source}
                onChange={(event) =>
                  setForm((current) => ({ ...current, source: event.target.value }))
                }
                placeholder="Entered by owner"
              />
            </Field>
            <Field label="Who may use it">
              <Select
                value={owner ? "private" : form.visibility}
                disabled={owner}
                onValueChange={(value) =>
                  setForm((current) => ({
                    ...current,
                    visibility: value as MemoryRecord["visibility"],
                  }))
                }
              >
                <SelectTrigger aria-label="Visibility">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {VISIBILITY.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <div className="flex gap-2">
              <Button
                type="submit"
                disabled={
                  !form.title.trim() ||
                  !form.content.trim() ||
                  saving ||
                  (!owner && !preview) ||
                  (owner && (!validContext || remote.data?.ok !== true))
                }
              >
                <Plus /> {editingId ? "Save changes" : "Add memory"}
              </Button>
              {editingId ? (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setEditingId(null);
                    setForm(blank);
                  }}
                >
                  Cancel
                </Button>
              ) : null}
            </div>
            {preview ? (
              <SessionNote>
                Kept for this visit only. Private, project and agent memory stay separate once
                storage exists.
              </SessionNote>
            ) : (
              <p className="text-xs text-muted-foreground">
                {owner
                  ? "Saved privately in the selected workspace context. Agent access is not enabled."
                  : "Owner session required."}
              </p>
            )}
          </form>
        </Panel>
      </div>
    </>
  );
}
