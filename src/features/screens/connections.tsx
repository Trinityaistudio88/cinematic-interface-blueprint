import {
  ArrowRight,
  Check,
  ChevronRight,
  Cloud,
  HardDrive,
  Import,
  Lock,
  PlugZap,
  Plus,
  Server,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import {
  EmptyState,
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
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { ConnectionDetail } from "@/features/connections/connection-detail";
import { ScreenHeader } from "@/features/generic/screen-header";
import {
  type AuthMethod,
  CAPABILITIES,
  CAPABILITY_LABELS,
  type Capability,
  type Connection,
  connectionStatus,
} from "@/lib/contracts";
import {
  AUTH_LABELS,
  CONNECTOR_TEMPLATES,
  type ConnectorTemplate,
  fieldsForProtocol,
  getTemplate,
  PROTOCOL_META,
  type WizardField,
} from "@/lib/registry/connectors";
import type { Section } from "@/lib/registry/environments";
import { type ImportedServer, parseClaudeConfig } from "@/lib/skills/parse";
import { newId, omni, useCollection } from "@/lib/store/omni-store";
import { cn } from "@/lib/utils";

type Props = { section: Section };

/* ================= Universal connection wizard ================= */

/** Shown straight away; everything else sits under "More options" with sensible defaults. */
const BASIC_FIELDS: WizardField[] = [
  "name",
  "baseUrl",
  "command",
  "specUrl",
  "events",
  "authMethod",
  "credential",
];
const ADVANCED_FIELDS: WizardField[] = [
  "modelDiscovery",
  "toolDiscovery",
  "capabilities",
  "scopes",
  "timeout",
  "retry",
  "budget",
];

interface WizardForm {
  name: string;
  baseUrl: string;
  command: string;
  specUrl: string;
  events: string;
  authMethod: AuthMethod;
  discoverModels: boolean;
  discoverTools: boolean;
  capabilities: Capability[];
  scopes: string;
  timeoutSeconds: string;
  retries: string;
  budget: string;
}

function initialForm(template: ConnectorTemplate): WizardForm {
  return {
    name: template.name,
    baseUrl: template.baseUrl,
    command: "",
    specUrl: "",
    events: "",
    authMethod: template.authMethods[0] ?? "none",
    discoverModels: true,
    discoverTools: true,
    capabilities: template.capabilities,
    scopes: template.suggestedScopes.join("\n"),
    timeoutSeconds: "60",
    retries: "2",
    budget: "",
  };
}

function ConnectionWizard({
  template,
  onClose,
  onSaved,
}: {
  template: ConnectorTemplate | null;
  onClose: () => void;
  onSaved: (id: string) => void;
}) {
  const [form, setForm] = useState<WizardForm | null>(null);

  useEffect(() => {
    setForm(template ? initialForm(template) : null);
  }, [template]);

  if (!template || !form) return null;

  const fields = fieldsForProtocol(template.protocol);
  const has = (field: WizardField) => fields.includes(field);
  const patch = (next: Partial<WizardForm>) =>
    setForm((current) => (current ? { ...current, ...next } : current));
  const urlOk = !has("baseUrl") || /^https?:\/\/\S+$/.test(form.baseUrl.trim());
  const detailsOk =
    form.name.trim() !== "" &&
    urlOk &&
    (!has("command") || form.command.trim() !== "") &&
    (!has("specUrl") || form.specUrl.trim() !== "");
  const advanced = ADVANCED_FIELDS.filter(has);

  const save = () => {
    const budget = Number(form.budget);
    const notes = [
      has("command") ? `Command (never run automatically): ${form.command.trim()}` : "",
      has("specUrl") ? `Definition: ${form.specUrl.trim()}` : "",
      has("events") ? `Events: ${form.events.trim()}` : "",
    ]
      .filter(Boolean)
      .join("\n");
    const connection: Connection = {
      id: newId("conn"),
      name: form.name.trim(),
      templateId: template.id,
      protocol: template.protocol,
      baseUrl: has("baseUrl") ? form.baseUrl.trim() : template.baseUrl,
      authMethod: form.authMethod,
      credentialRef: null,
      requestedCapabilities: has("capabilities") ? form.capabilities : [],
      verifiedCapabilities: [],
      scopes: form.scopes
        .split("\n")
        .map((scope) => scope.trim())
        .filter(Boolean),
      timeoutMs: (Number(form.timeoutSeconds) || 60) * 1000,
      retries: Number(form.retries) || 0,
      monthlyBudgetUsd: has("budget") && budget > 0 ? budget : null,
      discoverModels: has("modelDiscovery") && form.discoverModels,
      discoverTools: has("toolDiscovery") && form.discoverTools,
      notes,
      origin: "session",
      verification: null,
      createdAt: new Date().toISOString(),
    };
    omni.add("connections", connection);
    toast("Saved as a draft", {
      description: "It is not connected yet. Next: add its key and run the checks.",
    });
    onClose();
    onSaved(connection.id);
  };

  const renderField = (field: WizardField) => {
    switch (field) {
      case "name":
        return (
          <Field key={field} label="Name" htmlFor="wiz-name">
            <Input
              id="wiz-name"
              value={form.name}
              onChange={(event) => patch({ name: event.target.value })}
            />
          </Field>
        );
      case "baseUrl":
        return (
          <Field
            key={field}
            label="Address"
            htmlFor="wiz-url"
            hint={template.baseUrlEditable ? "Starts with https://" : "Filled in for you."}
          >
            <Input
              id="wiz-url"
              value={form.baseUrl}
              readOnly={!template.baseUrlEditable}
              onChange={(event) => patch({ baseUrl: event.target.value })}
              placeholder="https://"
              className="font-mono text-sm"
              aria-invalid={!urlOk}
            />
          </Field>
        );
      case "command":
        return (
          <Field
            key={field}
            label="Command"
            htmlFor="wiz-command"
            hint="Saved as text only. It is never run automatically and needs the desktop companion."
          >
            <Textarea
              id="wiz-command"
              rows={2}
              value={form.command}
              onChange={(event) => patch({ command: event.target.value })}
              className="font-mono text-sm"
              placeholder="npx -y some-mcp-server"
            />
          </Field>
        );
      case "specUrl":
        return (
          <Field key={field} label="OpenAPI definition URL" htmlFor="wiz-spec">
            <Input
              id="wiz-spec"
              value={form.specUrl}
              onChange={(event) => patch({ specUrl: event.target.value })}
              placeholder="https://example.com/openapi.json"
              className="font-mono text-sm"
            />
          </Field>
        );
      case "events":
        return (
          <Field key={field} label="Events to receive" htmlFor="wiz-events" hint="One per line.">
            <Textarea
              id="wiz-events"
              rows={2}
              value={form.events}
              onChange={(event) => patch({ events: event.target.value })}
            />
          </Field>
        );
      case "authMethod":
        return template.authMethods.length < 2 ? null : (
          <Field key={field} label="How it signs in">
            <Select
              value={form.authMethod}
              onValueChange={(value) => patch({ authMethod: value as AuthMethod })}
            >
              <SelectTrigger aria-label="Authentication method">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {template.authMethods.map((method) => (
                  <SelectItem key={method} value={method}>
                    {AUTH_LABELS[method]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        );
      case "credential":
        return form.authMethod === "none" ? null : (
          <p
            key={field}
            className="flex gap-2 rounded-sm border border-line bg-background p-3 text-sm text-muted-foreground"
          >
            <Lock className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
            <span>
              Uses: {AUTH_LABELS[form.authMethod]}. There is deliberately no place to type a key
              here: keys go straight into the encrypted vault, never into this browser.
            </span>
          </p>
        );
      case "modelDiscovery":
        return (
          <label key={field} className="flex items-center justify-between gap-3 text-sm">
            <span>Discover models automatically</span>
            <Switch
              checked={form.discoverModels}
              onCheckedChange={(discoverModels) => patch({ discoverModels })}
            />
          </label>
        );
      case "toolDiscovery":
        return (
          <label key={field} className="flex items-center justify-between gap-3 text-sm">
            <span>Discover tools automatically</span>
            <Switch
              checked={form.discoverTools}
              onCheckedChange={(discoverTools) => patch({ discoverTools })}
            />
          </label>
        );
      case "capabilities":
        return (
          <fieldset key={field}>
            <legend className="mb-1.5 text-xs font-medium tracking-wide text-muted-foreground uppercase">
              Requested capabilities
            </legend>
            <ul className="grid grid-cols-2 gap-1.5">
              {CAPABILITIES.map((capability) => (
                <li key={capability}>
                  <label className="flex cursor-pointer items-center gap-2 text-sm">
                    <Checkbox
                      checked={form.capabilities.includes(capability)}
                      onCheckedChange={(checked) =>
                        patch({
                          capabilities: checked
                            ? [...form.capabilities, capability]
                            : form.capabilities.filter((item) => item !== capability),
                        })
                      }
                    />
                    {CAPABILITY_LABELS[capability]}
                  </label>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-muted-foreground">
              Requested is what you expect. Each is marked verified only after a real check.
            </p>
          </fieldset>
        );
      case "scopes":
        return (
          <Field
            key={field}
            label="Permissions"
            htmlFor="wiz-scopes"
            hint="One per line. Ask for as little as the job needs."
          >
            <Textarea
              id="wiz-scopes"
              rows={3}
              value={form.scopes}
              onChange={(event) => patch({ scopes: event.target.value })}
            />
          </Field>
        );
      case "timeout":
        return (
          <Field key={field} label="Timeout (seconds)" htmlFor="wiz-timeout">
            <Input
              id="wiz-timeout"
              inputMode="numeric"
              value={form.timeoutSeconds}
              onChange={(event) => patch({ timeoutSeconds: event.target.value.replace(/\D/g, "") })}
              className="w-28"
            />
          </Field>
        );
      case "retry":
        return (
          <Field key={field} label="Retries" htmlFor="wiz-retries">
            <Input
              id="wiz-retries"
              inputMode="numeric"
              value={form.retries}
              onChange={(event) => patch({ retries: event.target.value.replace(/\D/g, "") })}
              className="w-28"
            />
          </Field>
        );
      case "budget":
        return (
          <Field
            key={field}
            label="Monthly budget (USD)"
            htmlFor="wiz-budget"
            hint="Leave empty for no limit."
          >
            <Input
              id="wiz-budget"
              inputMode="decimal"
              value={form.budget}
              onChange={(event) => patch({ budget: event.target.value.replace(/[^\d.]/g, "") })}
              className="w-28"
            />
          </Field>
        );
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="headline text-2xl">Connect {template.name}</DialogTitle>
          <DialogDescription>{template.summary}</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4">
          {BASIC_FIELDS.filter(has).map(renderField)}
          {advanced.length > 0 ? (
            <details className="group rounded-sm border border-line">
              <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2.5 text-sm font-medium">
                <ChevronRight
                  className="size-4 text-muted-foreground transition-transform group-open:rotate-90"
                  aria-hidden
                />
                More options
                <span className="ml-auto text-xs font-normal text-muted-foreground">
                  Good defaults are already set
                </span>
              </summary>
              <div className="grid gap-4 border-t border-line p-3">{advanced.map(renderField)}</div>
            </details>
          ) : null}
        </div>
        <div className="flex items-center justify-between gap-2 border-t border-line pt-4">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button disabled={!detailsOk} onClick={save}>
            <Check /> Save connection
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ================= Saved connections ================= */

function SavedConnections({
  connections,
  empty,
  onOpen,
}: {
  connections: Connection[];
  empty: string;
  onOpen: (id: string) => void;
}) {
  if (connections.length === 0) return <p className="p-4 text-sm text-muted-foreground">{empty}</p>;
  return (
    <ul className="divide-y divide-line">
      {connections.map((connection) => (
        <li key={connection.id}>
          <button
            type="button"
            onClick={() => onOpen(connection.id)}
            aria-label={`Open ${connection.name}`}
            className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-accent/50"
          >
            <span className="flex min-w-0 items-center gap-3">
              <Monogram name={connection.name} />
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium">{connection.name}</span>
                <span className="block truncate font-mono text-xs text-muted-foreground">
                  {connection.baseUrl || PROTOCOL_META[connection.protocol].label}
                </span>
              </span>
            </span>
            <span className="flex items-center gap-2">
              {connection.paused ? <Tag>Paused</Tag> : null}
              <StatusBadge status={connectionStatus(connection)} />
              <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/* ================= Connections marketplace ================= */

const POPULAR = "Popular";

export function Connections({ section }: Props) {
  const connections = useCollection("connections");
  const [template, setTemplate] = useState<ConnectorTemplate | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<string>(POPULAR);
  const filters = [POPULAR, ...new Set(CONNECTOR_TEMPLATES.map((item) => item.category))];
  const search = query.trim().toLowerCase();
  const items = CONNECTOR_TEMPLATES.filter((item) =>
    search
      ? `${item.name} ${item.summary} ${item.category}`.toLowerCase().includes(search)
      : filter === POPULAR
        ? item.popular
        : item.category === filter,
  );

  return (
    <>
      <ScreenHeader
        section={section}
        actions={
          <Button onClick={() => setTemplate(getTemplate("rest") ?? null)}>
            <Plus /> Custom API
          </Button>
        }
      />
      <div className="grid gap-6 p-4 sm:p-6 lg:p-8">
        <Panel title="Your connections" eyebrow={`${connections.length} saved`} bodyClassName="p-0">
          <SavedConnections
            connections={connections}
            onOpen={setOpenId}
            empty="Nothing is connected yet. Pick a service below — it takes one step."
          />
        </Panel>

        <section aria-label="Add a connection" className="grid gap-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <h2 className="headline text-2xl">Add a connection</h2>
            <Input
              aria-label="Search services"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search services"
              className="sm:max-w-xs"
            />
          </div>
          <ul className="flex flex-wrap gap-1.5" aria-label="Categories">
            {filters.map((name) => (
              <li key={name}>
                <button
                  type="button"
                  aria-pressed={!search && filter === name}
                  onClick={() => {
                    setFilter(name);
                    setQuery("");
                  }}
                  className={cn(
                    "h-8 rounded-sm border px-3 text-sm transition-colors",
                    !search && filter === name
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-line text-muted-foreground hover:border-line-strong hover:text-foreground",
                  )}
                >
                  {name}
                </button>
              </li>
            ))}
          </ul>
          {items.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No service matches “{query}”. Use Custom API to connect anything by hand.
            </p>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {items.map((item) => (
                <li
                  key={item.id}
                  className="rounded-md border border-line bg-surface transition-colors hover:border-line-strong"
                >
                  <button
                    type="button"
                    onClick={() => setTemplate(item)}
                    className="group flex h-full w-full items-start gap-3 p-4 text-left transition-colors hover:bg-accent/50"
                  >
                    <Monogram name={item.name} active={item.id === "relaymodels"} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2 text-sm font-semibold">
                        {item.name}
                        {item.local || !PROTOCOL_META[item.protocol].cloud ? (
                          <Tag>Local</Tag>
                        ) : null}
                      </span>
                      <span className="mt-0.5 block text-sm text-muted-foreground">
                        {item.summary}
                      </span>
                    </span>
                    <ArrowRight
                      className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                      aria-hidden
                    />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <details className="group rounded-md border border-line bg-surface">
          <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 text-sm font-semibold">
            <ChevronRight
              className="size-4 text-muted-foreground transition-transform group-open:rotate-90"
              aria-hidden
            />
            What is still needed before connections go live
          </summary>
          <div className="border-t border-line p-4">
            <RequirementList requires={section.requires} />
          </div>
        </details>
      </div>
      <ConnectionWizard template={template} onClose={() => setTemplate(null)} onSaved={setOpenId} />
      <ConnectionDetail connectionId={openId} onClose={() => setOpenId(null)} />
    </>
  );
}

/* ================= MCP servers ================= */

export function McpServers({ section }: Props) {
  const servers = useCollection("connections").filter(
    (connection) => connection.protocol === "mcp-remote" || connection.protocol === "mcp-stdio",
  );
  const [template, setTemplate] = useState<ConnectorTemplate | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  return (
    <>
      <ScreenHeader
        section={section}
        actions={
          <>
            <Button onClick={() => setTemplate(getTemplate("mcp-remote") ?? null)}>
              <Cloud /> Add remote server
            </Button>
            <Button variant="outline" onClick={() => setTemplate(getTemplate("mcp-stdio") ?? null)}>
              <HardDrive /> Add local server
            </Button>
          </>
        }
      />
      <div className="grid gap-4 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:p-8">
        <Panel title="Servers" eyebrow={`${servers.length} saved`} bodyClassName="p-0">
          {servers.length === 0 ? (
            <EmptyState
              icon={Server}
              title="No MCP servers"
              body="Remote servers work from the cloud. Local servers run on your computer through the desktop companion and are never started automatically."
              action={
                <SectionLink
                  env="control"
                  section="import"
                  className="inline-flex h-9 items-center gap-2 rounded-sm border border-line px-3 text-sm hover:bg-accent"
                >
                  <Import className="size-4" aria-hidden /> Import from Claude
                </SectionLink>
              }
            />
          ) : (
            <SavedConnections connections={servers} onOpen={setOpenId} empty="" />
          )}
        </Panel>
        <div className="grid content-start gap-4">
          <Panel title="What servers add">
            <dl className="grid gap-3 text-sm">
              {[
                ["Tools", "Actions an agent can take."],
                ["Resources", "Files and data it can read."],
                ["Prompts", "Ready-made instructions."],
              ].map(([term, detail]) => (
                <div key={term} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3">
                  <dt className="font-medium">{term}</dt>
                  <dd className="col-start-1 row-start-2 text-xs text-muted-foreground">
                    {detail}
                  </dd>
                  <dd className="col-start-2 row-start-1 row-span-2 text-xs text-muted-foreground">
                    None discovered
                  </dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 text-xs text-muted-foreground">
              Each is listed after a real discovery, and every tool can then be switched on or off.
            </p>
          </Panel>
          <Panel title="Needed to go live">
            <RequirementList requires={section.requires} compact />
          </Panel>
        </div>
      </div>
      <ConnectionWizard template={template} onClose={() => setTemplate(null)} onSaved={setOpenId} />
      <ConnectionDetail connectionId={openId} onClose={() => setOpenId(null)} />
    </>
  );
}

/* ================= Claude configuration import ================= */

const SAMPLE = `{
  "mcpServers": {
    "filesystem": { "command": "npx", "args": ["-y", "@modelcontextprotocol/server-filesystem", "/Users/me/Documents"] },
    "linear": { "url": "https://mcp.linear.app/mcp" }
  }
}`;

export function ConfigImport({ section }: Props) {
  const [text, setText] = useState("");
  const [servers, setServers] = useState<ImportedServer[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const inspect = () => {
    try {
      setServers(parseClaudeConfig(text));
      setError(null);
    } catch (cause) {
      setServers(null);
      setError(
        cause instanceof SyntaxError
          ? "This is not valid JSON. Paste the whole configuration file."
          : cause instanceof Error
            ? cause.message
            : "The configuration could not be read.",
      );
    }
  };

  const saveAll = () => {
    if (!servers) return;
    for (const server of servers) {
      const remote = server.kind === "remote";
      omni.add("connections", {
        id: newId("conn"),
        name: server.name,
        templateId: remote ? "mcp-remote" : "mcp-stdio",
        protocol: remote ? "mcp-remote" : "mcp-stdio",
        baseUrl: remote ? server.target : "",
        authMethod: "none",
        credentialRef: null,
        requestedCapabilities: [],
        verifiedCapabilities: [],
        scopes: [],
        timeoutMs: 60000,
        retries: 2,
        monthlyBudgetUsd: null,
        discoverModels: false,
        discoverTools: true,
        notes: remote
          ? ""
          : `Command (never run automatically): ${[server.target, ...server.args].join(" ")}`,
        origin: "session",
        verification: null,
        createdAt: new Date().toISOString(),
      });
    }
    toast(`${servers.length} server${servers.length === 1 ? "" : "s"} saved as drafts`, {
      description: "Nothing was started or contacted.",
    });
    setServers(null);
    setText("");
  };

  return (
    <>
      <ScreenHeader section={section} />
      <div className="grid gap-4 p-4 sm:p-6 lg:grid-cols-2 lg:p-8">
        <Panel title="Paste your configuration" eyebrow="claude_desktop_config.json or .mcp.json">
          <label htmlFor="config-text" className="sr-only">
            Configuration JSON
          </label>
          <Textarea
            id="config-text"
            rows={14}
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder={SAMPLE}
            className="font-mono text-xs"
            spellCheck={false}
          />
          {error ? (
            <p role="alert" className="mt-2 text-sm text-destructive">
              {error}
            </p>
          ) : null}
          <div className="mt-3 flex flex-wrap gap-2">
            <Button disabled={!text.trim()} onClick={inspect}>
              <Import /> Inspect
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                setText(SAMPLE);
                setServers(null);
                setError(null);
              }}
            >
              Use an example
            </Button>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            Read in your browser only. Values of environment variables are discarded immediately and
            never displayed or saved.
          </p>
        </Panel>

        <Panel
          title="What was found"
          bodyClassName="p-0"
          action={
            servers && servers.length > 0 ? (
              <Button size="sm" onClick={saveAll}>
                <Check /> Save as drafts
              </Button>
            ) : undefined
          }
        >
          {!servers ? (
            <EmptyState
              icon={PlugZap}
              title="Nothing inspected yet"
              body="Paste a configuration and choose Inspect. Each server is listed with where it can run. Commands are shown as text and never run."
            />
          ) : servers.length === 0 ? (
            <EmptyState
              icon={PlugZap}
              title="No servers in this file"
              body="The configuration has an empty mcpServers section."
            />
          ) : (
            <ul className="divide-y divide-line">
              {servers.map((server) => (
                <li key={server.name} className="px-4 py-3.5">
                  <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                    {server.name}
                    <Tag
                      className={
                        server.kind === "remote"
                          ? "border-success/50 text-success"
                          : "border-warning/50 text-warning"
                      }
                    >
                      {server.kind === "remote"
                        ? "Works from the cloud"
                        : "Local only · needs desktop companion"}
                    </Tag>
                  </p>
                  <p className="mt-1.5 font-mono text-xs break-all text-muted-foreground">
                    {[server.target, ...server.args].join(" ")}
                  </p>
                  {server.envNames.length > 0 ? (
                    <p className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                      <Lock className="size-3" aria-hidden /> Needs credentials:
                      {server.envNames.map((name) => (
                        <Tag key={name} className="font-mono">
                          {name}
                        </Tag>
                      ))}
                      <span>(values hidden)</span>
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
          {servers && servers.length > 0 ? (
            <div className="border-t border-line px-4 py-3">
              <SessionNote>
                Drafts appear under MCP servers. Credentials are entered later, in the vault.
              </SessionNote>
            </div>
          ) : null}
        </Panel>
      </div>
    </>
  );
}
