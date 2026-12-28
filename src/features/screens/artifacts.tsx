import { Markdown } from "@/components/omni/markdown";
import { Download, GalleryHorizontalEnd, Plus, Save, Trash2 } from "lucide-react";
import { type FormEvent, useEffect, useState } from "react";
import { toast } from "sonner";

import {
  EmptyState,
  Field,
  formatWhen,
  OriginTag,
  Panel,
  SessionNote,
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { ScreenHeader } from "@/features/generic/screen-header";
import type { ArtifactKind } from "@/lib/contracts";
import { downloadText } from "@/lib/download";
import type { Section } from "@/lib/registry/environments";
import { newId, omni, useCollection, useOmniState } from "@/lib/store/omni-store";
import { cn } from "@/lib/utils";

const KINDS: Array<{ value: ArtifactKind; label: string; extension: string }> = [
  { value: "markdown", label: "Document", extension: "md" },
  { value: "html", label: "Web page", extension: "html" },
  { value: "code", label: "Code", extension: "txt" },
  { value: "text", label: "Plain text", extension: "txt" },
];

export function Artifacts({ section }: { section: Section }) {
  const artifacts = useCollection("artifacts");
  const { activeProjectId } = useOmniState();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<ArtifactKind>("markdown");
  const selected = artifacts.find((artifact) => artifact.id === selectedId) ?? artifacts[0];
  const [versionNumber, setVersionNumber] = useState<number | null>(null);
  const version =
    selected?.versions.find((item) => item.number === versionNumber) ?? selected?.versions.at(-1);
  const [content, setContent] = useState("");

  useEffect(() => {
    setContent(version?.content ?? "");
  }, [selected?.id, version?.number, version?.content]);

  const create = (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim()) return;
    const id = newId("artifact");
    const now = new Date().toISOString();
    omni.add("artifacts", {
      id,
      title: title.trim(),
      kind,
      versions: [{ number: 1, content: "", savedAt: now }],
      projectId: activeProjectId,
      origin: "session",
      createdAt: now,
    });
    setSelectedId(id);
    setVersionNumber(null);
    setTitle("");
  };

  const saveVersion = () => {
    if (!selected) return;
    const next = (selected.versions.at(-1)?.number ?? 0) + 1;
    omni.patch("artifacts", selected.id, {
      versions: [
        ...selected.versions,
        { number: next, content, savedAt: new Date().toISOString() },
      ],
    });
    setVersionNumber(null);
    toast.success(`Saved as version ${next}`);
  };

  const dirty = content !== (version?.content ?? "");
  const extension = KINDS.find((item) => item.value === selected?.kind)?.extension ?? "txt";

  return (
    <>
      <ScreenHeader section={section} />
      <div className="grid gap-4 p-4 sm:p-6 lg:grid-cols-[18rem_minmax(0,1fr)] lg:p-8">
        <div className="grid content-start gap-4">
          <Panel title="New artifact">
            <form onSubmit={create} className="grid gap-3">
              <Field label="Title" htmlFor="artifact-title">
                <Input
                  id="artifact-title"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="Launch plan"
                />
              </Field>
              <Field label="Type">
                <Select value={kind} onValueChange={(value) => setKind(value as ArtifactKind)}>
                  <SelectTrigger aria-label="Artifact type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {KINDS.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Button type="submit" disabled={!title.trim()}>
                <Plus /> Create
              </Button>
            </form>
          </Panel>
          <Panel title="Library" bodyClassName="p-0">
            {artifacts.length === 0 ? (
              <p className="p-4 text-sm text-muted-foreground">No artifacts yet.</p>
            ) : (
              <ul className="divide-y divide-line">
                {artifacts.map((artifact) => (
                  <li key={artifact.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedId(artifact.id);
                        setVersionNumber(null);
                      }}
                      aria-current={selected?.id === artifact.id}
                      className={cn(
                        "flex w-full items-center justify-between gap-2 px-4 py-2.5 text-left hover:bg-accent/50",
                        selected?.id === artifact.id && "bg-accent",
                      )}
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium">{artifact.title}</span>
                        <span className="block text-xs text-muted-foreground">
                          {KINDS.find((item) => item.value === artifact.kind)?.label} · v
                          {artifact.versions.length}
                        </span>
                      </span>
                      <OriginTag origin={artifact.origin} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        {selected ? (
          <Panel
            title={selected.title}
            eyebrow={`Version ${version?.number ?? 1} of ${selected.versions.length}`}
            bodyClassName="p-0"
            action={
              <>
                <Select
                  value={String(version?.number ?? 1)}
                  onValueChange={(value) => setVersionNumber(Number(value))}
                >
                  <SelectTrigger className="h-8 w-28 text-xs" aria-label="Version">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {selected.versions.map((item) => (
                      <SelectItem key={item.number} value={String(item.number)}>
                        v{item.number} · {formatWhen(item.savedAt)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button size="sm" variant="outline" disabled={!dirty} onClick={saveVersion}>
                  <Save /> Save version
                </Button>
                <Button
                  size="icon-sm"
                  variant="ghost"
                  aria-label="Export artifact"
                  onClick={() =>
                    downloadText(
                      `${selected.title.replace(/[^\w-]+/g, "-").toLowerCase()}.${extension}`,
                      content,
                    )
                  }
                >
                  <Download />
                </Button>
                <Button
                  size="icon-sm"
                  variant="ghost"
                  aria-label="Delete artifact"
                  onClick={() => {
                    omni.remove("artifacts", selected.id);
                    setSelectedId(null);
                  }}
                >
                  <Trash2 />
                </Button>
              </>
            }
          >
            <Tabs defaultValue="edit">
              <TabsList className="m-3 mb-0">
                <TabsTrigger value="edit">Edit</TabsTrigger>
                <TabsTrigger value="preview">Preview</TabsTrigger>
              </TabsList>
              <TabsContent value="edit" className="m-0">
                <Textarea
                  aria-label={`Content of ${selected.title}`}
                  value={content}
                  onChange={(event) => setContent(event.target.value)}
                  placeholder="Start writing"
                  className="min-h-[30rem] resize-y rounded-none border-0 bg-transparent p-5 font-mono text-sm leading-relaxed shadow-none focus-visible:ring-0"
                />
              </TabsContent>
              <TabsContent value="preview" className="m-0">
                {selected.kind === "html" ? (
                  <div className="p-3">
                    <iframe
                      title={`Preview of ${selected.title}`}
                      sandbox=""
                      srcDoc={`<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:; form-action 'none'; base-uri 'none'">${content}`}
                      className="h-[30rem] w-full rounded-sm border border-line bg-white"
                    />
                    <p className="mt-2 text-xs text-muted-foreground">
                      Isolated preview: scripts, forms and external resources are blocked; links may
                      still navigate inside this isolated frame.
                    </p>
                  </div>
                ) : selected.kind === "markdown" ? (
                  <div className="omni-prose min-h-[30rem] p-5">
                    {content ? (
                      <Markdown>{content}</Markdown>
                    ) : (
                      <p className="text-muted-foreground">Nothing written yet.</p>
                    )}
                  </div>
                ) : (
                  <pre className="min-h-[30rem] overflow-x-auto p-5 font-mono text-sm leading-relaxed whitespace-pre-wrap">
                    {content || "Nothing written yet."}
                  </pre>
                )}
              </TabsContent>
            </Tabs>
            <div className="border-t border-line px-4 py-2.5">
              <SessionNote />
            </div>
          </Panel>
        ) : (
          <Panel>
            <EmptyState
              icon={GalleryHorizontalEnd}
              title="Create your first artifact"
              body="An artifact is a document, web page or piece of code you can edit, version, preview and export. Artifacts made by AI appear here once a provider is connected."
            />
          </Panel>
        )}
      </div>
    </>
  );
}
