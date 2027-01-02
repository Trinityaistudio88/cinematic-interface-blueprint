import { useOwnerSession } from "@/hooks/use-foundation";
import { BrainCircuit, Check, CircleDashed, Minus } from "lucide-react";
import { useState } from "react";

import {
  EmptyState,
  explainUnavailable,
  Field,
  OriginTag,
  Panel,
  RequirementList,
  SessionNote,
  StatusBadge,
} from "@/components/omni/primitives";
import { SectionLink } from "@/components/omni/section-link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { ScreenHeader } from "@/features/generic/screen-header";
import { services } from "@/lib/api/client";
import {
  CAPABILITIES,
  CAPABILITY_LABELS,
  connectionStatus,
  type FeatureStatus,
} from "@/lib/contracts";
import {
  CONNECTOR_TEMPLATES,
  type ConnectorCategory,
  getTemplate,
} from "@/lib/registry/connectors";
import { ALL_SECTIONS, type Section } from "@/lib/registry/environments";
import { REQUIREMENTS } from "@/lib/registry/requirements";
import { omni, useCollection, useOmniState } from "@/lib/store/omni-store";
import { cn } from "@/lib/utils";

type Props = { section: Section };

/* ================= System overview ================= */

const PLATFORM: Array<keyof typeof REQUIREMENTS> = [
  "sign-in",
  "credential-vault",
  "connection-gateway",
  "model-gateway",
  "execution-worker",
  "agent-runtime",
  "package-inspector",
  "storage",
];

export function ControlHome({ section }: Props) {
  const connections = useCollection("connections");
  const categories = [
    ...new Set(CONNECTOR_TEMPLATES.map((template) => template.category)),
  ] as ConnectorCategory[];

  const statusFor = (category: ConnectorCategory): { status: FeatureStatus; count: number } => {
    const inCategory = connections.filter(
      (connection) => getTemplate(connection.templateId)?.category === category,
    );
    const statuses = inCategory.map(connectionStatus);
    const status: FeatureStatus = statuses.includes("verified-live")
      ? "verified-live"
      : statuses.includes("failed-verification")
        ? "failed-verification"
        : statuses.includes("integration-pending")
          ? "integration-pending"
          : statuses.includes("demo-preview")
            ? "demo-preview"
            : "not-configured";
    return { status, count: inCategory.length };
  };

  const counts = ALL_SECTIONS.reduce<Record<string, number>>(
    (acc, item) => ({ ...acc, [item.status]: (acc[item.status] ?? 0) + 1 }),
    {},
  );

  return (
    <>
      <ScreenHeader section={section} />
      <div className="grid gap-4 p-4 sm:p-6 lg:grid-cols-2 lg:p-8">
        <Panel
          title="Connections"
          eyebrow="By area"
          bodyClassName="p-0"
          action={
            <SectionLink
              env="control"
              section="connections"
              className="text-xs font-medium text-primary hover:underline"
            >
              Open connections
            </SectionLink>
          }
        >
          <ul className="divide-y divide-line">
            {categories.map((category) => {
              const { status, count } = statusFor(category);
              return (
                <li
                  key={category}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3"
                >
                  <span>
                    <span className="block text-sm font-medium">{category}</span>
                    <span className="block text-xs text-muted-foreground">
                      {count === 0 ? "Nothing saved" : `${count} saved`}
                    </span>
                  </span>
                  <StatusBadge status={status} />
                </li>
              );
            })}
          </ul>
        </Panel>

        <Panel title="Platform services" eyebrow="Built in later stages" bodyClassName="p-0">
          <ul className="divide-y divide-line">
            {PLATFORM.map((id) => (
              <li
                key={id}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3"
              >
                <span>
                  <span className="block text-sm font-medium">{REQUIREMENTS[id].label}</span>
                  <span className="block text-xs text-muted-foreground">
                    {REQUIREMENTS[id].detail}
                  </span>
                </span>
                <StatusBadge status="backend-required" />
              </li>
            ))}
          </ul>
        </Panel>

        <Panel
          title="Interface status"
          eyebrow={`${ALL_SECTIONS.length} screens`}
          className="lg:col-span-2"
        >
          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-sm border border-line bg-line sm:grid-cols-4">
            {(
              ["ui-ready", "backend-required", "not-configured", "integration-pending"] as const
            ).map((status) => (
              <div key={status} className="bg-surface p-4">
                <dd className="font-display text-4xl leading-none font-extrabold">
                  {counts[status] ?? 0}
                </dd>
                <dt className="mt-2">
                  <StatusBadge status={status} />
                </dt>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-sm text-muted-foreground">
            No screen is marked Verified live, because nothing has been verified against a live
            service yet.
          </p>
        </Panel>
      </div>
    </>
  );
}

/* ================= Model registry ================= */

export function Models({ section }: Props) {
  const models = useCollection("models");
  return (
    <>
      <ScreenHeader section={section} />
      <div className="grid gap-4 p-4 sm:p-6 lg:p-8">
        <Panel
          title="Models and capabilities"
          bodyClassName="p-0"
          action={
            <span className="flex items-center gap-4 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <CircleDashed className="size-3.5" aria-hidden /> Requested
              </span>
              <span className="flex items-center gap-1.5">
                <Check className="size-3.5 text-success" aria-hidden /> Verified
              </span>
            </span>
          }
        >
          {models.length === 0 ? (
            <EmptyState
              icon={BrainCircuit}
              title="No models registered"
              body="Models are discovered from connected providers. A capability a provider claims is shown as requested until a real check verifies it."
              action={
                <SectionLink
                  env="control"
                  section="connections"
                  className="inline-flex h-9 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground"
                >
                  Connect a provider
                </SectionLink>
              }
            />
          ) : (
            <div
              className="overflow-x-auto focus-visible:outline focus-visible:outline-ring"
              tabIndex={0}
              role="region"
              aria-label={section.title + " table"}
            >
              <table className="w-full min-w-[60rem] text-left text-sm">
                <thead>
                  <tr className="border-b border-line">
                    <th scope="col" className="eyebrow sticky left-0 bg-surface px-4 py-3">
                      Model
                    </th>
                    {CAPABILITIES.map((capability) => (
                      <th
                        key={capability}
                        scope="col"
                        className="px-2 py-3 text-center align-bottom text-[10px] font-medium tracking-wide text-muted-foreground uppercase"
                      >
                        {CAPABILITY_LABELS[capability]}
                      </th>
                    ))}
                    <th scope="col" className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {models.map((model) => (
                    <tr key={model.id} className="border-b border-line last:border-0">
                      <th scope="row" className="sticky left-0 bg-surface px-4 py-3 font-medium">
                        <span className="flex items-center gap-2">
                          {model.name} <OriginTag origin={model.origin} />
                        </span>
                        <span className="block text-xs font-normal text-muted-foreground">
                          {model.providerName}
                        </span>
                      </th>
                      {CAPABILITIES.map((capability) => {
                        const verified = model.verified.includes(capability);
                        const requested = model.requested.includes(capability);
                        return (
                          <td key={capability} className="px-2 py-3 text-center">
                            <span
                              className="inline-flex"
                              title={`${CAPABILITY_LABELS[capability]}: ${verified ? "verified" : requested ? "requested, not verified" : "not offered"}`}
                            >
                              {verified ? (
                                <Check className="size-4 text-success" aria-label="Verified" />
                              ) : requested ? (
                                <CircleDashed
                                  className="size-4 text-muted-foreground"
                                  aria-label="Requested, not verified"
                                />
                              ) : (
                                <Minus
                                  className="size-4 text-line-strong"
                                  aria-label="Not offered"
                                />
                              )}
                            </span>
                          </td>
                        );
                      })}
                      <td className="px-4 py-3 text-right">
                        <Button
                          size="xs"
                          variant="outline"
                          onClick={async () =>
                            explainUnavailable(
                              await services.connections.verifyCapabilities(model.id),
                              "Capabilities not verified",
                            )
                          }
                        >
                          Verify
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
        <div className="grid gap-4 lg:grid-cols-2">
          <Panel title="Routing and fallbacks">
            <p className="text-sm text-muted-foreground">
              Automatic routing picks a model by the capability a task needs, and falls back to the
              next provider when one fails. Rules are set here once the model gateway exists; until
              then you choose the model by hand in the top bar.
            </p>
          </Panel>
          <Panel title="Needed to go live">
            <RequirementList requires={section.requires} compact />
          </Panel>
        </div>
      </div>
    </>
  );
}

/* ================= Usage and budgets ================= */

export function Usage({ section }: Props) {
  const connections = useCollection("connections").filter(
    (connection) => connection.origin === "session",
  );
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  return (
    <>
      <ScreenHeader section={section} />
      <div className="grid gap-4 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:p-8">
        <div className="grid content-start gap-4">
          <Panel title="Usage this month">
            <p className="font-display text-5xl leading-none font-extrabold">—</p>
            <p className="mt-3 text-sm text-muted-foreground">
              No usage has been recorded. Requests, tokens, cost and prepaid balance appear here
              once requests run through the model gateway. No figures are shown until they are real,
              including in Demo mode.
            </p>
          </Panel>
          <Panel title="Monthly budget limits" eyebrow="Per connection" bodyClassName="p-0">
            {connections.length === 0 ? (
              <p className="p-4 text-sm text-muted-foreground">
                Save a connection first, then set its monthly limit here.
              </p>
            ) : (
              <ul className="divide-y divide-line">
                {connections.map((connection) => (
                  <li
                    key={connection.id}
                    className="grid grid-cols-1 items-center gap-3 px-4 py-3 sm:grid-cols-[minmax(0,1fr)_auto]"
                  >
                    <span>
                      <span className="block text-sm font-medium">{connection.name}</span>
                      <span className="block text-xs text-muted-foreground">
                        {connection.monthlyBudgetUsd
                          ? `Limit: $${connection.monthlyBudgetUsd} per month`
                          : "No limit set"}
                      </span>
                    </span>
                    <form
                      className="flex items-center gap-2"
                      onSubmit={(event) => {
                        event.preventDefault();
                        const amount = Number(drafts[connection.id]);
                        omni.patch("connections", connection.id, {
                          monthlyBudgetUsd: amount > 0 ? amount : null,
                        });
                        setDrafts((current) => ({ ...current, [connection.id]: "" }));
                      }}
                    >
                      <Input
                        aria-label={`Monthly limit for ${connection.name} in US dollars`}
                        inputMode="decimal"
                        placeholder="USD"
                        className="h-8 w-24"
                        value={drafts[connection.id] ?? ""}
                        onChange={(event) =>
                          setDrafts((current) => ({
                            ...current,
                            [connection.id]: event.target.value.replace(/[^\d.]/g, ""),
                          }))
                        }
                      />
                      <Button type="submit" size="sm" variant="secondary">
                        Set limit
                      </Button>
                    </form>
                  </li>
                ))}
              </ul>
            )}
            <div className="border-t border-line px-4 py-3">
              <SessionNote>
                Limits are saved as drafts. They are enforced by the model gateway once it exists.
              </SessionNote>
            </div>
          </Panel>
        </div>
        <Panel title="Needed to go live">
          <RequirementList requires={section.requires} />
        </Panel>
      </div>
    </>
  );
}

/* ================= Security center ================= */

const POSTURE: Array<{ label: string; detail: string; state: "on" | "off" }> = [
  {
    label: "Keys are never kept in the browser",
    detail:
      "The interface has no place to type a key. Key entry opens only when the encrypted vault exists.",
    state: "on",
  },
  {
    label: "Imported scripts never run automatically",
    detail: "Skills and plugins with scripts are quarantined and need a separate review.",
    state: "on",
  },
  {
    label: "Imported credentials are never displayed",
    detail:
      "The configuration importer keeps only the names of environment variables and discards their values.",
    state: "on",
  },
  {
    label: "Web page previews are isolated",
    detail: "Artifact previews run with scripts switched off and cannot reach the app.",
    state: "on",
  },
  {
    label: "Nothing unverified is shown as live",
    detail: "Verified live appears only after a real check succeeds.",
    state: "on",
  },
  {
    label: "Owner sign-in",
    detail:
      "Owner session is not verified. Private workspace access requires server configuration; local preview is session-only.",
    state: "off",
  },
  { label: "Encrypted credential vault", detail: "Not built yet.", state: "off" },
  { label: "Audit log", detail: "Not built yet.", state: "off" },
  {
    label: "Permission enforcement for agents",
    detail: "Policies can be drafted now and are enforced once the agent runtime exists.",
    state: "off",
  },
];

export function Security({ section }: Props) {
  const session = useOwnerSession();
  const authenticated = session.data?.ok === true && session.data.data.mode === "owner";
  return (
    <>
      <ScreenHeader section={section} />
      <div className="grid gap-4 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:p-8">
        <Panel title="Security posture" bodyClassName="p-0">
          <ul className="divide-y divide-line">
            {POSTURE.map((original) =>
              original.label === "Owner sign-in" && authenticated
                ? {
                    ...original,
                    state: "on" as const,
                    detail: "Server verified this owner session. Access expires automatically.",
                  }
                : original,
            ).map((item) => (
              <li
                key={item.label}
                className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 px-4 py-3.5"
              >
                <span
                  className={cn(
                    "mt-0.5 flex size-5 items-center justify-center rounded-full border",
                    item.state === "on"
                      ? "border-success text-success"
                      : "border-warning text-warning",
                  )}
                  aria-hidden
                >
                  {item.state === "on" ? (
                    <Check className="size-3" />
                  ) : (
                    <Minus className="size-3" />
                  )}
                </span>
                <span>
                  <span className="block text-sm font-medium">
                    {item.label}{" "}
                    <span className="sr-only">
                      {item.state === "on" ? "(in place)" : "(not in place)"}
                    </span>
                  </span>
                  <span className="block text-sm text-muted-foreground">{item.detail}</span>
                </span>
              </li>
            ))}
          </ul>
        </Panel>
        <div className="grid content-start gap-4">
          <Panel title="Related">
            <ul className="grid gap-2 text-sm">
              <li>
                <SectionLink
                  env="control"
                  section="permissions"
                  className="text-primary hover:underline"
                >
                  Permission policies
                </SectionLink>
              </li>
              <li>
                <SectionLink
                  env="command"
                  section="approvals"
                  className="text-primary hover:underline"
                >
                  Approvals & safety
                </SectionLink>
              </li>
              <li>
                <SectionLink env="control" section="audit" className="text-primary hover:underline">
                  Audit log
                </SectionLink>
              </li>
            </ul>
          </Panel>
          <Panel title="Needed to go live">
            <RequirementList requires={section.requires} />
          </Panel>
        </div>
      </div>
    </>
  );
}

/* ================= Settings ================= */

export function SettingsScreen({ section }: Props) {
  const session = useOwnerSession();
  const { prefs } = useOmniState();
  const row = "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-4 py-4";
  return (
    <>
      <ScreenHeader section={section} />
      <div className="grid max-w-3xl gap-4 p-4 sm:p-6 lg:p-8">
        <Panel title="Owner">
          {session.data?.ok === true && session.data.data.mode === "owner" ? (
            <form
              method="post"
              action="/api/omni/v1/auth/logout"
              className="mb-4 flex flex-wrap items-center gap-3"
            >
              <span className="text-sm text-success">Owner session verified</span>
              <Button type="submit" variant="outline">
                Sign out
              </Button>
            </form>
          ) : (
            <p className="mb-4 text-sm text-muted-foreground">
              Owner account not connected in this preview.
            </p>
          )}
          <Field
            label="Your name"
            htmlFor="owner-name"
            hint="Used in the Command center greeting. Kept in this browser only."
          >
            <Input
              id="owner-name"
              value={prefs.ownerName}
              onChange={(event) => omni.setPrefs({ ownerName: event.target.value })}
              placeholder="Your name"
              className="max-w-sm"
            />
          </Field>
        </Panel>
        <Panel title="Appearance" bodyClassName="p-0">
          <div className={cn(row, "border-b border-line")}>
            <div>
              <p className="text-sm font-medium">Theme</p>
              <p className="text-sm text-muted-foreground">Dark is the primary experience.</p>
            </div>
            <ToggleGroup
              type="single"
              value={prefs.theme}
              onValueChange={(value) =>
                value && omni.setPrefs({ theme: value as "dark" | "light" })
              }
              aria-label="Theme"
            >
              <ToggleGroupItem
                value="dark"
                className="h-8 border border-line px-3 text-xs data-[state=on]:border-primary data-[state=on]:bg-transparent data-[state=on]:text-primary"
              >
                Dark
              </ToggleGroupItem>
              <ToggleGroupItem
                value="light"
                className="h-8 border border-line px-3 text-xs data-[state=on]:border-primary data-[state=on]:bg-transparent data-[state=on]:text-primary"
              >
                Light
              </ToggleGroupItem>
            </ToggleGroup>
          </div>
          <div className={cn(row, "border-b border-line")}>
            <label htmlFor="setting-motion">
              <span className="block text-sm font-medium">Reduce motion</span>
              <span className="block text-sm text-muted-foreground">
                Turns off animations. Your device's own setting is always respected.
              </span>
            </label>
            <Switch
              id="setting-motion"
              checked={prefs.reducedMotion}
              onCheckedChange={(reducedMotion) => omni.setPrefs({ reducedMotion })}
            />
          </div>
          <div className={row}>
            <label htmlFor="setting-inspector">
              <span className="block text-sm font-medium">Inspector</span>
              <span className="block text-sm text-muted-foreground">
                Shows each screen's status and what it needs, on wide screens.
              </span>
            </label>
            <Switch
              id="setting-inspector"
              checked={prefs.inspectorOpen}
              onCheckedChange={(inspectorOpen) => omni.setPrefs({ inspectorOpen })}
            />
          </div>
        </Panel>
        <Panel title="Demonstration" bodyClassName="p-0">
          <div className={row}>
            <label htmlFor="setting-demo">
              <span className="block text-sm font-medium">Demo mode</span>
              <span className="block text-sm text-muted-foreground">
                Fills screens with sample content for visual review. Every sample is labeled Demo
                and a banner stays on screen.
              </span>
            </label>
            <Switch
              id="setting-demo"
              checked={prefs.demo}
              onCheckedChange={(demo) => omni.setPrefs({ demo })}
            />
          </div>
        </Panel>
      </div>
    </>
  );
}
