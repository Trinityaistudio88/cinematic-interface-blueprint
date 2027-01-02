import { ArrowDown, ArrowRight, ArrowUp, KeyRound, Lock, Route } from "lucide-react";
import { useState } from "react";

import {
  EmptyState,
  explainUnavailable,
  Field,
  Monogram,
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
import { ConnectionDetail } from "@/features/connections/connection-detail";
import { ScreenHeader } from "@/features/generic/screen-header";
import { services } from "@/lib/api/client";
import { connectionStatus } from "@/lib/contracts";
import { AUTH_LABELS } from "@/lib/registry/connectors";
import type { Section } from "@/lib/registry/environments";
import { orderedProviders, routeCandidates } from "@/lib/registry/gateway";
import { omni, useCollection, useOmniState } from "@/lib/store/omni-store";
import { cn } from "@/lib/utils";

type Props = { section: Section };

const connectLink =
  "inline-flex h-9 items-center gap-2 rounded-sm bg-primary px-3 text-sm font-semibold text-primary-foreground";

function Stop({ label, detail, active }: { label: string; detail: string; active?: boolean }) {
  return (
    <li
      className={cn(
        "min-w-0 flex-1 rounded-sm border px-3 py-2.5",
        active ? "border-primary/60" : "border-line",
      )}
    >
      <p className="truncate text-sm font-medium">{label}</p>
      <p className="truncate text-xs text-muted-foreground">{detail}</p>
    </li>
  );
}

/* ================= Gateway ================= */

export function Gateway({ section }: Props) {
  const connections = useCollection("connections");
  const models = useCollection("models");
  const { gateway } = useOmniState();
  const [openId, setOpenId] = useState<string | null>(null);
  const providers = orderedProviders(connections, gateway.fallbackOrder);
  const eligible = routeCandidates(connections, gateway.fallbackOrder);
  const first = eligible[0];

  const move = (index: number, by: number) => {
    const ids = providers.map((provider) => provider.id);
    const target = index + by;
    const moving = ids[index];
    const other = ids[target];
    if (moving === undefined || other === undefined) return;
    ids[index] = other;
    ids[target] = moving;
    omni.setGateway({ fallbackOrder: ids });
  };
  const digits = (value: string) => Number(value.replace(/\D/g, "")) || 0;

  return (
    <>
      <ScreenHeader
        section={section}
        actions={
          <Button
            variant="outline"
            onClick={async () =>
              explainUnavailable(
                await services.gateway.route({ modelId: gateway.defaultModelId }),
                "No request was sent",
              )
            }
          >
            Try the route
          </Button>
        }
      />
      <div className="grid gap-4 p-4 sm:p-6 lg:p-8">
        <Panel title="How a request travels">
          <ol className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center">
            <Stop label="You" detail="Composer, mission or agent" />
            <ArrowRight
              className="hidden size-4 shrink-0 text-muted-foreground sm:block"
              aria-hidden
            />
            <Stop label="Gateway" detail="Order, limits, spending cap" />
            <ArrowRight
              className="hidden size-4 shrink-0 text-muted-foreground sm:block"
              aria-hidden
            />
            <Stop
              label={first ? first.name : "No verified provider"}
              detail={first ? "First choice" : "Nothing can be sent yet"}
              active={Boolean(first)}
            />
            <ArrowRight
              className="hidden size-4 shrink-0 text-muted-foreground sm:block"
              aria-hidden
            />
            <Stop
              label={
                eligible.length > 1
                  ? `${eligible.length - 1} fallback${eligible.length === 2 ? "" : "s"}`
                  : "No fallback"
              }
              detail="Used if the first fails"
            />
          </ol>
        </Panel>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <Panel
            title="Provider order"
            eyebrow={`${eligible.length} of ${providers.length} can receive requests`}
            bodyClassName="p-0"
          >
            {providers.length === 0 ? (
              <EmptyState
                icon={Route}
                title="No AI provider yet"
                body="Add a provider such as RelayModels. It appears here, and you decide which one answers first."
                action={
                  <SectionLink env="control" section="connections" className={connectLink}>
                    Add a provider
                  </SectionLink>
                }
              />
            ) : (
              <>
                <ol className="divide-y divide-line">
                  {providers.map((provider, index) => (
                    <li
                      key={provider.id}
                      className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3"
                    >
                      <span className="w-5 text-center font-display text-sm font-extrabold text-muted-foreground">
                        {index + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => setOpenId(provider.id)}
                        className="flex min-w-0 items-center gap-3 text-left"
                        aria-label={`Open ${provider.name}`}
                      >
                        <Monogram name={provider.name} />
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-medium">
                            {provider.name}
                          </span>
                          <span className="mt-1 flex flex-wrap items-center gap-1.5">
                            <StatusBadge status={connectionStatus(provider)} />
                            {provider.paused ? <Tag>Paused</Tag> : null}
                          </span>
                        </span>
                      </button>
                      <span className="flex gap-1">
                        <Button
                          size="icon-xs"
                          variant="ghost"
                          disabled={index === 0}
                          aria-label={`Move ${provider.name} up`}
                          onClick={() => move(index, -1)}
                        >
                          <ArrowUp />
                        </Button>
                        <Button
                          size="icon-xs"
                          variant="ghost"
                          disabled={index === providers.length - 1}
                          aria-label={`Move ${provider.name} down`}
                          onClick={() => move(index, 1)}
                        >
                          <ArrowDown />
                        </Button>
                      </span>
                    </li>
                  ))}
                </ol>
                <p className="border-t border-line px-4 py-3 text-xs text-muted-foreground">
                  Requests only ever go to providers that are verified live and not paused. The
                  others wait in line.
                </p>
              </>
            )}
          </Panel>

          <div className="grid content-start gap-4">
            <Panel title="Rules">
              <div className="grid gap-4">
                <Field label="Default model">
                  <Select
                    value={gateway.defaultModelId ?? "none"}
                    onValueChange={(value) =>
                      omni.setGateway({ defaultModelId: value === "none" ? null : value })
                    }
                  >
                    <SelectTrigger aria-label="Default model">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">
                        {models.length === 0 ? "No models discovered yet" : "Choose each time"}
                      </SelectItem>
                      {models.map((model) => (
                        <SelectItem key={model.id} value={model.id}>
                          {model.name} · {model.providerName}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Timeout (seconds)" htmlFor="gw-timeout">
                    <Input
                      id="gw-timeout"
                      inputMode="numeric"
                      value={String(gateway.timeoutSeconds)}
                      onChange={(event) =>
                        omni.setGateway({ timeoutSeconds: digits(event.target.value) })
                      }
                    />
                  </Field>
                  <Field label="Retries" htmlFor="gw-retries">
                    <Input
                      id="gw-retries"
                      inputMode="numeric"
                      value={String(gateway.retries)}
                      onChange={(event) => omni.setGateway({ retries: digits(event.target.value) })}
                    />
                  </Field>
                </div>
                <Field
                  label="Monthly spending cap (USD)"
                  htmlFor="gw-cap"
                  hint="Across all providers. Empty means no cap is set."
                >
                  <Input
                    id="gw-cap"
                    inputMode="numeric"
                    value={gateway.monthlyCapUsd === null ? "" : String(gateway.monthlyCapUsd)}
                    onChange={(event) =>
                      omni.setGateway({ monthlyCapUsd: digits(event.target.value) || null })
                    }
                    placeholder="No cap"
                  />
                </Field>
                <label className="flex items-center justify-between gap-3 text-sm">
                  <span>
                    <span className="flex items-center gap-1.5">
                      Automatic top-ups{" "}
                      <Lock className="size-3.5 text-muted-foreground" aria-hidden />
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      Always off: prepaid only. Nothing is charged without you.
                    </span>
                  </span>
                  <Switch checked={false} disabled aria-label="Automatic top-ups" />
                </label>
                <SessionNote />
              </div>
            </Panel>
            <Panel title="Needed to go live">
              <RequirementList requires={section.requires} compact />
            </Panel>
          </div>
        </div>
      </div>
      <ConnectionDetail connectionId={openId} onClose={() => setOpenId(null)} />
    </>
  );
}

/* ================= Credentials ================= */

const VAULT_RULES = [
  [
    "Typed once, on a secure form",
    "A key goes from that form straight to the server. It never passes through this interface.",
  ],
  [
    "Encrypted at rest",
    "The vault keeps the key encrypted. The interface only ever holds a reference name.",
  ],
  [
    "Used on the server only",
    "The gateway attaches the key to a request. Models, agents and plugins never see it.",
  ],
  [
    "Yours to replace or revoke",
    "Replacing or revoking takes effect at once and is written to the audit log.",
  ],
] as const;

export function Credentials({ section }: Props) {
  const connections = useCollection("connections").filter(
    (connection) => connection.authMethod !== "none",
  );
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <>
      <ScreenHeader section={section} />
      <div className="grid gap-4 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:p-8">
        <Panel
          title="Keys by connection"
          eyebrow={`${connections.filter((connection) => connection.credentialRef).length} of ${connections.length} stored`}
          bodyClassName="p-0"
        >
          {connections.length === 0 ? (
            <EmptyState
              icon={KeyRound}
              title="No connection needs a key yet"
              body="When you add a connection that signs in with a key, it is listed here with the state of its key."
              action={
                <SectionLink env="control" section="connections" className={connectLink}>
                  Add a connection
                </SectionLink>
              }
            />
          ) : (
            <ul className="divide-y divide-line">
              {connections.map((connection) => (
                <li
                  key={connection.id}
                  className="grid grid-cols-1 gap-3 px-4 py-3.5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"
                >
                  <button
                    type="button"
                    onClick={() => setOpenId(connection.id)}
                    className="flex min-w-0 items-center gap-3 text-left"
                    aria-label={`Open ${connection.name}`}
                  >
                    <Monogram name={connection.name} />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{connection.name}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {AUTH_LABELS[connection.authMethod]} ·{" "}
                        {connection.credentialRef ? (
                          <span className="font-mono">{connection.credentialRef}</span>
                        ) : (
                          "No key stored"
                        )}
                      </span>
                    </span>
                  </button>
                  <span className="flex flex-wrap gap-2">
                    {connection.credentialRef ? (
                      <>
                        <Button
                          size="xs"
                          variant="outline"
                          onClick={async () =>
                            explainUnavailable(
                              await services.connections.rotateCredential(connection.id),
                              "Key not replaced",
                            )
                          }
                        >
                          Replace
                        </Button>
                        <Button
                          size="xs"
                          variant="outline"
                          onClick={async () =>
                            explainUnavailable(
                              await services.connections.revokeCredential(connection.id),
                              "Key not revoked",
                            )
                          }
                        >
                          Revoke
                        </Button>
                      </>
                    ) : (
                      <Button
                        size="xs"
                        variant="outline"
                        onClick={async () =>
                          explainUnavailable(
                            await services.connections.storeCredential(connection.id),
                            "Key not saved",
                          )
                        }
                      >
                        Add key
                      </Button>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <div className="grid content-start gap-4">
          <Panel title="How the vault will work">
            <ol className="grid gap-3">
              {VAULT_RULES.map(([title, detail], index) => (
                <li key={title} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
                  <span className="font-display text-sm font-extrabold text-primary">
                    {index + 1}
                  </span>
                  <span>
                    <span className="block text-sm font-medium">{title}</span>
                    <span className="block text-xs text-muted-foreground">{detail}</span>
                  </span>
                </li>
              ))}
            </ol>
          </Panel>
          <Panel title="Needed to go live">
            <RequirementList requires={section.requires} compact />
          </Panel>
        </div>
      </div>
      <ConnectionDetail connectionId={openId} onClose={() => setOpenId(null)} />
    </>
  );
}
