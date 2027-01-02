import { ArrowRight, Clapperboard, Film } from "lucide-react";
import { useState } from "react";

import {
  EmptyState,
  Monogram,
  OriginTag,
  Panel,
  RequirementList,
  SessionNote,
} from "@/components/omni/primitives";
import { SectionLink } from "@/components/omni/section-link";
import { Slider } from "@/components/ui/slider";
import { ScreenHeader } from "@/features/generic/screen-header";
import type { Section } from "@/lib/registry/environments";
import { useCollection, useOmniState } from "@/lib/store/omni-store";
import { cn } from "@/lib/utils";

const words = (text: string | undefined): number =>
  text?.trim() ? text.trim().split(/\s+/).length : 0;

/** Studio landing: creative projects and the production pipeline, with real progress. */
export function Studio({ section }: { section: Section }) {
  const { docs, boards } = useOmniState();
  const projects = useCollection("projects").filter((project) => project.kind === "creative");
  const frames = boards["storyboard"] ?? [];
  const shots = boards["shots"] ?? [];
  const first = frames[0];

  const stages = [
    { id: "brief", label: "Brief", state: `${words(docs["studio-brief"])} words` },
    { id: "script", label: "Script", state: `${words(docs["studio-script"])} words` },
    { id: "storyboard", label: "Storyboard", state: `${frames.length} frames` },
    { id: "shots", label: "Shot list", state: `${shots.length} shots` },
    { id: "video", label: "Generate", state: "Needs provider" },
    { id: "timeline", label: "Edit", state: `${frames.length} clips` },
    { id: "review", label: "Review", state: "Needs storage" },
    { id: "export", label: "Export", state: "Needs workers" },
    { id: "calendar", label: "Publish", state: `${(boards["calendar"] ?? []).length} planned` },
  ];

  return (
    <>
      <ScreenHeader section={section} />
      <div className="grid gap-4 p-4 sm:p-6 lg:p-8">
        <section className="cine-light overflow-hidden rounded-md border border-line bg-surface">
          <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
            <p className="eyebrow">Preview monitor</p>
            <p className="font-mono text-xs text-muted-foreground">2.39 : 1</p>
          </div>
          <div className="bg-background px-4 py-6 sm:px-10 sm:py-10">
            <div className="cine-grid relative mx-auto flex aspect-[2.39/1] max-w-5xl items-center justify-center border border-line-strong">
              <span className="absolute top-3 left-3 font-mono text-[10px] text-muted-foreground">
                {first ? "FRAME 01" : "NO SIGNAL"}
              </span>
              <span className="absolute right-3 bottom-3 font-mono text-[10px] text-muted-foreground">
                00:00:00:00
              </span>
              <p className="statement px-6 text-center text-2xl text-muted-foreground sm:text-4xl">
                {first ? first.title : "Every film begins with a brief."}
              </p>
            </div>
          </div>
        </section>

        <Panel
          title="Production stages"
          eyebrow="Progress comes from your own work in this visit"
          bodyClassName="p-0"
        >
          <ol className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-9">
            {stages.map((stage, index) => (
              <li
                key={stage.id}
                className="border-b border-line lg:border-r lg:border-b-0 lg:last:border-r-0"
              >
                <SectionLink
                  env="studio"
                  section={stage.id}
                  className="group flex h-full flex-col gap-2 p-3 transition-colors hover:bg-accent/50"
                >
                  <span className="font-mono text-[10px] text-muted-foreground">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="text-sm font-semibold">{stage.label}</span>
                  <span className="text-xs text-muted-foreground">{stage.state}</span>
                  <ArrowRight
                    className="mt-auto size-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                    aria-hidden
                  />
                </SectionLink>
              </li>
            ))}
          </ol>
        </Panel>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <Panel
            title="Creative projects"
            action={
              <SectionLink
                env="command"
                section="projects"
                className="text-xs text-primary hover:underline"
              >
                New project
              </SectionLink>
            }
            bodyClassName="p-0"
          >
            {projects.length === 0 ? (
              <EmptyState
                icon={Clapperboard}
                title="No creative projects"
                body="Create a project of kind Creative to see it here."
                className="py-8"
              />
            ) : (
              <ul className="divide-y divide-line">
                {projects.map((project) => (
                  <li key={project.id} className="flex items-center gap-3 px-4 py-3">
                    <Monogram name={project.name} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{project.name}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {project.summary}
                      </span>
                    </span>
                    <OriginTag origin={project.origin} />
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          <Panel title="Needed to go live">
            <RequirementList requires={section.requires} />
          </Panel>
        </div>
      </div>
    </>
  );
}

/* ---------- Timeline ---------- */

const CLIP_SECONDS = 3;
const TRACKS = ["Video", "Music", "Voice", "Subtitles"];

export function Timeline({ section }: { section: Section }) {
  const { boards } = useOmniState();
  const frames = boards["storyboard"] ?? [];
  const total = Math.max(frames.length * CLIP_SECONDS, 30);
  const [playhead, setPlayhead] = useState(0);
  const [zoom, setZoom] = useState(28);
  const width = total * zoom;
  const current = frames[Math.min(Math.floor(playhead / CLIP_SECONDS), frames.length - 1)];
  const stamp = `00:00:${String(Math.floor(playhead)).padStart(2, "0")}:00`;

  return (
    <>
      <ScreenHeader section={section} />
      <div className="grid gap-4 p-4 sm:p-6 lg:p-8">
        <section className="rounded-md border border-line bg-background p-4 sm:p-6">
          <div className="cine-grid relative mx-auto flex aspect-video max-w-3xl items-center justify-center border border-line-strong">
            <span className="absolute top-3 left-3 font-mono text-[10px] text-muted-foreground">
              PROGRAM
            </span>
            <span className="absolute right-3 bottom-3 font-mono text-xs text-primary">
              {stamp}
            </span>
            <p className="statement px-6 text-center text-xl text-muted-foreground sm:text-2xl">
              {current && playhead < frames.length * CLIP_SECONDS
                ? current.title
                : "No clip under the playhead."}
            </p>
          </div>
        </section>

        <section className="overflow-hidden rounded-md border border-line bg-surface">
          <div className="flex flex-wrap items-center gap-4 border-b border-line px-4 py-2.5">
            <p className="eyebrow">Timeline</p>
            <div className="flex min-w-40 flex-1 items-center gap-3">
              <span className="font-mono text-xs text-muted-foreground">Playhead</span>
              <Slider
                aria-label="Playhead position in seconds"
                min={0}
                max={total}
                step={0.5}
                value={[playhead]}
                onValueChange={(value) => setPlayhead(value[0] ?? 0)}
              />
            </div>
            <div className="flex w-40 items-center gap-3">
              <span className="font-mono text-xs text-muted-foreground">Zoom</span>
              <Slider
                aria-label="Zoom"
                min={12}
                max={60}
                step={1}
                value={[zoom]}
                onValueChange={(value) => setZoom(value[0] ?? 28)}
              />
            </div>
          </div>
          <div className="grid grid-cols-[5.5rem_minmax(0,1fr)]">
            <div className="border-r border-line">
              <div className="h-7 border-b border-line" />
              {TRACKS.map((track) => (
                <div
                  key={track}
                  className="flex h-14 items-center border-b border-line px-3 text-xs text-muted-foreground last:border-b-0"
                >
                  {track}
                </div>
              ))}
            </div>
            <div
              className="overflow-x-auto focus-visible:outline focus-visible:outline-ring"
              tabIndex={0}
              role="region"
              aria-label="Timeline tracks"
            >
              <div className="relative" style={{ width }}>
                <div className="flex h-7 border-b border-line">
                  {Array.from({ length: Math.ceil(total / 5) }, (_, index) => (
                    <span
                      key={index}
                      className="shrink-0 border-l border-line pl-1 font-mono text-[10px] leading-7 text-muted-foreground"
                      style={{ width: zoom * 5 }}
                    >
                      {index * 5}s
                    </span>
                  ))}
                </div>
                {TRACKS.map((track, trackIndex) => (
                  <div key={track} className="relative h-14 border-b border-line last:border-b-0">
                    {trackIndex === 0
                      ? frames.map((frame, index) => (
                          <div
                            key={frame.id}
                            className={cn(
                              "absolute inset-y-1.5 flex items-center overflow-hidden rounded-sm border px-2 text-xs",
                              current?.id === frame.id
                                ? "border-primary bg-primary/15"
                                : "border-line-strong bg-background",
                            )}
                            style={{
                              left: index * CLIP_SECONDS * zoom,
                              width: CLIP_SECONDS * zoom - 2,
                            }}
                          >
                            <span className="truncate">{frame.title}</span>
                          </div>
                        ))
                      : null}
                  </div>
                ))}
                <div
                  className="pointer-events-none absolute inset-y-0 w-px bg-primary"
                  style={{ left: playhead * zoom }}
                  aria-hidden
                >
                  <span className="absolute -top-0 -left-1 size-2 rotate-45 bg-primary" />
                </div>
              </div>
            </div>
          </div>
          {frames.length === 0 ? (
            <EmptyState
              icon={Film}
              title="The timeline is empty"
              body="Clips come from your storyboard frames. Add frames and they appear here in order."
              action={
                <SectionLink
                  env="studio"
                  section="storyboard"
                  className="inline-flex h-9 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground"
                >
                  Open storyboard
                </SectionLink>
              }
              className="border-t border-line py-8"
            />
          ) : (
            <div className="border-t border-line px-4 py-2.5">
              <SessionNote>
                Each storyboard frame is placed as a {CLIP_SECONDS} second clip. Real media, audio
                tracks and rendering need a media provider.
              </SessionNote>
            </div>
          )}
        </section>
        <Panel title="Needed to go live">
          <RequirementList requires={section.requires} />
        </Panel>
      </div>
    </>
  );
}
