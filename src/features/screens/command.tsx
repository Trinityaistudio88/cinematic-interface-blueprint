import { useOwnerSession } from "@/hooks/use-foundation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import {
  Pencil,
  Activity as ActivityIcon,
  ArrowRight,
  ArrowUp,
  Check,
  FolderKanban,
  Lock,
  Mic,
  Plus,
  Radar,
  ShieldCheck,
  Square,
  Target,
  Trash2,
  X,
} from "lucide-react";
import { type FormEvent, useEffect, useState } from "react";
import { toast } from "sonner";

import {
  EmptyState,
  explainUnavailable,
  Field,
  formatWhen,
  Monogram,
  OriginTag,
  Panel,
  RequirementList,
  SessionNote,
  StatusBadge,
  Tag,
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
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { ScreenHeader } from "@/features/generic/screen-header";
import { useDictation } from "@/hooks/use-dictation";
import { services } from "@/lib/api/client";
import { connectionStatus, type Project } from "@/lib/contracts";
import type { Section } from "@/lib/registry/environments";
import {
  newId,
  omni,
  type PolicyChoice,
  useCollection,
  useOmniState,
} from "@/lib/store/omni-store";
import { cn } from "@/lib/utils";

type Props = { section: Section };

const linkButton =
  "inline-flex h-9 items-center gap-2 rounded-md border border-line px-3 text-sm text-muted-foreground transition-colors hover:border-line-strong hover:text-foreground";

/* ================= Command center ================= */

function useGreeting(): { greeting: string; date: string } {
  const [value, setValue] = useState({ greeting: "Welcome", date: "" });
  useEffect(() => {
    const now = new Date();
    const hour = now.getHours();
    setValue({
      greeting:
        hour < 5
          ? "Good night"
          : hour < 12
            ? "Good morning"
            : hour < 18
              ? "Good afternoon"
              : "Good evening",
      date: now.toLocaleDateString("en-US", { weekday: "long", day: "numeric", month: "long" }),
    });
  }, []);
  return value;
}

export function CommandHome(_: Props) {
  const navigate = useNavigate();
  const { prefs } = useOmniState();
  const { greeting, date } = useGreeting();
  const [text, setText] = useState("");
  const missions = useCollection("missions");
  const approvals = useCollection("approvals");
  const projects = useCollection("projects");
  const agents = useCollection("agents");
  const connections = useCollection("connections");
  const activity = useCollection("activity");
  const conversations = useCollection("conversations");

  const pending = approvals.filter((approval) => approval.status === "pending");
  const active = missions.filter(
    (mission) => mission.status === "running" || mission.status === "waiting-approval",
  );
  const failed = missions.filter((mission) => mission.status === "failed");
  const live = connections.filter(
    (connection) => connectionStatus(connection) === "verified-live",
  ).length;
  const lastConversation = conversations.at(-1);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!text.trim()) return;
    omni.setDraft(text.trim());
    void navigate({ to: "/$env", params: { env: "intelligence" } });
  };

  const setup = [
    ...(connections.length === 0
      ? [
          {
            label: "Connect an AI provider",
            detail: "RelayModels is ready as a template.",
            env: "control",
            section: "connections",
          },
        ]
      : []),
    {
      label: "Add your first skill",
      detail: "Paste or upload a SKILL.md file.",
      env: "control",
      section: "skills",
    },
    {
      label: "Review the security posture",
      detail: "See which protections exist today.",
      env: "control",
      section: "security",
    },
  ];

  return (
    <div>
      <section className="cine-light border-b border-line px-4 pt-10 pb-10 sm:px-6 lg:px-8 lg:pt-16 lg:pb-14">
        <div className="mx-auto max-w-4xl">
          <p className="eyebrow rise-in">{date || "Omni Command"}</p>
          <h1 className="headline rise-in mt-4 text-[2.6rem] sm:text-6xl lg:text-7xl">
            {greeting}
            {prefs.ownerName ? (
              <>
                ,<br />
                <span className="text-primary">{prefs.ownerName}</span>
              </>
            ) : null}
            .
          </h1>
          <p className="statement rise-in mt-4 text-2xl text-muted-foreground sm:text-3xl">
            What would you like to move forward?
          </p>

          <form
            onSubmit={submit}
            className="rise-in mt-8 rounded-md border border-line-strong bg-surface transition-colors focus-within:border-primary"
          >
            <label htmlFor="command-input" className="sr-only">
              Tell Trinity Omni what you want
            </label>
            <textarea
              id="command-input"
              value={text}
              onChange={(event) => setText(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) submit(event);
              }}
              rows={2}
              placeholder="Describe an objective, ask a question, or type / for commands"
              className="block w-full resize-none bg-transparent px-4 pt-4 text-base outline-hidden placeholder:text-muted-foreground sm:text-lg"
            />
            <div className="flex items-center justify-between gap-2 px-3 pb-3">
              <p className="truncate text-xs text-muted-foreground">
                Opens in Intelligence, where you choose mode, model, skills and tools.
              </p>
              <Button
                type="submit"
                size="icon"
                disabled={!text.trim()}
                aria-label="Continue in Intelligence"
              >
                <ArrowUp />
              </Button>
            </div>
          </form>

          <div className="rise-in mt-4 flex flex-wrap gap-2">
            <SectionLink env="intelligence" className={linkButton}>
              New conversation
            </SectionLink>
            <SectionLink env="automation" section="missions" className={linkButton}>
              New mission
            </SectionLink>
            <SectionLink env="command" section="jarvis" className={linkButton}>
              JARVIS
            </SectionLink>
            <SectionLink env="control" section="skills" className={linkButton}>
              Add a skill
            </SectionLink>
            <SectionLink env="control" section="connections" className={linkButton}>
              Connect a service
            </SectionLink>
            <SectionLink env="studio" className={linkButton}>
              Open Studio
            </SectionLink>
          </div>
        </div>
      </section>

      <div className="grid gap-4 p-4 sm:p-6 lg:grid-cols-3 lg:p-8">
        <Panel
          title="Needs your attention"
          className="lg:col-span-2"
          action={
            <SectionLink
              env="command"
              section="approvals"
              className="text-xs text-primary hover:underline"
            >
              All approvals
            </SectionLink>
          }
          bodyClassName="p-0"
        >
          {pending.length + failed.length > 0 ? (
            <ul className="divide-y divide-line">
              {pending.map((approval) => (
                <li
                  key={approval.id}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 text-sm font-medium">
                      <span className="truncate">{approval.title}</span>
                      <OriginTag origin={approval.origin} />
                    </p>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      {approval.requestedBy} · {approval.action} · {approval.risk} risk
                    </p>
                  </div>
                  <SectionLink
                    env="command"
                    section="approvals"
                    className="shrink-0 text-xs font-medium text-primary hover:underline"
                  >
                    Review
                  </SectionLink>
                </li>
              ))}
              {failed.map((mission) => (
                <li
                  key={mission.id}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 text-sm font-medium">
                      <span className="truncate">{mission.title} failed</span>
                      <OriginTag origin={mission.origin} />
                    </p>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      {mission.objective}
                    </p>
                  </div>
                  <SectionLink
                    env="automation"
                    section="recovery"
                    className="shrink-0 text-xs font-medium text-primary hover:underline"
                  >
                    Recover
                  </SectionLink>
                </li>
              ))}
            </ul>
          ) : (
            <div className="p-4">
              <p className="text-sm text-muted-foreground">
                No approvals are waiting and nothing has failed. To get the system ready:
              </p>
              <ul className="mt-3 divide-y divide-line">
                {setup.map((item) => (
                  <li key={item.label}>
                    <SectionLink
                      env={item.env}
                      section={item.section}
                      className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3"
                    >
                      <span className="min-w-0">
                        <span className="block text-sm font-medium">{item.label}</span>
                        <span className="block text-xs text-muted-foreground">{item.detail}</span>
                      </span>
                      <ArrowRight
                        className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                        aria-hidden
                      />
                    </SectionLink>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Panel>

        <Panel title="Briefing" eyebrow="From what the system knows">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-5">
            {[
              ["Missions in motion", active.length],
              ["Approvals waiting", pending.length],
              ["Connections verified", live],
              ["AI employees", agents.length],
            ].map(([label, value]) => (
              <div key={label}>
                <dd className="font-display text-4xl leading-none font-extrabold">{value}</dd>
                <dt className="mt-1.5 text-xs text-muted-foreground">{label}</dt>
              </div>
            ))}
          </dl>
          <p className="mt-5 border-t border-line pt-3 text-xs text-muted-foreground">
            {prefs.demo ? "Counts include demo records." : "Counts are real."} A written morning
            briefing needs a connected AI provider.
          </p>
        </Panel>

        <Panel
          title="In motion"
          className="lg:col-span-2"
          action={
            <SectionLink
              env="automation"
              section="missions"
              className="text-xs text-primary hover:underline"
            >
              Mission control
            </SectionLink>
          }
          bodyClassName="p-0"
        >
          {active.length === 0 ? (
            <EmptyState
              icon={Target}
              title="Nothing is running"
              body="Missions appear here while they execute. Running them needs execution workers."
              className="py-8"
            />
          ) : (
            <ul className="divide-y divide-line">
              {active.map((mission) => {
                const done = mission.steps.filter((step) => step.status === "done").length;
                return (
                  <li key={mission.id} className="px-4 py-3.5">
                    <div className="flex items-center justify-between gap-3">
                      <p className="flex min-w-0 items-center gap-2 text-sm font-medium">
                        <span
                          className={cn(
                            "size-1.5 shrink-0 rounded-full",
                            mission.status === "running" ? "pulse-dot bg-primary" : "bg-warning",
                          )}
                          aria-hidden
                        />
                        <span className="truncate">{mission.title}</span>
                        <OriginTag origin={mission.origin} />
                      </p>
                      <span className="shrink-0 font-mono text-xs text-muted-foreground">
                        {done}/{mission.steps.length}
                      </span>
                    </div>
                    <div className="mt-2.5 flex gap-1" aria-hidden>
                      {mission.steps.map((step, index) => (
                        <span
                          key={index}
                          className={cn(
                            "h-1 flex-1",
                            step.status === "done"
                              ? "bg-foreground"
                              : step.status === "running"
                                ? "bg-primary"
                                : step.status === "waiting-approval"
                                  ? "bg-warning"
                                  : "bg-line-strong",
                          )}
                        />
                      ))}
                    </div>
                    <p className="mt-2 text-xs text-muted-foreground">
                      {mission.status === "waiting-approval"
                        ? "Waiting for your approval"
                        : (mission.steps.find((step) => step.status === "running")?.title ??
                          "Working")}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>

        <Panel title="Resume">
          {lastConversation ? (
            <SectionLink env="intelligence" className="group block">
              <p className="flex items-center gap-2 text-sm font-medium">
                <span className="truncate">{lastConversation.title}</span>
                <OriginTag origin={lastConversation.origin} />
              </p>
              <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                {lastConversation.messages.at(-1)?.content.slice(0, 140)}
              </p>
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-primary">
                Continue <ArrowRight className="size-3" aria-hidden />
              </span>
            </SectionLink>
          ) : (
            <p className="text-sm text-muted-foreground">
              Your most recent conversation appears here so you can pick up where you left off.
            </p>
          )}
        </Panel>

        <Panel
          title="Projects"
          action={
            <SectionLink
              env="command"
              section="projects"
              className="text-xs text-primary hover:underline"
            >
              All projects
            </SectionLink>
          }
          bodyClassName="p-0"
        >
          <ul className="divide-y divide-line">
            {projects.slice(0, 4).map((project) => (
              <li key={project.id} className="flex items-center gap-3 px-4 py-2.5">
                <Monogram name={project.name} />
                <span className="min-w-0 flex-1 truncate text-sm font-medium">{project.name}</span>
                <OriginTag origin={project.origin} />
              </li>
            ))}
          </ul>
        </Panel>

        <Panel
          title="AI employees"
          action={
            <SectionLink env="automation" className="text-xs text-primary hover:underline">
              Directory
            </SectionLink>
          }
          bodyClassName="p-0"
        >
          {agents.length === 0 ? (
            <p className="p-4 text-sm text-muted-foreground">
              No AI employees yet. Create one in Automation.
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {agents.map((agent) => (
                <li key={agent.id} className="flex items-center gap-3 px-4 py-2.5">
                  <Monogram name={agent.name} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{agent.name}</span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {agent.kind === "external"
                        ? "External · not connected"
                        : "Draft · not running"}
                    </span>
                  </span>
                  <OriginTag origin={agent.origin} />
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel
          title="Recent activity"
          action={
            <SectionLink
              env="command"
              section="activity"
              className="text-xs text-primary hover:underline"
            >
              Full record
            </SectionLink>
          }
          bodyClassName="p-0"
        >
          {activity.length === 0 ? (
            <p className="p-4 text-sm text-muted-foreground">
              Nothing has executed yet. Real actions are recorded here as they happen.
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {activity.slice(0, 4).map((event) => (
                <li key={event.id} className="px-4 py-2.5">
                  <p className="truncate text-sm">{event.title}</p>
                  <p className="truncate text-xs text-muted-foreground">{event.detail}</p>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}

/* ================= JARVIS ================= */

const BRIEFING_ITEMS = [
  "Missions and approvals",
  "Calendar and reminders",
  "Project changes",
  "Usage and budget",
  "Suggested next actions",
];

export function Jarvis({ section }: Props) {
  const navigate = useNavigate();
  const [text, setText] = useState("");
  const [briefing, setBriefing] = useState<Record<string, boolean>>({});
  const dictation = useDictation((phrase) =>
    setText((current) => (current ? `${current} ${phrase}` : phrase)),
  );

  const handOff = () => {
    dictation.stop();
    omni.setDraft(text);
    void navigate({ to: "/$env", params: { env: "intelligence" } });
  };

  return (
    <>
      <ScreenHeader section={section} />
      <div className="grid gap-4 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:p-8">
        <section className="cine-light flex min-h-[26rem] flex-col items-center justify-center rounded-md border border-line bg-surface px-6 py-10 text-center">
          <button
            type="button"
            onClick={dictation.listening ? dictation.stop : dictation.start}
            disabled={!dictation.supported}
            aria-label={dictation.listening ? "Stop dictation" : "Start dictation"}
            className={cn(
              "flex size-28 items-center justify-center rounded-full border transition-colors disabled:opacity-40",
              dictation.listening
                ? "border-primary bg-primary text-primary-foreground shadow-[0_0_64px_var(--glow)]"
                : "border-line-strong hover:border-primary hover:text-primary",
            )}
          >
            {dictation.listening ? (
              <Square className="size-8" aria-hidden />
            ) : (
              <Mic className="size-9" aria-hidden />
            )}
          </button>
          <p className="statement mt-6 max-w-xl text-2xl sm:text-3xl">
            {text || (dictation.listening ? "Listening…" : "At your service.")}
          </p>
          <p className="mt-3 max-w-md text-sm text-muted-foreground">
            {dictation.supported
              ? "Dictation uses this browser's own speech recognition. Spoken replies and live conversation need a speech-capable provider."
              : "This browser has no built-in dictation. Type below instead."}
          </p>
          {dictation.error ? (
            <p className="mt-2 text-sm text-destructive">{dictation.error}</p>
          ) : null}
          <div className="mt-6 flex w-full max-w-xl flex-col gap-2 sm:flex-row">
            <Input
              aria-label="Message for JARVIS"
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder="Or type what you need"
            />
            <Button disabled={!text.trim()} onClick={handOff}>
              Continue in Intelligence <ArrowRight />
            </Button>
          </div>
          <Button
            variant="link"
            className="mt-3 text-muted-foreground"
            onClick={async () =>
              explainUnavailable(
                await services.voice.startConversation(),
                "Live voice is not available yet",
              )
            }
          >
            Start a live voice conversation
          </Button>
        </section>

        <div className="grid content-start gap-4">
          <Panel title="Daily briefing">
            <ul className="grid gap-3">
              {BRIEFING_ITEMS.map((item) => (
                <li key={item} className="flex items-center justify-between gap-3 text-sm">
                  <label htmlFor={`brief-${item}`}>{item}</label>
                  <Switch
                    id={`brief-${item}`}
                    checked={briefing[item] ?? true}
                    onCheckedChange={(checked) =>
                      setBriefing((current) => ({ ...current, [item]: checked }))
                    }
                  />
                </li>
              ))}
            </ul>
            <div className="mt-4 border-t border-line pt-3">
              <SessionNote>Preferences apply once briefings can be generated.</SessionNote>
            </div>
          </Panel>
          <Panel title="Needed to go live">
            <RequirementList requires={section.requires} />
          </Panel>
        </div>
      </div>
    </>
  );
}

/* ================= Proactive intelligence ================= */

const LEVELS = ["Suggest only", "Start with approval", "Start automatically"];
const DEMO_SUGGESTIONS = [
  {
    title: "Two pull requests have waited over a day",
    detail: "Ask Builder to summarize them for a quick review?",
  },
  {
    title: "The autumn reel is approved but not scheduled",
    detail: "Add it to the publishing calendar for Thursday?",
  },
];

export function Proactive({ section }: Props) {
  const { boards, prefs } = useOmniState();
  const rules = boards["proactive-rules"] ?? [];
  const [watch, setWatch] = useState("");
  const [level, setLevel] = useState(LEVELS[0] ?? "");

  const add = (event: FormEvent) => {
    event.preventDefault();
    if (!watch.trim()) return;
    omni.addCard("proactive-rules", {
      id: newId("rule"),
      column: level,
      title: watch.trim(),
      note: "",
    });
    setWatch("");
  };

  return (
    <>
      <ScreenHeader section={section} />
      <div className="grid gap-4 p-4 sm:p-6 lg:grid-cols-2 lg:p-8">
        <Panel title="Watch rules" eyebrow="What the system may keep an eye on" bodyClassName="p-0">
          <form onSubmit={add} className="grid gap-3 border-b border-line p-4">
            <Field label="Watch for" htmlFor="rule-watch">
              <Input
                id="rule-watch"
                value={watch}
                onChange={(event) => setWatch(event.target.value)}
                placeholder="A pull request waits more than a day"
              />
            </Field>
            <Field
              label="When it happens"
              hint="Automatic starts still obey your approval policies."
            >
              <Select value={level} onValueChange={setLevel}>
                <SelectTrigger aria-label="Permission level">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {LEVELS.map((option) => (
                    <SelectItem key={option} value={option}>
                      {option}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Button type="submit" disabled={!watch.trim()} className="justify-self-start">
              <Plus /> Add rule
            </Button>
          </form>
          {rules.length === 0 ? (
            <EmptyState
              icon={Radar}
              title="No watch rules"
              body="Rules you add are saved as drafts. They start watching once execution workers exist."
              className="py-8"
            />
          ) : (
            <ul className="divide-y divide-line">
              {rules.map((rule) => (
                <li
                  key={rule.id}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{rule.title}</p>
                    <p className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
                      {rule.column} <Tag>Draft · not watching</Tag>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => omni.removeCard("proactive-rules", rule.id)}
                    aria-label={`Remove rule ${rule.title}`}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <div className="grid content-start gap-4">
          <Panel title="Suggestions" eyebrow="Opportunities the system noticed" bodyClassName="p-0">
            {prefs.demo ? (
              <ul className="divide-y divide-line">
                {DEMO_SUGGESTIONS.map((suggestion) => (
                  <li key={suggestion.title} className="px-4 py-3">
                    <p className="flex items-center gap-2 text-sm font-medium">
                      <span className="min-w-0 truncate">{suggestion.title}</span>
                      <OriginTag origin="demo" />
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">{suggestion.detail}</p>
                    <div className="mt-2.5 flex gap-2">
                      <Button
                        size="xs"
                        variant="secondary"
                        onClick={() =>
                          toast("Demo suggestion", {
                            description: "In demo mode nothing is started.",
                          })
                        }
                      >
                        Do it
                      </Button>
                      <Button
                        size="xs"
                        variant="ghost"
                        onClick={() => toast("Demo suggestion dismissed")}
                      >
                        Dismiss
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                icon={Radar}
                title="No suggestions"
                body="Suggestions appear when a watch rule notices something. Nothing is invented while the system is not watching."
                className="py-8"
              />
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

/* ================= Projects ================= */

const KINDS: Array<{ value: Project["kind"]; label: string }> = [
  { value: "general", label: "General" },
  { value: "software", label: "Software" },
  { value: "creative", label: "Creative" },
  { value: "commerce", label: "Commerce" },
  { value: "assistant", label: "Assistant" },
];

export function Projects({ section }: Props) {
  const session = useOwnerSession();
  const owner = session.data?.ok === true && session.data.data.mode === "owner";
  const remote = useQuery({
    queryKey: ["foundation", "projects"],
    queryFn: services.foundation.listProjects,
    enabled: owner,
    retry: false,
  });
  const queryClient = useQueryClient();
  const [saving, setSaving] = useState(false);
  const preview = session.data?.ok === true && session.data.data.mode === "preview";
  const projects = useCollection("projects");
  const conversations = useCollection("conversations");
  const missions = useCollection("missions");
  const artifacts = useCollection("artifacts");
  const skills = useCollection("skills");
  const { activeProjectId } = useOmniState();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [summary, setSummary] = useState("");
  const [kind, setKind] = useState<Project["kind"]>("general");
  const selected =
    projects.find((project) => project.id === (selectedId ?? activeProjectId)) ?? projects[0];

  // One form serves both creating and editing, so the rules live in one place.
  const [editing, setEditing] = useState<Project | null>(null);
  const clearForm = () => {
    setEditing(null);
    setName("");
    setSummary("");
    setKind("general");
  };
  const startEdit = (project: Project) => {
    setEditing(project);
    setName(project.name);
    setSummary(project.summary);
    setKind(project.kind);
    document.getElementById("project-name")?.focus();
  };
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["foundation", "projects"] });

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim() || saving || (!owner && !preview)) return;
    const data = { name: name.trim(), summary: summary.trim(), kind };
    if (editing ? editing.origin === "persisted" : owner) {
      setSaving(true);
      try {
        const result = editing
          ? await services.foundation.updateProject({
              id: editing.id,
              expected: { name: editing.name, summary: editing.summary, kind: editing.kind },
              data,
            })
          : await services.foundation.createProject(data);
        if (!result.ok) {
          toast.error(result.message);
          await refresh();
          return;
        }
        await refresh();
        setSelectedId(result.data.id);
        clearForm();
        toast.success("Project saved to your workspace");
      } finally {
        setSaving(false);
      }
      return;
    }
    const id = editing?.id ?? newId("project");
    if (editing) omni.patch("projects", id, data);
    else
      omni.add("projects", { ...data, id, origin: "session", createdAt: new Date().toISOString() });
    setSelectedId(id);
    clearForm();
    toast.success(editing ? "Project updated" : "Project created for this visit");
  };

  const remove = async (project: Project) => {
    if (project.origin === "persisted") {
      if (!window.confirm(`Permanently delete "${project.name}"?`)) return;
      const result = await services.foundation.deleteProject(project.id);
      if (!result.ok) {
        toast.error("Not deleted. A project that holds memory or conversations is kept.");
        return;
      }
      await refresh();
    }
    omni.remove("projects", project.id);
    if (editing?.id === project.id) clearForm();
    setSelectedId(null);
  };

  const contents = selected
    ? [
        ["Conversations", conversations.filter((item) => item.projectId === selected.id).length],
        ["Missions", missions.filter((item) => item.projectId === selected.id).length],
        ["Artifacts", artifacts.filter((item) => item.projectId === selected.id).length],
        ["Skills", skills.filter((item) => item.assignedProjects.includes(selected.id)).length],
        ["Repositories", 0],
        ["Deployments", 0],
      ]
    : [];

  return (
    <>
      <ScreenHeader section={section} />
      <div className="grid gap-4 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:p-8">
        <div className="grid content-start gap-4">
          <ul className="grid gap-3 sm:grid-cols-2">
            {projects.map((project) => (
              <li key={project.id}>
                <button
                  type="button"
                  onClick={() => setSelectedId(project.id)}
                  aria-pressed={selected?.id === project.id}
                  className={cn(
                    "flex h-full w-full flex-col rounded-md border bg-surface p-4 text-left transition-colors hover:border-line-strong",
                    selected?.id === project.id ? "border-primary" : "border-line",
                  )}
                >
                  <span className="flex w-full items-start justify-between gap-3">
                    <Monogram name={project.name} active={activeProjectId === project.id} />
                    <OriginTag origin={project.origin} />
                  </span>
                  <span className="mt-4 font-display text-lg leading-tight font-extrabold uppercase">
                    {project.name}
                  </span>
                  <span className="mt-1.5 text-sm text-muted-foreground">
                    {project.summary || "No description."}
                  </span>
                </button>
              </li>
            ))}
          </ul>

          <Panel title={editing ? "Edit project" : "New project"}>
            <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
              <Field label="Name" htmlFor="project-name">
                <Input
                  id="project-name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Project name"
                />
              </Field>
              <Field label="Kind">
                <Select value={kind} onValueChange={(value) => setKind(value as Project["kind"])}>
                  <SelectTrigger aria-label="Project kind">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {KINDS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <div className="sm:col-span-2">
                <Field label="What it is for" htmlFor="project-summary">
                  <Textarea
                    id="project-summary"
                    value={summary}
                    onChange={(event) => setSummary(event.target.value)}
                    rows={2}
                  />
                </Field>
              </div>
              <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
                <Button type="submit" disabled={!name.trim() || saving || (!preview && !owner)}>
                  <Plus /> {saving ? "Saving…" : editing ? "Save changes" : "Create project"}
                </Button>
                {editing ? (
                  <Button type="button" variant="ghost" onClick={clearForm}>
                    Cancel
                  </Button>
                ) : null}
                {preview ? (
                  <SessionNote />
                ) : owner ? (
                  <span className="text-xs text-muted-foreground">
                    {remote.data?.ok === false ? remote.data.message : "Private workspace storage"}
                  </span>
                ) : (
                  <span className="text-xs text-muted-foreground">Owner session required</span>
                )}
              </div>
            </form>
          </Panel>
        </div>

        {selected ? (
          <Panel
            title={selected.name}
            eyebrow="Project detail"
            action={<OriginTag origin={selected.origin} />}
          >
            <p className="text-sm text-muted-foreground">{selected.summary || "No description."}</p>
            {selected.origin === "example" ? (
              <p className="mt-3 border-l-2 border-primary pl-3 text-xs text-muted-foreground">
                This is an example template. It is not connected to real data.
              </p>
            ) : null}
            <dl className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-sm border border-line bg-line">
              {contents.map(([label, value]) => (
                <div key={label} className="bg-surface p-3">
                  <dd className="font-display text-2xl leading-none font-extrabold">{value}</dd>
                  <dt className="mt-1 text-xs text-muted-foreground">{label}</dt>
                </div>
              ))}
            </dl>
            <div className="mt-5 flex flex-wrap gap-2">
              <Button
                size="sm"
                variant={activeProjectId === selected.id ? "secondary" : "default"}
                onClick={() =>
                  omni.setActiveProject(activeProjectId === selected.id ? null : selected.id)
                }
              >
                <FolderKanban />{" "}
                {activeProjectId === selected.id ? "Active project" : "Make active"}
              </Button>
              {selected.origin === "session" || selected.origin === "persisted" ? (
                <>
                  <Button size="sm" variant="outline" onClick={() => startEdit(selected)}>
                    <Pencil /> Edit
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => void remove(selected)}>
                    <Trash2 /> Delete
                  </Button>
                </>
              ) : null}
            </div>
          </Panel>
        ) : null}
      </div>
    </>
  );
}

/* ================= Approvals and policies ================= */

const RISK_TONE = {
  low: "text-muted-foreground",
  medium: "text-warning",
  high: "text-destructive",
} as const;

const POLICY_ACTIONS = [
  { key: "read-files", label: "Read files and documents", fallback: "allow" },
  { key: "write-repo", label: "Write to a repository", fallback: "ask" },
  { key: "run-commands", label: "Run commands", fallback: "ask" },
  { key: "change-database", label: "Change a database", fallback: "ask" },
  { key: "send-messages", label: "Send messages or email", fallback: "ask" },
  { key: "publish", label: "Publish content", fallback: "ask" },
  { key: "spend", label: "Spend money", fallback: "ask" },
  { key: "browser", label: "Operate a browser", fallback: "ask" },
  { key: "computer", label: "Operate a computer", fallback: "ask" },
  { key: "install", label: "Install skills or plugins", fallback: "ask" },
] as const;

function PolicyTable() {
  const { policies } = useOmniState();
  return (
    <div>
      <ul className="divide-y divide-line">
        {POLICY_ACTIONS.map((action) => (
          <li
            key={action.key}
            className="grid grid-cols-1 items-center gap-2 px-4 py-3 sm:grid-cols-[minmax(0,1fr)_auto]"
          >
            <p className="text-sm">{action.label}</p>
            <ToggleGroup
              type="single"
              value={policies[action.key] ?? action.fallback}
              onValueChange={(value) => value && omni.setPolicy(action.key, value as PolicyChoice)}
              aria-label={`Policy for: ${action.label}`}
              className="justify-start"
            >
              {(["ask", "allow", "block"] as const).map((choice) => (
                <ToggleGroupItem
                  key={choice}
                  value={choice}
                  className="h-8 border border-line px-3 text-xs capitalize data-[state=on]:border-primary data-[state=on]:bg-transparent data-[state=on]:text-primary"
                >
                  {choice === "ask" ? "Always ask" : choice}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </li>
        ))}
        <li className="grid grid-cols-1 items-center gap-2 px-4 py-3 sm:grid-cols-[minmax(0,1fr)_auto]">
          <p className="text-sm">Run scripts from imported skills or plugins automatically</p>
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Lock className="size-3.5" aria-hidden /> Never — cannot be changed
          </p>
        </li>
      </ul>
      <div className="border-t border-line px-4 py-3">
        <SessionNote>
          Choices are kept for this visit. They are enforced once the agent runtime exists.
        </SessionNote>
      </div>
    </div>
  );
}

export function Policies({ section }: Props) {
  return (
    <>
      <ScreenHeader section={section} />
      <div className="grid gap-4 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:p-8">
        <Panel title="What agents may do" bodyClassName="p-0">
          <PolicyTable />
        </Panel>
        <Panel title="Needed to go live">
          <RequirementList requires={section.requires} />
        </Panel>
      </div>
    </>
  );
}

export function Approvals({ section }: Props) {
  const approvals = useCollection("approvals");
  const pending = approvals.filter((approval) => approval.status === "pending");
  const decided = approvals.filter((approval) => approval.status !== "pending");

  const decide = (id: string, status: "approved" | "rejected") => {
    omni.patch("approvals", id, { status });
    toast(status === "approved" ? "Approved in demo" : "Rejected in demo", {
      description: "This is a demo record. No real action was taken.",
    });
  };

  return (
    <>
      <ScreenHeader section={section} />
      <div className="p-4 sm:p-6 lg:p-8">
        <Tabs defaultValue="pending">
          <TabsList>
            <TabsTrigger value="pending">Pending ({pending.length})</TabsTrigger>
            <TabsTrigger value="history">History ({decided.length})</TabsTrigger>
            <TabsTrigger value="policies">Policies</TabsTrigger>
          </TabsList>
          <TabsContent value="pending" className="mt-4">
            {pending.length === 0 ? (
              <Panel>
                <EmptyState
                  icon={ShieldCheck}
                  title="Nothing is waiting for you"
                  body="When an agent wants to do something sensitive, it stops and asks here first. Requests appear once agents can run."
                />
              </Panel>
            ) : (
              <ul className="grid gap-3">
                {pending.map((approval) => (
                  <li key={approval.id} className="rounded-md border border-line bg-surface p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-display text-base font-extrabold">{approval.title}</p>
                      <OriginTag origin={approval.origin} />
                      <span
                        className={cn(
                          "ml-auto text-xs font-medium uppercase",
                          RISK_TONE[approval.risk],
                        )}
                      >
                        {approval.risk} risk
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-muted-foreground">{approval.detail}</p>
                    <p className="mt-2 text-xs text-muted-foreground">
                      Requested by {approval.requestedBy} · {approval.action} ·{" "}
                      {formatWhen(approval.createdAt)}
                    </p>
                    <div className="mt-4 flex gap-2">
                      <Button size="sm" onClick={() => decide(approval.id, "approved")}>
                        <Check /> Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => decide(approval.id, "rejected")}
                      >
                        <X /> Reject
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </TabsContent>
          <TabsContent value="history" className="mt-4">
            <Panel bodyClassName="p-0">
              {decided.length === 0 ? (
                <EmptyState
                  icon={ShieldCheck}
                  title="No decisions yet"
                  body="Every approval and rejection is kept here as a record."
                />
              ) : (
                <ul className="divide-y divide-line">
                  {decided.map((approval) => (
                    <li
                      key={approval.id}
                      className="flex items-center justify-between gap-3 px-4 py-3"
                    >
                      <span className="flex min-w-0 items-center gap-2 text-sm">
                        <span className="truncate">{approval.title}</span>
                        <OriginTag origin={approval.origin} />
                      </span>
                      <span
                        className={cn(
                          "shrink-0 text-xs font-medium uppercase",
                          approval.status === "approved" ? "text-success" : "text-destructive",
                        )}
                      >
                        {approval.status}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </TabsContent>
          <TabsContent value="policies" className="mt-4">
            <Panel title="What agents may do" bodyClassName="p-0">
              <PolicyTable />
            </Panel>
          </TabsContent>
        </Tabs>
      </div>
    </>
  );
}

/* ================= Execution activity ================= */

export function ActivityLog({ section }: Props) {
  const activity = useCollection("activity");
  return (
    <>
      <ScreenHeader section={section} />
      <div className="grid gap-4 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:p-8">
        <Panel title="Timeline" bodyClassName="p-0">
          {activity.length === 0 ? (
            <EmptyState
              icon={ActivityIcon}
              title="No recorded activity"
              body="Tool calls, mission steps, approvals and errors are recorded here as they really happen. Hidden model reasoning is never shown; only observable actions and evidence."
            />
          ) : (
            <ol className="relative ml-6 border-l border-line py-2">
              {activity.map((event) => (
                <li key={event.id} className="relative py-3 pr-4 pl-6">
                  <span
                    className={cn(
                      "absolute top-5 -left-[5px] size-2.5 rounded-full border border-background",
                      event.kind === "error"
                        ? "bg-destructive"
                        : event.kind === "approval"
                          ? "bg-warning"
                          : "bg-primary",
                    )}
                    aria-hidden
                  />
                  <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                    {event.title} <Tag>{event.kind}</Tag> <OriginTag origin={event.origin} />
                  </p>
                  <p className="mt-0.5 text-sm text-muted-foreground">{event.detail}</p>
                  <p className="mt-1 font-mono text-[11px] text-muted-foreground">
                    {formatWhen(event.at)}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </Panel>
        <div className="grid content-start gap-4">
          <Panel title="Status">
            <StatusBadge status={section.status} />
            <p className="mt-2 text-sm text-muted-foreground">
              Recording starts when execution workers exist.
            </p>
          </Panel>
          <Panel title="Needed to go live">
            <RequirementList requires={section.requires} />
          </Panel>
        </div>
      </div>
    </>
  );
}
