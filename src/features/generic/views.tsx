import { GITHUB_ROWS } from "@/features/developer/github-rows";
import { useGithubLive } from "@/hooks/use-github";
import { useQuery } from "@tanstack/react-query";
import { Markdown } from "@/components/omni/markdown";
import { ArrowRight, Download, Eye, Pencil, Plus, Trash2, Unplug } from "lucide-react";
import { useState } from "react";

import {
  EmptyState,
  explainUnavailable,
  OriginTag,
  Panel,
  RequirementList,
  SessionNote,
} from "@/components/omni/primitives";
import { SectionLink } from "@/components/omni/section-link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { services } from "@/lib/api/client";
import { downloadText } from "@/lib/download";
import type { Section, SectionView } from "@/lib/registry/environments";
import { REQUIREMENTS } from "@/lib/registry/requirements";
import { newId, omni, useOmniState } from "@/lib/store/omni-store";
import { cn } from "@/lib/utils";
import { ScreenHeader } from "./screen-header";

type ViewOf<T extends SectionView["type"]> = Extract<SectionView, { type: T }>;

function Aside({ section }: { section: Section }) {
  return (
    <div className="grid content-start gap-4">
      <Panel title="Needed to go live">
        <RequirementList requires={section.requires} />
      </Panel>
      <Panel title="On this screen">
        <ul className="grid gap-1.5 text-sm">
          {section.includes.map((item) => (
            <li key={item} className="flex gap-2">
              <span className="mt-2 size-1 shrink-0 rounded-full bg-primary" aria-hidden />
              {item}
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}

/* ---------- Lists that come from a connected service ---------- */

export function RemoteView({ section, view }: { section: Section; view: ViewOf<"remote"> }) {
  const { prefs } = useOmniState();
  const githubLive = useGithubLive();
  const source = view.source;
  const live = useQuery({
    queryKey: ["github", "rows", source],
    queryFn: () => GITHUB_ROWS[source!](),
    enabled: githubLive && source !== undefined && !prefs.demo,
  });
  const rows = prefs.demo ? (view.demoRows ?? []) : live.data?.ok ? live.data.data : [];
  const connectable = section.requires.find((id) => REQUIREMENTS[id].template !== null);

  const action = connectable ? (
    <SectionLink
      env="control"
      section="connections"
      className="inline-flex h-9 items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
    >
      {view.action} <ArrowRight className="size-4" aria-hidden />
    </SectionLink>
  ) : (
    <SectionLink
      env="control"
      className="inline-flex h-9 items-center gap-2 rounded-md border border-input px-4 text-sm font-medium hover:bg-accent"
    >
      {view.action} <ArrowRight className="size-4" aria-hidden />
    </SectionLink>
  );

  return (
    <>
      <ScreenHeader section={section} actions={action} />
      <div className="grid gap-4 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:p-8">
        <Panel bodyClassName="p-0" className="overflow-hidden">
          <div
            className="overflow-x-auto focus-visible:outline focus-visible:outline-ring"
            tabIndex={0}
            role="region"
            aria-label={section.title + " table"}
          >
            <table className="w-full min-w-[36rem] text-left text-sm">
              <thead>
                <tr className="border-b border-line">
                  {view.columns.map((column) => (
                    <th key={column} scope="col" className="eyebrow px-4 py-3 font-medium">
                      {column}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, index) => (
                  <tr key={index} className="border-b border-line last:border-0 hover:bg-accent/40">
                    {row.map((cell, cellIndex) => (
                      <td
                        key={cellIndex}
                        className={cn(
                          "px-4 py-3",
                          cellIndex === 0 ? "font-medium" : "text-muted-foreground",
                        )}
                      >
                        <span className="flex items-center gap-2">
                          {cell}
                          {cellIndex === 0 && prefs.demo ? <OriginTag origin="demo" /> : null}
                        </span>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {rows.length === 0 ? (
            <EmptyState
              icon={Unplug}
              title="Nothing to show yet"
              body={
                live.data && !live.data.ok
                  ? live.data.message
                  : prefs.demo
                    ? "There is no demo content for this screen. It fills with real records once its requirements are met."
                    : "This list fills with real records once its requirements are met. Nothing is shown until it is real."
              }
              action={action}
            />
          ) : null}
        </Panel>
        <Aside section={section} />
      </div>
    </>
  );
}

/* ---------- Document editors ---------- */

export function EditorView({ section, view }: { section: Section; view: ViewOf<"editor"> }) {
  const { docs } = useOmniState();
  const value = docs[view.docKey] ?? "";
  const [preview, setPreview] = useState(false);
  const words = value.trim() ? value.trim().split(/\s+/).length : 0;

  return (
    <>
      <ScreenHeader
        section={section}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => setPreview((current) => !current)}>
              {preview ? <Pencil /> : <Eye />} {preview ? "Edit" : "Preview"}
            </Button>
            <Button
              size="sm"
              disabled={!value}
              onClick={() => downloadText(view.fileName, value, "text/markdown")}
            >
              <Download /> Export
            </Button>
          </>
        }
      />
      <div className="grid gap-4 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:p-8">
        <Panel
          title={view.fileName}
          action={<span className="text-xs text-muted-foreground">{words} words</span>}
          bodyClassName="p-0"
        >
          {preview ? (
            <div className="omni-prose min-h-[28rem] p-5">
              {value ? (
                <Markdown>{value}</Markdown>
              ) : (
                <p className="text-muted-foreground">Nothing written yet.</p>
              )}
            </div>
          ) : (
            <Textarea
              aria-label={section.title}
              value={value}
              onChange={(event) => omni.setDoc(view.docKey, event.target.value)}
              placeholder={view.placeholder}
              className="min-h-[28rem] resize-y rounded-none border-0 bg-transparent p-5 font-mono text-sm leading-relaxed shadow-none focus-visible:ring-0"
            />
          )}
          <div className="border-t border-line px-4 py-2.5">
            <SessionNote />
          </div>
        </Panel>
        <Aside section={section} />
      </div>
    </>
  );
}

/* ---------- Boards: storyboards, shot lists, campaigns, calendars ---------- */

export function BoardView({ section, view }: { section: Section; view: ViewOf<"board"> }) {
  const { boards } = useOmniState();
  const cards = boards[view.boardKey] ?? [];
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  const add = (column: string) => {
    const title = (drafts[column] ?? "").trim();
    if (!title) return;
    omni.addCard(view.boardKey, { id: newId("card"), column, title, note: "" });
    setDrafts((current) => ({ ...current, [column]: "" }));
  };

  return (
    <>
      <ScreenHeader section={section} />
      <div className="p-4 sm:p-6 lg:p-8">
        <div className="flex gap-4 overflow-x-auto pb-4">
          {view.columns.map((column) => {
            const columnCards = cards.filter((card) => card.column === column);
            return (
              <section
                key={column}
                aria-label={column}
                className={cn(
                  "flex shrink-0 flex-col rounded-md border border-line bg-surface",
                  view.columns.length === 1 ? "w-full" : view.columns.length > 5 ? "w-52" : "w-72",
                )}
              >
                <div className="flex h-11 items-center justify-between border-b border-line px-3">
                  <h2 className="eyebrow">{column}</h2>
                  <span className="font-mono text-xs text-muted-foreground">
                    {columnCards.length}
                  </span>
                </div>
                <ul
                  className={cn(
                    "grid gap-2 p-2",
                    view.columns.length === 1 && "sm:grid-cols-2 xl:grid-cols-4",
                  )}
                >
                  {columnCards.map((card, index) => (
                    <li key={card.id} className="group rounded-sm border border-line bg-background">
                      {view.frames ? (
                        <div className="cine-grid relative aspect-video border-b border-line bg-surface">
                          <span className="absolute top-2 left-2 font-mono text-[10px] text-muted-foreground">
                            {String(index + 1).padStart(2, "0")}
                          </span>
                          <span className="absolute inset-0 flex items-center justify-center text-xs text-muted-foreground">
                            No image yet
                          </span>
                        </div>
                      ) : null}
                      <div className="p-2.5">
                        <p className="text-sm font-medium">{card.title}</p>
                        <div className="mt-2 flex items-center justify-between gap-2">
                          {view.columns.length > 1 ? (
                            <Select
                              value={card.column}
                              onValueChange={(next) => omni.moveCard(view.boardKey, card.id, next)}
                            >
                              <SelectTrigger
                                aria-label={`Move ${card.title}`}
                                className="h-7 min-w-0 flex-1 text-xs"
                              >
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {view.columns.map((option) => (
                                  <SelectItem key={option} value={option}>
                                    {option}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          ) : (
                            <OriginTag origin="session" />
                          )}
                          <button
                            type="button"
                            onClick={() => omni.removeCard(view.boardKey, card.id)}
                            className="text-muted-foreground hover:text-destructive"
                            aria-label={`Remove ${card.title}`}
                          >
                            <Trash2 className="size-3.5" aria-hidden />
                          </button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
                <form
                  className="mt-auto flex gap-1.5 border-t border-line p-2"
                  onSubmit={(event) => {
                    event.preventDefault();
                    add(column);
                  }}
                >
                  <Input
                    aria-label={`New ${view.itemLabel} in ${column}`}
                    value={drafts[column] ?? ""}
                    onChange={(event) =>
                      setDrafts((current) => ({ ...current, [column]: event.target.value }))
                    }
                    placeholder={`Add ${view.itemLabel}`}
                    className="h-8 text-sm"
                  />
                  <Button
                    type="submit"
                    size="icon-sm"
                    variant="secondary"
                    aria-label={`Add ${view.itemLabel} to ${column}`}
                  >
                    <Plus />
                  </Button>
                </form>
              </section>
            );
          })}
        </div>
        <div className="mt-2 grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <SessionNote />
          <div className="lg:col-start-2">
            <Panel title="Needed to go live">
              <RequirementList requires={section.requires} compact />
            </Panel>
          </div>
        </div>
      </div>
    </>
  );
}

/* ---------- Consoles: terminal, builds, preview ---------- */

export function ConsoleView({ section, view }: { section: Section; view: ViewOf<"console"> }) {
  const [lines, setLines] = useState<string[]>([]);
  const [command, setCommand] = useState("");

  const run = async () => {
    const text = command.trim();
    if (!text) return;
    setCommand("");
    const result = await services.missions.start("terminal");
    setLines((current) => [
      ...current,
      `$ ${text}`,
      "  not run — no execution worker is connected",
    ]);
    explainUnavailable(result, "Command not run");
  };

  return (
    <>
      <ScreenHeader section={section} />
      <div className="grid gap-4 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:p-8">
        <section className="flex min-h-[28rem] flex-col overflow-hidden rounded-md border border-line bg-surface">
          <div className="flex h-10 items-center justify-between border-b border-line px-4">
            <p className="font-mono text-xs">{view.label}</p>
            <p className="flex items-center gap-2 text-xs text-muted-foreground">
              <span className="size-1.5 rounded-full bg-muted-foreground" aria-hidden />{" "}
              Disconnected
            </p>
          </div>
          <div
            role="log"
            aria-live="polite"
            className="flex-1 overflow-y-auto p-4 font-mono text-xs leading-relaxed text-muted-foreground"
          >
            <p>Trinity Omni — {view.label.toLowerCase()}</p>
            <p>No execution worker is connected. Output appears here when one is.</p>
            {lines.map((line, index) => (
              <p
                key={index}
                className={line.startsWith("$") ? "mt-2 text-foreground" : "text-warning"}
              >
                {line}
              </p>
            ))}
          </div>
          <form
            className="flex items-center gap-2 border-t border-line px-4 py-2"
            onSubmit={(event) => {
              event.preventDefault();
              void run();
            }}
          >
            <span className="font-mono text-xs text-primary" aria-hidden>
              $
            </span>
            <input
              aria-label="Command"
              value={command}
              onChange={(event) => setCommand(event.target.value)}
              placeholder="Type a command"
              className="h-8 min-w-0 flex-1 bg-transparent font-mono text-xs outline-hidden placeholder:text-muted-foreground"
            />
            <Button type="submit" size="sm" variant="secondary">
              Run
            </Button>
          </form>
        </section>
        <Aside section={section} />
      </div>
    </>
  );
}

/* ---------- Media direction workspaces ---------- */

const RATIOS: Record<ViewOf<"generator">["medium"], string[]> = {
  image: ["1:1", "4:5", "16:9", "9:16"],
  video: ["16:9", "2.39:1", "1:1", "9:16"],
  reel: ["9:16"],
  audio: [],
  voice: [],
};
const RATIO_CLASS: Record<string, string> = {
  "1:1": "aspect-square max-w-md",
  "4:5": "aspect-[4/5] max-w-sm",
  "16:9": "aspect-video",
  "9:16": "aspect-[9/16] max-w-[17rem]",
  "2.39:1": "aspect-[2.39/1]",
};

export function GeneratorView({ section, view }: { section: Section; view: ViewOf<"generator"> }) {
  const ratios = RATIOS[view.medium];
  const [prompt, setPrompt] = useState("");
  const [look, setLook] = useState("");
  const [ratio, setRatio] = useState(ratios[0] ?? "");
  const [seconds, setSeconds] = useState(view.medium === "reel" ? 20 : 8);
  const timed = view.medium !== "image";
  const visual = ratios.length > 0;

  const generate = async () => {
    const result = await services.media.generate({ medium: view.medium, prompt });
    explainUnavailable(result, "Nothing was generated");
  };

  return (
    <>
      <ScreenHeader section={section} />
      <div className="grid gap-4 p-4 sm:p-6 lg:grid-cols-[22rem_minmax(0,1fr)] lg:p-8">
        <Panel title="Direction">
          <form
            className="grid gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              void generate();
            }}
          >
            <div className="grid gap-1.5">
              <label htmlFor="gen-prompt" className="eyebrow">
                {view.medium === "voice" ? "Script" : "What should we see or hear"}
              </label>
              <Textarea
                id="gen-prompt"
                value={prompt}
                onChange={(event) => setPrompt(event.target.value)}
                rows={6}
                placeholder={
                  view.medium === "voice"
                    ? "The line to be spoken"
                    : "Subject, action, setting, light"
                }
              />
            </div>
            <div className="grid gap-1.5">
              <label htmlFor="gen-look" className="eyebrow">
                {visual ? "Look and lens" : "Tone and character"}
              </label>
              <Input
                id="gen-look"
                value={look}
                onChange={(event) => setLook(event.target.value)}
                placeholder={
                  visual ? "Anamorphic, low key, warm practicals" : "Calm, close, confident"
                }
              />
            </div>
            {ratios.length > 1 ? (
              <div className="grid gap-1.5">
                <p className="eyebrow">Frame</p>
                <ToggleGroup
                  type="single"
                  value={ratio}
                  onValueChange={(next) => next && setRatio(next)}
                  className="justify-start"
                  aria-label="Frame ratio"
                >
                  {ratios.map((option) => (
                    <ToggleGroupItem
                      key={option}
                      value={option}
                      className="h-8 border border-line px-3 font-mono text-xs data-[state=on]:border-primary data-[state=on]:bg-transparent data-[state=on]:text-primary"
                    >
                      {option}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
              </div>
            ) : null}
            {timed ? (
              <div className="grid gap-2">
                <p className="eyebrow flex justify-between">
                  <span>Length</span>
                  <span className="font-mono">{seconds}s</span>
                </p>
                <Slider
                  aria-label="Length in seconds"
                  min={2}
                  max={60}
                  step={1}
                  value={[seconds]}
                  onValueChange={(next) => setSeconds(next[0] ?? seconds)}
                />
              </div>
            ) : null}
            <Button type="submit" disabled={!prompt.trim()}>
              Generate
            </Button>
            <p className="text-xs text-muted-foreground">
              No media provider is connected, so generating will explain what is needed instead of
              producing a result.
            </p>
          </form>
        </Panel>
        <div className="grid content-start gap-4">
          <section className="cine-light flex min-h-[26rem] items-center justify-center rounded-md border border-line bg-surface p-6">
            {visual ? (
              <div
                className={cn(
                  "cine-grid relative flex w-full items-center justify-center border border-line-strong bg-background",
                  RATIO_CLASS[ratio],
                )}
              >
                <span className="absolute top-2 left-2 font-mono text-[10px] text-muted-foreground">
                  {ratio}
                </span>
                <span className="absolute top-2 right-2 font-mono text-[10px] text-muted-foreground">
                  {timed ? `${seconds}s` : "still"}
                </span>
                <p className="statement px-6 text-center text-xl text-muted-foreground">
                  {prompt.trim() || "Your frame appears here once a media provider is connected."}
                </p>
              </div>
            ) : (
              <div className="w-full max-w-xl">
                <div className="flex h-24 items-center gap-1" aria-hidden>
                  {Array.from({ length: 64 }, (_, index) => (
                    <span
                      key={index}
                      className="flex-1 rounded-full bg-line-strong"
                      style={{ height: `${18 + ((index * 37) % 60)}%` }}
                    />
                  ))}
                </div>
                <p className="statement mt-5 text-center text-xl text-muted-foreground">
                  {prompt.trim() || "Sound appears here once a media provider is connected."}
                </p>
              </div>
            )}
          </section>
          <Panel title="Needed to go live">
            <RequirementList requires={section.requires} />
          </Panel>
        </div>
      </div>
    </>
  );
}
