import { BrainCircuit, Pencil, Plus, Trash2 } from "lucide-react";
import { type FormEvent, useState } from "react";

import { EmptyState, Field, formatWhen, OriginTag, Panel, SessionNote, Tag } from "@/components/omni/primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ScreenHeader } from "@/features/generic/screen-header";
import { MEMORY_SCOPES, type MemoryRecord, type MemoryScope } from "@/lib/contracts";
import type { Section } from "@/lib/registry/environments";
import { newId, omni, useCollection } from "@/lib/store/omni-store";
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

const blank = { scope: "global" as MemoryScope, title: "", content: "", source: "", visibility: "private" as MemoryRecord["visibility"] };

export function Memory({ section }: { section: Section }) {
  const memory = useCollection("memory");
  const [filter, setFilter] = useState<MemoryScope | "all">("all");
  const [query, setQuery] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(blank);

  const shown = memory.filter(
    (record) =>
      (filter === "all" || record.scope === filter) &&
      `${record.title} ${record.content}`.toLowerCase().includes(query.toLowerCase()),
  );

  const save = (event: FormEvent) => {
    event.preventDefault();
    if (!form.title.trim() || !form.content.trim()) return;
    const now = new Date().toISOString();
    const values = { ...form, title: form.title.trim(), content: form.content.trim(), source: form.source.trim() || "Entered by owner" };
    if (editingId) omni.patch("memory", editingId, { ...values, updatedAt: now });
    else omni.add("memory", { id: newId("memory"), ...values, owner: "Owner", origin: "session", createdAt: now, updatedAt: now });
    setEditingId(null);
    setForm(blank);
  };

  const edit = (record: MemoryRecord) => {
    setEditingId(record.id);
    setForm({ scope: record.scope, title: record.title, content: record.content, source: record.source, visibility: record.visibility });
  };

  return (
    <>
      <ScreenHeader section={section} />
      <div className="grid gap-4 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:p-8">
        <div className="grid min-w-0 content-start gap-4">
          <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center">
            <Input aria-label="Search memory" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search memory" className="sm:max-w-xs" />
            <ul className="flex min-w-0 gap-1.5 overflow-x-auto" aria-label="Filter by kind">
              {(["all", ...MEMORY_SCOPES] as const).map((scope) => (
                <li key={scope} className="shrink-0">
                  <button
                    type="button"
                    onClick={() => setFilter(scope)}
                    aria-pressed={filter === scope}
                    className={cn("h-8 rounded-sm border px-2.5 text-xs whitespace-nowrap", filter === scope ? "border-primary text-primary" : "border-line text-muted-foreground hover:text-foreground")}
                  >
                    {scope === "all" ? "All" : SCOPE_LABEL[scope]}
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <Panel bodyClassName="p-0">
            {shown.length === 0 ? (
              <EmptyState icon={BrainCircuit} title="Nothing remembered here" body="Add what the system should know. Every record keeps its source, owner, dates and who may use it." />
            ) : (
              <ul className="divide-y divide-line">
                {shown.map((record) => (
                  <li key={record.id} className="px-4 py-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium">{record.title}</p>
                      <Tag>{SCOPE_LABEL[record.scope]}</Tag>
                      <OriginTag origin={record.origin} />
                      <span className="ml-auto flex gap-1">
                        <Button variant="ghost" size="icon-xs" aria-label={`Edit ${record.title}`} onClick={() => edit(record)}><Pencil /></Button>
                        <Button variant="ghost" size="icon-xs" aria-label={`Delete ${record.title}`} onClick={() => omni.remove("memory", record.id)}><Trash2 /></Button>
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm text-muted-foreground">{record.content}</p>
                    <dl className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
                      <div className="flex gap-1.5"><dt>Source</dt><dd className="text-foreground">{record.source}</dd></div>
                      <div className="flex gap-1.5"><dt>Owner</dt><dd className="text-foreground">{record.owner}</dd></div>
                      <div className="flex gap-1.5"><dt>Visible to</dt><dd className="text-foreground">{VISIBILITY.find((item) => item.value === record.visibility)?.label}</dd></div>
                      <div className="flex gap-1.5"><dt>Updated</dt><dd className="text-foreground">{formatWhen(record.updatedAt)}</dd></div>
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
              <Select value={form.scope} onValueChange={(value) => setForm((current) => ({ ...current, scope: value as MemoryScope }))}>
                <SelectTrigger aria-label="Memory kind"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {MEMORY_SCOPES.map((scope) => <SelectItem key={scope} value={scope}>{SCOPE_LABEL[scope]}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Title" htmlFor="memory-title">
              <Input id="memory-title" value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} />
            </Field>
            <Field label="What to remember" htmlFor="memory-content">
              <Textarea id="memory-content" rows={4} value={form.content} onChange={(event) => setForm((current) => ({ ...current, content: event.target.value }))} />
            </Field>
            <Field label="Source" htmlFor="memory-source" hint="Where this came from.">
              <Input id="memory-source" value={form.source} onChange={(event) => setForm((current) => ({ ...current, source: event.target.value }))} placeholder="Entered by owner" />
            </Field>
            <Field label="Who may use it">
              <Select value={form.visibility} onValueChange={(value) => setForm((current) => ({ ...current, visibility: value as MemoryRecord["visibility"] }))}>
                <SelectTrigger aria-label="Visibility"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {VISIBILITY.map((item) => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            <div className="flex gap-2">
              <Button type="submit" disabled={!form.title.trim() || !form.content.trim()}><Plus /> {editingId ? "Save changes" : "Add memory"}</Button>
              {editingId ? <Button type="button" variant="ghost" onClick={() => { setEditingId(null); setForm(blank); }}>Cancel</Button> : null}
            </div>
            <SessionNote>Kept for this visit only. Private, project and agent memory stay separate once storage exists.</SessionNote>
          </form>
        </Panel>
      </div>
    </>
  );
}
