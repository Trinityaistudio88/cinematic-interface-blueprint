import { Check, Circle, KeyRound, Play, Trash2 } from "lucide-react";
import { useState } from "react";

import { explainUnavailable, Monogram, StatusBadge, Tag } from "@/components/omni/primitives";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { services } from "@/lib/api/client";
import {
  CAPABILITY_LABELS,
  type Capability,
  type Connection,
  connectionStatus,
} from "@/lib/contracts";
import { AUTH_LABELS, getTemplate, PROTOCOL_META } from "@/lib/registry/connectors";
import {
  capabilityTier,
  type CheckDef,
  checksFor,
  isAiConnection,
  MCP_PROTOCOLS,
  TIER_LABELS,
} from "@/lib/registry/gateway";
import { omni, useCollection } from "@/lib/store/omni-store";
import { cn } from "@/lib/utils";

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-line pt-4">
      <h3 className="eyebrow mb-3">{title}</h3>
      {children}
    </section>
  );
}

function CredentialStep({ connection }: { connection: Connection }) {
  const method = connection.authMethod;
  if (method === "none")
    return <p className="text-sm text-muted-foreground">This connection needs no key.</p>;
  const stored = Boolean(connection.credentialRef);
  const act = async () => {
    if (method === "oauth")
      return explainUnavailable(
        await services.connections.startOAuth(connection),
        "Sign-in not started",
      );
    if (method === "pairing-code") {
      return explainUnavailable(
        await services.sessions.pair(
          connection.templateId === "mobile-companion" ? "phone" : "computer",
        ),
        "Device not paired",
      );
    }
    return explainUnavailable(
      await services.connections.storeCredential(connection.id),
      "Key not saved",
    );
  };
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
      <div className="min-w-0">
        <p className="flex items-center gap-2 text-sm font-medium">
          <KeyRound className="size-4 text-primary" aria-hidden /> {AUTH_LABELS[method]}
        </p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {stored
            ? `Held in the vault as ${connection.credentialRef}. The key itself is never shown.`
            : "Nothing is stored. Keys go straight into the encrypted vault and never into this browser."}
        </p>
      </div>
      <Button size="sm" variant="outline" onClick={act}>
        {method === "oauth"
          ? "Sign in"
          : method === "pairing-code"
            ? "Pair"
            : stored
              ? "Replace key"
              : "Add key"}
      </Button>
    </div>
  );
}

/** Everything about one connection: key, verification checks, evidence per capability, controls. */
export function ConnectionDetail({
  connectionId,
  onClose,
}: {
  connectionId: string | null;
  onClose: () => void;
}) {
  const connections = useCollection("connections");
  const models = useCollection("models");
  const projects = useCollection("projects");
  const [notes, setNotes] = useState<Record<string, string>>({});
  const connection = connections.find((item) => item.id === connectionId);

  if (!connection) return null;

  const template = getTemplate(connection.templateId);
  const claimed = template?.capabilities ?? [];
  const capabilities = [
    ...new Set<Capability>([
      ...claimed,
      ...connection.requestedCapabilities,
      ...connection.verifiedCapabilities,
    ]),
  ];
  const checks = checksFor(connection);
  const discovered = models.filter((model) => model.connectionId === connection.id);
  const assigned = connection.assignedProjects ?? [];
  const noteKey = (check: CheckDef) => `${connection.id}:${check.id}`;

  const run = async (check: CheckDef) => {
    const result = await services.connections.runCheck(connection, check.id);
    if (result.ok) {
      omni.patch("connections", connection.id, {
        checks: { ...connection.checks, [check.id]: result.data },
      });
    } else {
      setNotes((current) => ({ ...current, [noteKey(check)]: result.message }));
    }
  };
  const runAll = async () => {
    for (const check of checks) await run(check);
    explainUnavailable(await services.connections.test(connection), "Connection not verified");
  };

  return (
    <Sheet open onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-full gap-0 overflow-y-auto p-0 sm:max-w-lg">
        <div className="grid gap-5 p-5">
          <header className="flex items-start gap-3 pr-8">
            <Monogram name={connection.name} />
            <div className="min-w-0 flex-1">
              <SheetTitle className="headline truncate text-2xl">{connection.name}</SheetTitle>
              <SheetDescription className="mt-0.5 truncate font-mono text-xs">
                {connection.baseUrl || PROTOCOL_META[connection.protocol].label}
              </SheetDescription>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <StatusBadge status={connectionStatus(connection)} />
                {connection.paused ? <Tag>Paused</Tag> : null}
                {template?.local || !PROTOCOL_META[connection.protocol].cloud ? (
                  <Tag>Local</Tag>
                ) : null}
              </div>
            </div>
          </header>

          <Block title="1 · Key">
            <CredentialStep connection={connection} />
          </Block>

          <Block title="2 · Verify">
            <ul className="grid gap-2.5">
              {checks.map((check) => {
                const result = connection.checks?.[check.id];
                const note = notes[noteKey(check)];
                return (
                  <li
                    key={check.id}
                    className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3"
                  >
                    {result?.ok ? (
                      <Check className="mt-0.5 size-4 text-success" aria-hidden />
                    ) : (
                      <Circle
                        className={cn(
                          "mt-0.5 size-4",
                          result ? "text-destructive" : "text-line-strong",
                        )}
                        aria-hidden
                      />
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-medium">{check.label}</p>
                      <p className="text-xs text-muted-foreground">
                        {result ? result.detail : check.detail}
                      </p>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {result ? (result.ok ? "Passed" : "Failed") : note ? "Not run" : ""}
                    </span>
                  </li>
                );
              })}
            </ul>
            {checks.some((check) => notes[noteKey(check)]) ? (
              <p
                role="status"
                className="mt-3 rounded-sm border border-line bg-background p-3 text-xs text-muted-foreground"
              >
                No check was run.{" "}
                {notes[noteKey(checks[0] ?? { id: "", label: "", detail: "", for: "all" })]}
              </p>
            ) : null}
            <Button className="mt-4" size="sm" onClick={runAll}>
              <Play /> Run checks
            </Button>
          </Block>

          {capabilities.length > 0 ? (
            <Block title="What it can do">
              <ul className="grid gap-1.5">
                {capabilities.map((capability) => {
                  const tier = capabilityTier(connection, claimed, capability);
                  return (
                    <li
                      key={capability}
                      className="flex items-center justify-between gap-3 text-sm"
                    >
                      <span>{CAPABILITY_LABELS[capability]}</span>
                      <Tag className={tier === "verified" ? "border-success/50 text-success" : ""}>
                        {tier ? TIER_LABELS[tier] : "Unknown"}
                      </Tag>
                    </li>
                  );
                })}
              </ul>
              <p className="mt-3 text-xs text-muted-foreground">
                Evidence grows in this order: provider claims, requested, detected, tested,
                verified. Nothing is marked verified without a real check.
              </p>
            </Block>
          ) : null}

          {isAiConnection(connection) || MCP_PROTOCOLS.includes(connection.protocol) ? (
            <Block title={isAiConnection(connection) ? "Models" : "Tools and resources"}>
              {discovered.length > 0 ? (
                <ul className="flex flex-wrap gap-1.5">
                  {discovered.map((model) => (
                    <li key={model.id}>
                      <Tag>{model.name}</Tag>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">
                  None discovered yet. They are listed here after a real discovery.
                </p>
              )}
            </Block>
          ) : null}

          <Block title="Used by projects">
            <ul className="grid gap-2">
              {projects.map((project) => (
                <li key={project.id}>
                  <label className="flex cursor-pointer items-center gap-2 text-sm">
                    <Checkbox
                      checked={assigned.includes(project.id)}
                      onCheckedChange={(checked) =>
                        omni.patch("connections", connection.id, {
                          assignedProjects: checked
                            ? [...assigned, project.id]
                            : assigned.filter((id) => id !== project.id),
                        })
                      }
                    />
                    {project.name}
                  </label>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-muted-foreground">
              Leave all unticked to allow every project.
            </p>
          </Block>

          <Block title="Control">
            <label className="flex items-center justify-between gap-3 text-sm">
              <span>
                Pause this connection
                <span className="block text-xs text-muted-foreground">
                  Nothing is sent to it while paused.
                </span>
              </span>
              <Switch
                checked={Boolean(connection.paused)}
                onCheckedChange={(paused) => omni.patch("connections", connection.id, { paused })}
                aria-label="Pause this connection"
              />
            </label>
            {connection.origin === "session" ? (
              <Button
                className="mt-4"
                variant="outline"
                size="sm"
                onClick={() => {
                  omni.remove("connections", connection.id);
                  onClose();
                }}
              >
                <Trash2 /> Remove connection
              </Button>
            ) : null}
          </Block>
        </div>
      </SheetContent>
    </Sheet>
  );
}
