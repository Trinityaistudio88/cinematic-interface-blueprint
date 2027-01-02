import {
  ArrowLeft,
  ArrowRight,
  Bot,
  Check,
  Globe,
  Hand,
  Link2,
  Monitor,
  OctagonX,
  Play,
  Plus,
  Smartphone,
  Target,
  Trash2,
  Users,
} from "lucide-react";
import { type FormEvent, useState } from "react";
import { toast } from "sonner";

import {
  EmptyState,
  explainUnavailable,
  Field,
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
import { Checkbox } from "@/components/ui/checkbox";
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
import { services } from "@/lib/api/client";
import { Markdown } from "@/components/omni/markdown";
import { useMissions } from "@/hooks/use-missions";
import { type Agent, connectionStatus, type Mission, type MissionStep } from "@/lib/contracts";
import { MODES } from "@/lib/registry/commands";
import type { Section } from "@/lib/registry/environments";
import { newId, omni, useCollection, useOmniState } from "@/lib/store/omni-store";
import { cn } from "@/lib/utils";

type Props = { section: Section };

/* ================= AI employees ================= */

const WIZARD_STEPS = ["Role", "Capabilities", "Limits", "Review"];
const NONE = "none";

const blankAgent = {
  name: "",
  role: "",
  modelId: NONE,
  skills: [] as string[],
  tools: [] as string[],
  memory: "project" as Agent["memory"],
  budget: "",
  approval: "sensitive-only" as Agent["approval"],
};

function CheckList({
  label,
  empty,
  options,
  value,
  onChange,
}: {
  label: string;
  empty: string;
  options: Array<{ id: string; name: string }>;
  value: string[];
  onChange: (next: string[]) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-xs font-medium tracking-wide text-muted-foreground uppercase">
        {label}
      </legend>
      {options.length === 0 ? (
        <p className="text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ul className="grid gap-1.5">
          {options.map((option) => (
            <li key={option.id}>
              <label className="flex cursor-pointer items-center gap-2.5 text-sm">
                <Checkbox
                  checked={value.includes(option.id)}
                  onCheckedChange={(checked) =>
                    onChange(
                      checked ? [...value, option.id] : value.filter((id) => id !== option.id),
                    )
                  }
                />
                {option.name}
              </label>
            </li>
          ))}
        </ul>
      )}
    </fieldset>
  );
}

export function Agents({ section }: Props) {
  const agents = useCollection("agents");
  const models = useCollection("models");
  const skills = useCollection("skills");
  const connections = useCollection("connections");
  const [step, setStep] = useState(0);
  const [form, setForm] = useState(blankAgent);
  const patch = (next: Partial<typeof blankAgent>) =>
    setForm((current) => ({ ...current, ...next }));
  const canContinue = step > 0 || (form.name.trim() !== "" && form.role.trim() !== "");

  const create = () => {
    const budget = Number(form.budget);
    omni.add("agents", {
      id: newId("agent"),
      name: form.name.trim(),
      role: form.role.trim(),
      kind: "internal",
      modelId: form.modelId === NONE ? null : form.modelId,
      skills: form.skills,
      tools: form.tools,
      memory: form.memory,
      monthlyBudgetUsd: form.budget && budget > 0 ? budget : null,
      approval: form.approval,
      origin: "session",
      createdAt: new Date().toISOString(),
    });
    setForm(blankAgent);
    setStep(0);
    toast.success("AI employee saved as a draft");
  };

  return (
    <>
      <ScreenHeader section={section} />
      <div className="grid gap-4 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_24rem] lg:p-8">
        <div className="grid content-start gap-3">
          {agents.length === 0 ? (
            <Panel>
              <EmptyState
                icon={Users}
                title="No AI employees yet"
                body="Create an employee with a role, skills, tools, memory, a budget and an approval rule. It is saved as a draft until an agent runtime can run it."
              />
            </Panel>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2">
              {agents.map((agent) => (
                <li
                  key={agent.id}
                  className="flex flex-col rounded-md border border-line bg-surface p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <Monogram name={agent.name} />
                    <span className="flex items-center gap-1.5">
                      <OriginTag origin={agent.origin} />
                      {agent.origin === "session" ? (
                        <button
                          type="button"
                          onClick={() => omni.remove("agents", agent.id)}
                          aria-label={`Delete ${agent.name}`}
                          className="text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="size-4" aria-hidden />
                        </button>
                      ) : null}
                    </span>
                  </div>
                  <p className="mt-4 font-display text-lg leading-tight font-extrabold uppercase">
                    {agent.name}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">{agent.role}</p>
                  <dl className="mt-4 grid grid-cols-2 gap-x-3 gap-y-2 border-t border-line pt-3 text-xs">
                    <div>
                      <dt className="text-muted-foreground">Model</dt>
                      <dd className="truncate">
                        {models.find((model) => model.id === agent.modelId)?.name ?? "Not chosen"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Memory</dt>
                      <dd className="capitalize">{agent.memory}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Budget</dt>
                      <dd>
                        {agent.monthlyBudgetUsd
                          ? `$${agent.monthlyBudgetUsd} / month`
                          : "No limit set"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Approval</dt>
                      <dd>
                        {agent.approval === "always"
                          ? "Always ask"
                          : agent.approval === "never"
                            ? "Never ask"
                            : "Sensitive only"}
                      </dd>
                    </div>
                  </dl>
                  <p className="mt-3 text-xs text-muted-foreground">
                    {agent.kind === "external" ? "External · not connected" : "Draft · not running"}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>

        <Panel
          title="New AI employee"
          eyebrow={`Step ${step + 1} of ${WIZARD_STEPS.length} · ${WIZARD_STEPS[step]}`}
        >
          <ol className="mb-5 flex gap-1" aria-hidden>
            {WIZARD_STEPS.map((label, index) => (
              <li
                key={label}
                className={cn("h-0.5 flex-1", index <= step ? "bg-primary" : "bg-line-strong")}
              />
            ))}
          </ol>
          <div className="grid gap-4">
            {step === 0 ? (
              <>
                <Field label="Name" htmlFor="agent-name">
                  <Input
                    id="agent-name"
                    value={form.name}
                    onChange={(event) => patch({ name: event.target.value })}
                    placeholder="Builder"
                  />
                </Field>
                <Field
                  label="Role"
                  htmlFor="agent-role"
                  hint="What this employee is responsible for."
                >
                  <Textarea
                    id="agent-role"
                    rows={3}
                    value={form.role}
                    onChange={(event) => patch({ role: event.target.value })}
                  />
                </Field>
              </>
            ) : null}
            {step === 1 ? (
              <>
                <Field label="Model">
                  <Select value={form.modelId} onValueChange={(modelId) => patch({ modelId })}>
                    <SelectTrigger aria-label="Model">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NONE}>Choose later</SelectItem>
                      {models.map((model) => (
                        <SelectItem key={model.id} value={model.id}>
                          {model.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                <CheckList
                  label="Skills"
                  empty="No skills installed yet."
                  options={skills.map((skill) => ({ id: skill.id, name: skill.name }))}
                  value={form.skills}
                  onChange={(next) => patch({ skills: next })}
                />
                <CheckList
                  label="Tool permissions"
                  empty="No services connected yet."
                  options={connections.map((connection) => ({
                    id: connection.name,
                    name: connection.name,
                  }))}
                  value={form.tools}
                  onChange={(next) => patch({ tools: next })}
                />
              </>
            ) : null}
            {step === 2 ? (
              <>
                <Field label="Memory">
                  <Select
                    value={form.memory}
                    onValueChange={(value) => patch({ memory: value as Agent["memory"] })}
                  >
                    <SelectTrigger aria-label="Memory">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">No memory</SelectItem>
                      <SelectItem value="project">Project memory only</SelectItem>
                      <SelectItem value="global">Global memory</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
                <Field
                  label="Monthly budget (USD)"
                  htmlFor="agent-budget"
                  hint="Leave empty for no limit."
                >
                  <Input
                    id="agent-budget"
                    inputMode="decimal"
                    value={form.budget}
                    onChange={(event) =>
                      patch({ budget: event.target.value.replace(/[^\d.]/g, "") })
                    }
                    placeholder="40"
                  />
                </Field>
                <Field label="Approval rule">
                  <Select
                    value={form.approval}
                    onValueChange={(value) => patch({ approval: value as Agent["approval"] })}
                  >
                    <SelectTrigger aria-label="Approval rule">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="always">Always ask before acting</SelectItem>
                      <SelectItem value="sensitive-only">Ask for sensitive actions</SelectItem>
                      <SelectItem value="never">Never ask</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
              </>
            ) : null}
            {step === 3 ? (
              <dl className="grid gap-2.5 text-sm">
                {[
                  ["Name", form.name],
                  ["Role", form.role],
                  [
                    "Model",
                    models.find((model) => model.id === form.modelId)?.name ?? "Choose later",
                  ],
                  ["Skills", `${form.skills.length} assigned`],
                  ["Tools", form.tools.join(", ") || "None"],
                  ["Memory", form.memory],
                  ["Budget", form.budget ? `$${form.budget} / month` : "No limit"],
                  ["Approval", form.approval],
                ].map(([label, value]) => (
                  <div key={label} className="grid grid-cols-[6rem_minmax(0,1fr)] gap-3">
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd className="min-w-0 break-words">{value}</dd>
                  </div>
                ))}
              </dl>
            ) : null}
            <div className="flex items-center justify-between gap-2 border-t border-line pt-4">
              <Button
                variant="ghost"
                disabled={step === 0}
                onClick={() => setStep((current) => current - 1)}
              >
                <ArrowLeft /> Back
              </Button>
              {step < WIZARD_STEPS.length - 1 ? (
                <Button disabled={!canContinue} onClick={() => setStep((current) => current + 1)}>
                  Continue <ArrowRight />
                </Button>
              ) : (
                <Button onClick={create}>
                  <Check /> Save employee
                </Button>
              )}
            </div>
            <SessionNote>
              Saved as a draft for this visit. Employees start working once an agent runtime exists.
            </SessionNote>
          </div>
        </Panel>
      </div>
    </>
  );
}

/* ================= Mission control ================= */

const STATUS_LABEL: Record<Mission["status"], string> = {
  draft: "Draft",
  queued: "Queued",
  running: "Running",
  "waiting-approval": "Waiting for approval",
  failed: "Failed",
  completed: "Completed",
  cancelled: "Cancelled",
};
const STEP_TONE: Record<MissionStep["status"], string> = {
  pending: "border-line-strong bg-background",
  running: "border-primary bg-primary pulse-dot",
  done: "border-foreground bg-foreground",
  failed: "border-destructive bg-destructive",
  "waiting-approval": "border-warning bg-warning",
};

export function Missions({ section }: Props) {
  const missions = useCollection("missions");
  const agents = useCollection("agents");
  const { activeProjectId } = useOmniState();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [objective, setObjective] = useState("");
  const [steps, setSteps] = useState("");
  const [mode, setMode] = useState("mission");
  const [agentId, setAgentId] = useState(NONE);
  const [schedule, setSchedule] = useState("");
  const selected = missions.find((mission) => mission.id === selectedId) ?? missions[0];
  const server = useMissions();

  const create = async (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim() || !objective.trim()) return;
    const id = server.live ? crypto.randomUUID() : newId("mission");
    const parsed = steps
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
    if (server.live) {
      const goal = [objective.trim(), ...(parsed.length ? ["Steps:", ...parsed] : [])].join("\n");
      const saved = await server.create({
        id,
        projectId: activeProjectId,
        title: title.trim(),
        goal,
      });
      if (saved) {
        setSelectedId(id);
        setTitle("");
        setObjective("");
        setSteps("");
      }
      return;
    }
    omni.add("missions", {
      id,
      title: title.trim(),
      objective: objective.trim(),
      mode,
      agentId: agentId === NONE ? null : agentId,
      projectId: activeProjectId,
      status: "draft",
      schedule: schedule.trim() || null,
      steps: parsed.map((step, index): MissionStep =>
        index === 0
          ? { title: step, status: "pending" }
          : { title: step, status: "pending", dependsOn: index - 1 },
      ),
      origin: "session",
      createdAt: new Date().toISOString(),
    });
    setSelectedId(id);
    setTitle("");
    setObjective("");
    setSteps("");
    setSchedule("");
  };

  return (
    <>
      <ScreenHeader section={section} />
      <div className="grid gap-4 p-4 sm:p-6 lg:grid-cols-[18rem_minmax(0,1fr)_22rem] lg:p-8">
        <Panel title="Missions" bodyClassName="p-0">
          {missions.length === 0 ? (
            <p className="p-4 text-sm text-muted-foreground">
              No missions yet. Create one to plan its steps.
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {missions.map((mission) => (
                <li key={mission.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(mission.id)}
                    aria-current={selected?.id === mission.id}
                    className={cn(
                      "block w-full px-4 py-3 text-left hover:bg-accent/50",
                      selected?.id === mission.id && "bg-accent",
                    )}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-medium">{mission.title}</span>
                      <OriginTag origin={mission.origin} />
                    </span>
                    <span
                      className={cn(
                        "mt-1 block text-xs",
                        mission.status === "running"
                          ? "text-primary"
                          : mission.status === "failed"
                            ? "text-destructive"
                            : "text-muted-foreground",
                      )}
                    >
                      {STATUS_LABEL[mission.status]}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        {selected ? (
          <Panel
            title={selected.title}
            eyebrow={`${STATUS_LABEL[selected.status]} · ${MODES.find((entry) => entry.id === selected.mode)?.label ?? selected.mode}`}
            action={
              <>
                {selected.origin === "persisted" ? (
                  selected.status === "queued" || selected.status === "running" ? (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => void server.cancel(selected.id)}
                    >
                      Cancel
                    </Button>
                  ) : (
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      aria-label="Delete mission"
                      onClick={() =>
                        void server.remove(selected.id).then((gone) => gone && setSelectedId(null))
                      }
                    >
                      <Trash2 />
                    </Button>
                  )
                ) : (
                  <>
                    {selected.status === "running" || selected.status === "waiting-approval" ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          toast("Demo mission", {
                            description: "Taking over is shown for review only in demo mode.",
                          })
                        }
                      >
                        <Hand /> Take over
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        onClick={async () =>
                          explainUnavailable(
                            await services.missions.start(selected.id),
                            "Mission not started",
                          )
                        }
                      >
                        <Play /> {selected.status === "failed" ? "Retry" : "Start"}
                      </Button>
                    )}
                    {selected.origin === "session" ? (
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        aria-label="Delete mission"
                        onClick={() => {
                          omni.remove("missions", selected.id);
                          setSelectedId(null);
                        }}
                      >
                        <Trash2 />
                      </Button>
                    ) : null}
                  </>
                )}
              </>
            }
          >
            <p className="statement text-xl">{selected.objective}</p>
            <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-xs text-muted-foreground">
              <div className="flex gap-1.5">
                <dt>Agent</dt>
                <dd className="text-foreground">
                  {agents.find((agent) => agent.id === selected.agentId)?.name ?? "Unassigned"}
                </dd>
              </div>
              <div className="flex gap-1.5">
                <dt>Schedule</dt>
                <dd className="text-foreground">{selected.schedule ?? "Runs once"}</dd>
              </div>
            </dl>
            {selected.origin === "persisted" ? (
              <>
                <p className="eyebrow mt-6 mb-3">Result</p>
                {selected.result ? (
                  <Markdown>{selected.result}</Markdown>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Waiting for the background runner. It checks for work every minute.
                  </p>
                )}
              </>
            ) : null}
            <p className="eyebrow mt-6 mb-3" hidden={selected.origin === "persisted"}>
              Plan
            </p>
            {selected.origin === "persisted" ? null : selected.steps.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No steps were written. An agent proposes a plan when the mission starts.
              </p>
            ) : (
              <ol className="relative ml-2 border-l border-line">
                {selected.steps.map((step, index) => (
                  <li key={index} className="relative pb-5 pl-6 last:pb-0">
                    <span
                      className={cn(
                        "absolute top-1 -left-[6px] size-[11px] rounded-full border",
                        STEP_TONE[step.status],
                      )}
                      aria-hidden
                    />
                    <p className="text-sm font-medium">{step.title}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      <span className="capitalize">{step.status.replace("-", " ")}</span>
                      {step.dependsOn !== undefined ? ` · after step ${step.dependsOn + 1}` : ""}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </Panel>
        ) : (
          <Panel>
            <EmptyState
              icon={Target}
              title="No mission selected"
              body="A mission is a multi-step objective that keeps going in the background, pauses for your approval and reports evidence."
            />
          </Panel>
        )}

        <div className="grid content-start gap-4">
          <Panel title="New mission">
            <form onSubmit={create} className="grid gap-4">
              <Field label="Title" htmlFor="mission-title">
                <Input
                  id="mission-title"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                />
              </Field>
              <Field label="Objective" htmlFor="mission-objective">
                <Textarea
                  id="mission-objective"
                  rows={3}
                  value={objective}
                  onChange={(event) => setObjective(event.target.value)}
                  placeholder="What done looks like"
                />
              </Field>
              <Field
                label="Steps"
                htmlFor="mission-steps"
                hint="One per line. Each step waits for the one before it."
              >
                <Textarea
                  id="mission-steps"
                  rows={4}
                  value={steps}
                  onChange={(event) => setSteps(event.target.value)}
                />
              </Field>
              <div className="grid grid-cols-2 gap-3 [&[hidden]]:hidden" hidden={server.live}>
                <Field label="Mode">
                  <Select value={mode} onValueChange={setMode}>
                    <SelectTrigger aria-label="Mode">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {MODES.filter((entry) => entry.id !== "auto").map((entry) => (
                        <SelectItem key={entry.id} value={entry.id}>
                          {entry.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                <Field label="Agent">
                  <Select value={agentId} onValueChange={setAgentId}>
                    <SelectTrigger aria-label="Agent">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NONE}>Unassigned</SelectItem>
                      {agents.map((agent) => (
                        <SelectItem key={agent.id} value={agent.id}>
                          {agent.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
              </div>
              {server.live ? null : (
                <Field
                  label="Schedule"
                  htmlFor="mission-schedule"
                  hint="Optional, for example: Every Monday 08:00."
                >
                  <Input
                    id="mission-schedule"
                    value={schedule}
                    onChange={(event) => setSchedule(event.target.value)}
                  />
                </Field>
              )}
              <Button type="submit" disabled={!title.trim() || !objective.trim()}>
                <Plus /> Create mission
              </Button>
              {server.live ? (
                <p className="text-xs text-muted-foreground">
                  Runs in the background. It can read, and cannot change anything.
                </p>
              ) : (
                <SessionNote>
                  Saved as a draft for this visit. Starting it needs execution workers.
                </SessionNote>
              )}
            </form>
          </Panel>
          <Panel title="Needed to go live">
            <RequirementList requires={section.requires} compact />
          </Panel>
        </div>
      </div>
    </>
  );
}

/* ================= Browser, computer and phone control ================= */

type SessionKind = "browser" | "computer" | "phone";

const SESSION_COPY: Record<
  SessionKind,
  { icon: typeof Globe; idle: string; pair: string; safety: string[] }
> = {
  browser: {
    icon: Globe,
    idle: "No browser session",
    pair: "Start a browser session",
    safety: [
      "You watch every action as it happens.",
      "You can take over or stop at any moment.",
      "Only sites you allow can be opened.",
      "Purchases, logins and form submissions wait for approval.",
    ],
  },
  computer: {
    icon: Monitor,
    idle: "No computer paired",
    pair: "Pair this computer",
    safety: [
      "Pairing happens on the computer itself with a one-time code.",
      "The companion shows a visible indicator while in control.",
      "An emergency stop ends control instantly.",
      "Sensitive actions wait for approval.",
    ],
  },
  phone: {
    icon: Smartphone,
    idle: "No phone paired",
    pair: "Pair a phone",
    safety: [
      "Pairing happens on the phone with a one-time code.",
      "Only actions the phone's system permits are offered.",
      "Every action is listed in the action log.",
    ],
  },
};

const PHONE_LIMITS = [
  { action: "Send you notifications", ios: "Supported", android: "Supported" },
  { action: "Share files and photos you pick", ios: "Supported", android: "Supported" },
  {
    action: "Run shortcuts or automations you create",
    ios: "Through Shortcuts",
    android: "Through intents",
  },
  { action: "Read your notifications", ios: "Not allowed by iOS", android: "With your permission" },
  {
    action: "Tap and type inside other apps",
    ios: "Not allowed by iOS",
    android: "Limited, with accessibility permission",
  },
  {
    action: "Make calls or send SMS silently",
    ios: "Not allowed by iOS",
    android: "Restricted by Google Play policy",
  },
];

function ControlSession({ section, kind }: Props & { kind: SessionKind }) {
  const copy = SESSION_COPY[kind];
  const { boards } = useOmniState();
  const allowed = boards["allowed-sites"] ?? [];
  const [site, setSite] = useState("");

  return (
    <>
      <ScreenHeader section={section} />
      <div className="grid gap-4 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:p-8">
        <div className="grid content-start gap-4">
          <section className="overflow-hidden rounded-md border border-line bg-surface">
            <div className="flex h-10 items-center justify-between border-b border-line px-4">
              <p className="flex items-center gap-2 text-xs text-muted-foreground">
                <span className="size-1.5 rounded-full bg-muted-foreground" aria-hidden /> Not
                connected
              </p>
              <span className="flex gap-2">
                <Button size="xs" variant="outline" disabled>
                  <Hand /> Take over
                </Button>
                <Button size="xs" variant="outline" disabled>
                  <OctagonX /> Stop
                </Button>
              </span>
            </div>
            <div
              className={cn(
                "cine-grid cine-light mx-auto flex items-center justify-center bg-background",
                kind === "phone"
                  ? "my-6 aspect-[9/19] max-h-[30rem] rounded-2xl border border-line-strong"
                  : "aspect-video",
              )}
            >
              <EmptyState
                icon={copy.icon}
                title={copy.idle}
                body={
                  kind === "phone"
                    ? "The paired phone's status appears here."
                    : "The live screen appears here while a session runs."
                }
                action={
                  <Button
                    onClick={async () =>
                      explainUnavailable(await services.sessions.pair(kind), "Cannot connect yet")
                    }
                  >
                    <Link2 /> {copy.pair}
                  </Button>
                }
              />
            </div>
          </section>

          {kind === "phone" ? (
            <Panel
              title="What a phone allows"
              eyebrow="Platform limits, stated plainly"
              bodyClassName="p-0"
            >
              <div
                className="overflow-x-auto focus-visible:outline focus-visible:outline-ring"
                tabIndex={0}
                role="region"
                aria-label="Phone platform capabilities"
              >
                <table className="w-full min-w-[32rem] text-left text-sm">
                  <thead>
                    <tr className="border-b border-line">
                      <th scope="col" className="eyebrow px-4 py-3">
                        Action
                      </th>
                      <th scope="col" className="eyebrow px-4 py-3">
                        iPhone
                      </th>
                      <th scope="col" className="eyebrow px-4 py-3">
                        Android
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {PHONE_LIMITS.map((row) => (
                      <tr key={row.action} className="border-b border-line last:border-0">
                        <th scope="row" className="px-4 py-3 font-medium">
                          {row.action}
                        </th>
                        <td
                          className={cn(
                            "px-4 py-3",
                            row.ios.startsWith("Not") ? "text-muted-foreground" : "",
                          )}
                        >
                          {row.ios}
                        </td>
                        <td
                          className={cn(
                            "px-4 py-3",
                            row.android.startsWith("Restricted") ? "text-muted-foreground" : "",
                          )}
                        >
                          {row.android}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
          ) : (
            <Panel title="Action log" bodyClassName="p-0">
              <EmptyState
                icon={copy.icon}
                title="No actions recorded"
                body="Every click, keystroke and page opened is listed here with a timestamp while a session runs."
                className="py-8"
              />
            </Panel>
          )}
        </div>

        <div className="grid content-start gap-4">
          <Panel title="How you stay in control">
            <ul className="grid gap-2 text-sm">
              {copy.safety.map((item) => (
                <li key={item} className="flex gap-2">
                  <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden /> {item}
                </li>
              ))}
            </ul>
          </Panel>
          {kind === "browser" ? (
            <Panel title="Allowed sites" bodyClassName="p-0">
              <form
                className="flex gap-2 border-b border-line p-3"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (!site.trim()) return;
                  omni.addCard("allowed-sites", {
                    id: newId("site"),
                    column: "allowed",
                    title: site.trim(),
                    note: "",
                  });
                  setSite("");
                }}
              >
                <Input
                  aria-label="Site address"
                  value={site}
                  onChange={(event) => setSite(event.target.value)}
                  placeholder="example.com"
                  className="h-8"
                />
                <Button type="submit" size="sm" variant="secondary">
                  Allow
                </Button>
              </form>
              {allowed.length === 0 ? (
                <p className="p-4 text-sm text-muted-foreground">
                  No sites allowed yet. With an empty list, every site needs approval.
                </p>
              ) : (
                <ul className="divide-y divide-line">
                  {allowed.map((entry) => (
                    <li
                      key={entry.id}
                      className="flex items-center justify-between gap-2 px-4 py-2 text-sm"
                    >
                      <span className="truncate font-mono text-xs">{entry.title}</span>
                      <button
                        type="button"
                        onClick={() => omni.removeCard("allowed-sites", entry.id)}
                        aria-label={`Remove ${entry.title}`}
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="size-3.5" aria-hidden />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          ) : null}
          <Panel title="Needed to go live">
            <RequirementList requires={section.requires} />
          </Panel>
        </div>
      </div>
    </>
  );
}

export const BrowserSession = (props: Props) => <ControlSession {...props} kind="browser" />;
export const ComputerSession = (props: Props) => <ControlSession {...props} kind="computer" />;
export const PhoneSession = (props: Props) => <ControlSession {...props} kind="phone" />;

/* ================= MUSE and external agents ================= */

export function Muse({ section }: Props) {
  const connections = useCollection("connections").filter(
    (connection) => connection.protocol === "external-agent",
  );
  const [objective, setObjective] = useState("");

  return (
    <>
      <ScreenHeader section={section} />
      <div className="grid gap-4 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:p-8">
        <div className="grid content-start gap-4">
          <Panel
            title="External AI employees"
            bodyClassName="p-0"
            action={
              <SectionLink
                env="control"
                section="connections"
                className="text-xs font-medium text-primary hover:underline"
              >
                Connect an agent
              </SectionLink>
            }
          >
            {connections.length === 0 ? (
              <EmptyState
                icon={Bot}
                title="MUSE is not connected"
                body="MUSE runs outside Trinity Omni. Once connected through an authenticated integration, it can receive missions and report results here. Nothing is shown as connected until it is verified."
                action={
                  <SectionLink
                    env="control"
                    section="connections"
                    className="inline-flex h-9 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground"
                  >
                    Set up the MUSE connection
                  </SectionLink>
                }
              />
            ) : (
              <ul className="divide-y divide-line">
                {connections.map((connection) => (
                  <li key={connection.id} className="flex items-center gap-3 px-4 py-3">
                    <Monogram name={connection.name} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{connection.name}</span>
                      <span className="block truncate font-mono text-xs text-muted-foreground">
                        {connection.baseUrl || "No address"}
                      </span>
                    </span>
                    <StatusBadge status={connectionStatus(connection)} />
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          <Panel title="Send a mission to MUSE">
            <form
              className="grid gap-3"
              onSubmit={async (event) => {
                event.preventDefault();
                explainUnavailable(await services.missions.start("muse"), "Mission not sent");
              }}
            >
              <Field label="Objective" htmlFor="muse-objective">
                <Textarea
                  id="muse-objective"
                  rows={3}
                  value={objective}
                  onChange={(event) => setObjective(event.target.value)}
                  placeholder="Three campaign concepts for the autumn drop"
                />
              </Field>
              <div className="flex flex-wrap items-center gap-2">
                <Button type="submit" disabled={!objective.trim()}>
                  Send mission
                </Button>
                <Tag>Results are reported back with evidence</Tag>
              </div>
            </form>
          </Panel>
        </div>
        <Panel title="Needed to go live">
          <RequirementList requires={section.requires} />
        </Panel>
      </div>
    </>
  );
}
