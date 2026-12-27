import { ArrowLeft, ArrowRight, Check, Cloud, HardDrive, Import, Lock, PlugZap, Plus, Server, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { EmptyState, explainUnavailable, Field, Monogram, Panel, RequirementList, SessionNote, StatusBadge, Tag } from "@/components/omni/primitives";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { ScreenHeader } from "@/features/generic/screen-header";
import { services } from "@/lib/api/client";
import { type AuthMethod, CAPABILITIES, CAPABILITY_LABELS, type Capability, type Connection, connectionStatus } from "@/lib/contracts";
import { AUTH_LABELS, CONNECTOR_TEMPLATES, type ConnectorTemplate, fieldsForProtocol, getTemplate, PROTOCOL_META, type WizardField } from "@/lib/registry/connectors";
import type { Section } from "@/lib/registry/environments";
import { type ImportedServer, parseClaudeConfig } from "@/lib/skills/parse";
import { newId, omni, useCollection } from "@/lib/store/omni-store";
import { cn } from "@/lib/utils";

type Props = { section: Section };

/* ================= Universal connection wizard ================= */

const STEP_FIELDS: WizardField[][] = [
  ["name", "baseUrl", "command", "specUrl", "events", "authMethod", "credential"],
  ["modelDiscovery", "toolDiscovery", "capabilities", "scopes", "timeout", "retry", "budget"],
];
const STEP_LABELS = ["Details", "Permissions and limits", "Review"];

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

function ConnectionWizard({ template, onClose }: { template: ConnectorTemplate | null; onClose: () => void }) {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<WizardForm | null>(null);

  useEffect(() => {
    setStep(0);
    setForm(template ? initialForm(template) : null);
  }, [template]);

  if (!template || !form) return null;

  const fields = fieldsForProtocol(template.protocol);
  const has = (field: WizardField) => fields.includes(field);
  const patch = (next: Partial<WizardForm>) => setForm((current) => (current ? { ...current, ...next } : current));
  const stepFields = (index: number) => (STEP_FIELDS[index] ?? []).filter(has);
  const urlOk = !has("baseUrl") || /^https?:\/\/\S+$/.test(form.baseUrl.trim());
  const detailsOk = form.name.trim() !== "" && urlOk && (!has("command") || form.command.trim() !== "") && (!has("specUrl") || form.specUrl.trim() !== "");

  const save = () => {
    const budget = Number(form.budget);
    const notes = [has("command") ? `Command (never run automatically): ${form.command.trim()}` : "", has("specUrl") ? `Definition: ${form.specUrl.trim()}` : "", has("events") ? `Events: ${form.events.trim()}` : ""].filter(Boolean).join("\n");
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
      scopes: form.scopes.split("\n").map((scope) => scope.trim()).filter(Boolean),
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
    toast("Connection saved as a draft", { description: "It is not connected yet. It can be verified once the credential vault and connection gateway exist." });
    onClose();
  };

  const renderField = (field: WizardField) => {
    switch (field) {
      case "name":
        return <Field key={field} label="Connection name" htmlFor="wiz-name"><Input id="wiz-name" value={form.name} onChange={(event) => patch({ name: event.target.value })} /></Field>;
      case "baseUrl":
        return (
          <Field key={field} label="Base URL" htmlFor="wiz-url" hint={template.baseUrlEditable ? "The address of the API, starting with https://" : "Set by the provider template."}>
            <Input id="wiz-url" value={form.baseUrl} readOnly={!template.baseUrlEditable} onChange={(event) => patch({ baseUrl: event.target.value })} placeholder="https://" className="font-mono text-sm" aria-invalid={!urlOk} />
          </Field>
        );
      case "command":
        return <Field key={field} label="Command" htmlFor="wiz-command" hint="Saved as text only. It is never run automatically and needs the desktop companion."><Textarea id="wiz-command" rows={2} value={form.command} onChange={(event) => patch({ command: event.target.value })} className="font-mono text-sm" placeholder="npx -y some-mcp-server" /></Field>;
      case "specUrl":
        return <Field key={field} label="OpenAPI definition URL" htmlFor="wiz-spec"><Input id="wiz-spec" value={form.specUrl} onChange={(event) => patch({ specUrl: event.target.value })} placeholder="https://example.com/openapi.json" className="font-mono text-sm" /></Field>;
      case "events":
        return <Field key={field} label="Events to receive" htmlFor="wiz-events" hint="One per line."><Textarea id="wiz-events" rows={2} value={form.events} onChange={(event) => patch({ events: event.target.value })} /></Field>;
      case "authMethod":
        return (
          <Field key={field} label="Authentication">
            <Select value={form.authMethod} onValueChange={(value) => patch({ authMethod: value as AuthMethod })}>
              <SelectTrigger aria-label="Authentication method"><SelectValue /></SelectTrigger>
              <SelectContent>{template.authMethods.map((method) => <SelectItem key={method} value={method}>{AUTH_LABELS[method]}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
        );
      case "credential":
        return form.authMethod === "none" ? null : (
          <div key={field} className="rounded-sm border border-line bg-background p-3">
            <p className="flex items-center gap-2 text-sm font-medium"><Lock className="size-4 text-primary" aria-hidden /> {AUTH_LABELS[form.authMethod]}</p>
            <p className="mt-1 text-sm text-muted-foreground">There is deliberately no field to type a key here. Keys go straight into the encrypted vault, which does not exist yet, and are never kept in the browser.</p>
          </div>
        );
      case "modelDiscovery":
        return <label key={field} className="flex items-center justify-between gap-3 text-sm"><span>Discover models automatically</span><Switch checked={form.discoverModels} onCheckedChange={(discoverModels) => patch({ discoverModels })} /></label>;
      case "toolDiscovery":
        return <label key={field} className="flex items-center justify-between gap-3 text-sm"><span>Discover tools automatically</span><Switch checked={form.discoverTools} onCheckedChange={(discoverTools) => patch({ discoverTools })} /></label>;
      case "capabilities":
        return (
          <fieldset key={field}>
            <legend className="mb-1.5 text-xs font-medium tracking-wide text-muted-foreground uppercase">Requested capabilities</legend>
            <ul className="grid grid-cols-2 gap-1.5">
              {CAPABILITIES.map((capability) => (
                <li key={capability}>
                  <label className="flex cursor-pointer items-center gap-2 text-sm">
                    <Checkbox checked={form.capabilities.includes(capability)} onCheckedChange={(checked) => patch({ capabilities: checked ? [...form.capabilities, capability] : form.capabilities.filter((item) => item !== capability) })} />
                    {CAPABILITY_LABELS[capability]}
                  </label>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-muted-foreground">Requested is what you expect. Each is marked verified only after a real check.</p>
          </fieldset>
        );
      case "scopes":
        return <Field key={field} label="Permission scopes" htmlFor="wiz-scopes" hint="One per line. Ask for as little as the job needs."><Textarea id="wiz-scopes" rows={3} value={form.scopes} onChange={(event) => patch({ scopes: event.target.value })} /></Field>;
      case "timeout":
        return <Field key={field} label="Timeout (seconds)" htmlFor="wiz-timeout"><Input id="wiz-timeout" inputMode="numeric" value={form.timeoutSeconds} onChange={(event) => patch({ timeoutSeconds: event.target.value.replace(/\D/g, "") })} className="w-28" /></Field>;
      case "retry":
        return <Field key={field} label="Retries" htmlFor="wiz-retries"><Input id="wiz-retries" inputMode="numeric" value={form.retries} onChange={(event) => patch({ retries: event.target.value.replace(/\D/g, "") })} className="w-28" /></Field>;
      case "budget":
        return <Field key={field} label="Monthly budget (USD)" htmlFor="wiz-budget" hint="Leave empty for no limit."><Input id="wiz-budget" inputMode="decimal" value={form.budget} onChange={(event) => patch({ budget: event.target.value.replace(/[^\d.]/g, "") })} className="w-28" /></Field>;
    }
  };

  const review: Array<[string, string]> = [
    ["Name", form.name],
    ["Type", PROTOCOL_META[template.protocol].label],
    ...(has("baseUrl") ? ([["Base URL", form.baseUrl]] as Array<[string, string]>) : []),
    ...(has("authMethod") ? ([["Authentication", AUTH_LABELS[form.authMethod]]] as Array<[string, string]>) : []),
    ...(has("capabilities") ? ([["Requested", form.capabilities.map((item) => CAPABILITY_LABELS[item]).join(", ") || "None"]] as Array<[string, string]>) : []),
    ...(has("scopes") ? ([["Scopes", form.scopes.split("\n").filter(Boolean).join(", ") || "None"]] as Array<[string, string]>) : []),
    ...(has("budget") ? ([["Budget", form.budget ? `$${form.budget} / month` : "No limit"]] as Array<[string, string]>) : []),
  ];

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <p className="eyebrow">Step {step + 1} of 3 · {STEP_LABELS[step]}</p>
          <DialogTitle className="headline text-2xl">Connect {template.name}</DialogTitle>
          <DialogDescription>{PROTOCOL_META[template.protocol].label}. {template.summary}</DialogDescription>
        </DialogHeader>
        <ol className="flex gap-1" aria-hidden>
          {STEP_LABELS.map((label, index) => <li key={label} className={cn("h-0.5 flex-1", index <= step ? "bg-primary" : "bg-line-strong")} />)}
        </ol>
        <div className="grid gap-4">
          {step < 2 ? (
            stepFields(step).length > 0 ? stepFields(step).map(renderField) : <p className="text-sm text-muted-foreground">This connection type has nothing to set here.</p>
          ) : (
            <>
              <dl className="grid gap-2 text-sm">
                {review.map(([label, value]) => (
                  <div key={label} className="grid grid-cols-[7rem_minmax(0,1fr)] gap-3">
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd className="min-w-0 break-words">{value}</dd>
                  </div>
                ))}
              </dl>
              <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
                <Button variant="outline" size="sm" onClick={async () => explainUnavailable(await services.connections.test({ ...({} as Connection), name: form.name }), "Connection not tested")}>Test connection</Button>
                <StatusBadge status="integration-pending" />
              </div>
              <p className="text-sm text-muted-foreground">Saving keeps these details as a draft. Nothing is contacted and nothing is marked as connected.</p>
            </>
          )}
        </div>
        <div className="flex items-center justify-between gap-2 border-t border-line pt-4">
          <Button variant="ghost" onClick={() => (step === 0 ? onClose() : setStep((current) => current - 1))}><ArrowLeft /> {step === 0 ? "Cancel" : "Back"}</Button>
          {step < 2 ? (
            <Button disabled={!detailsOk} onClick={() => setStep((current) => current + 1)}>Continue <ArrowRight /></Button>
          ) : (
            <Button onClick={save}><Check /> Save draft</Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ================= Saved connections ================= */

function SavedConnections({ connections, empty }: { connections: Connection[]; empty: string }) {
  if (connections.length === 0) return <p className="p-4 text-sm text-muted-foreground">{empty}</p>;
  return (
    <ul className="divide-y divide-line">
      {connections.map((connection) => (
        <li key={connection.id} className="grid grid-cols-1 gap-3 px-4 py-3.5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
          <div className="flex min-w-0 items-center gap-3">
            <Monogram name={connection.name} />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{connection.name}</p>
              <p className="truncate font-mono text-xs text-muted-foreground">{connection.baseUrl || PROTOCOL_META[connection.protocol].label}</p>
              {connection.notes ? <p className="mt-0.5 truncate font-mono text-xs text-muted-foreground">{connection.notes.split("\n")[0]}</p> : null}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={connectionStatus(connection)} />
            <Button size="xs" variant="outline" onClick={async () => explainUnavailable(await services.connections.test(connection), "Connection not tested")}>Test</Button>
            {connection.discoverModels ? <Button size="xs" variant="outline" onClick={async () => explainUnavailable(await services.connections.discoverModels(connection), "Models not discovered")}>Discover models</Button> : null}
            {connection.origin === "session" ? (
              <Button size="icon-xs" variant="ghost" aria-label={`Remove ${connection.name}`} onClick={() => omni.remove("connections", connection.id)}><Trash2 /></Button>
            ) : null}
          </div>
        </li>
      ))}
    </ul>
  );
}

/* ================= Connections marketplace ================= */

export function Connections({ section }: Props) {
  const connections = useCollection("connections");
  const [template, setTemplate] = useState<ConnectorTemplate | null>(null);
  const [query, setQuery] = useState("");
  const categories = [...new Set(CONNECTOR_TEMPLATES.map((item) => item.category))];
  const matches = (item: ConnectorTemplate) => `${item.name} ${item.summary} ${item.category}`.toLowerCase().includes(query.toLowerCase());

  return (
    <>
      <ScreenHeader section={section} actions={<Button onClick={() => setTemplate(getTemplate("rest") ?? null)}><Plus /> Custom API</Button>} />
      <div className="grid gap-4 p-4 sm:p-6 lg:p-8">
        <Panel title="Your connections" eyebrow={`${connections.length} saved`} bodyClassName="p-0">
          <SavedConnections connections={connections} empty="Nothing is connected yet. Pick a provider below to begin." />
        </Panel>

        <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow">Marketplace</p>
            <h2 className="headline mt-1 text-2xl">Connect anything</h2>
          </div>
          <Input aria-label="Search providers" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search providers" className="sm:max-w-xs" />
        </div>

        {categories.map((category) => {
          const items = CONNECTOR_TEMPLATES.filter((item) => item.category === category && matches(item));
          if (items.length === 0) return null;
          return (
            <section key={category} aria-label={category}>
              <p className="eyebrow mb-2">{category}</p>
              <ul className="grid gap-px overflow-hidden rounded-md border border-line bg-line sm:grid-cols-2 xl:grid-cols-3">
                {items.map((item) => (
                  <li key={item.id} className="bg-surface">
                    <button type="button" onClick={() => setTemplate(item)} className="group flex h-full w-full items-start gap-3 p-4 text-left transition-colors hover:bg-accent/50">
                      <Monogram name={item.name} active={item.id === "relaymodels"} />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2 text-sm font-semibold">{item.name}{PROTOCOL_META[item.protocol].cloud ? null : <Tag>Local</Tag>}</span>
                        <span className="mt-0.5 block text-sm text-muted-foreground">{item.summary}</span>
                        <span className="mt-2 block font-mono text-[11px] text-muted-foreground">{PROTOCOL_META[item.protocol].label}</span>
                      </span>
                      <ArrowRight className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}

        <Panel title="Needed to go live"><RequirementList requires={section.requires} /></Panel>
      </div>
      <ConnectionWizard template={template} onClose={() => setTemplate(null)} />
    </>
  );
}

/* ================= MCP servers ================= */

export function McpServers({ section }: Props) {
  const servers = useCollection("connections").filter((connection) => connection.protocol === "mcp-remote" || connection.protocol === "mcp-stdio");
  const [template, setTemplate] = useState<ConnectorTemplate | null>(null);
  return (
    <>
      <ScreenHeader
        section={section}
        actions={
          <>
            <Button onClick={() => setTemplate(getTemplate("mcp-remote") ?? null)}><Cloud /> Add remote server</Button>
            <Button variant="outline" onClick={() => setTemplate(getTemplate("mcp-stdio") ?? null)}><HardDrive /> Add local server</Button>
          </>
        }
      />
      <div className="grid gap-4 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:p-8">
        <Panel title="Servers" bodyClassName="p-0">
          {servers.length === 0 ? (
            <EmptyState icon={Server} title="No MCP servers" body="Remote servers work from the cloud. Local servers run on your computer through the desktop companion and are never started automatically." />
          ) : (
            <SavedConnections connections={servers} empty="" />
          )}
        </Panel>
        <div className="grid content-start gap-4">
          <Panel title="Discovered tools">
            <p className="text-sm text-muted-foreground">Tools and resources a server offers are listed here after a real discovery. None have been discovered.</p>
          </Panel>
          <Panel title="Needed to go live"><RequirementList requires={section.requires} compact /></Panel>
        </div>
      </div>
      <ConnectionWizard template={template} onClose={() => setTemplate(null)} />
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
      setError(cause instanceof SyntaxError ? "This is not valid JSON. Paste the whole configuration file." : cause instanceof Error ? cause.message : "The configuration could not be read.");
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
        notes: remote ? "" : `Command (never run automatically): ${[server.target, ...server.args].join(" ")}`,
        origin: "session",
        verification: null,
        createdAt: new Date().toISOString(),
      });
    }
    toast(`${servers.length} server${servers.length === 1 ? "" : "s"} saved as drafts`, { description: "Nothing was started or contacted." });
    setServers(null);
    setText("");
  };

  return (
    <>
      <ScreenHeader section={section} />
      <div className="grid gap-4 p-4 sm:p-6 lg:grid-cols-2 lg:p-8">
        <Panel title="Paste your configuration" eyebrow="claude_desktop_config.json or .mcp.json">
          <label htmlFor="config-text" className="sr-only">Configuration JSON</label>
          <Textarea id="config-text" rows={14} value={text} onChange={(event) => setText(event.target.value)} placeholder={SAMPLE} className="font-mono text-xs" spellCheck={false} />
          {error ? <p role="alert" className="mt-2 text-sm text-destructive">{error}</p> : null}
          <div className="mt-3 flex flex-wrap gap-2">
            <Button disabled={!text.trim()} onClick={inspect}><Import /> Inspect</Button>
            <Button variant="ghost" onClick={() => { setText(SAMPLE); setServers(null); setError(null); }}>Use an example</Button>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">Read in your browser only. Values of environment variables are discarded immediately and never displayed or saved.</p>
        </Panel>

        <Panel title="What was found" bodyClassName="p-0" action={servers && servers.length > 0 ? <Button size="sm" onClick={saveAll}><Check /> Save as drafts</Button> : undefined}>
          {!servers ? (
            <EmptyState icon={PlugZap} title="Nothing inspected yet" body="Paste a configuration and choose Inspect. Each server is listed with where it can run. Commands are shown as text and never run." />
          ) : servers.length === 0 ? (
            <EmptyState icon={PlugZap} title="No servers in this file" body="The configuration has an empty mcpServers section." />
          ) : (
            <ul className="divide-y divide-line">
              {servers.map((server) => (
                <li key={server.name} className="px-4 py-3.5">
                  <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                    {server.name}
                    <Tag className={server.kind === "remote" ? "border-success/50 text-success" : "border-warning/50 text-warning"}>{server.kind === "remote" ? "Works from the cloud" : "Local only · needs desktop companion"}</Tag>
                  </p>
                  <p className="mt-1.5 font-mono text-xs break-all text-muted-foreground">{[server.target, ...server.args].join(" ")}</p>
                  {server.envNames.length > 0 ? (
                    <p className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                      <Lock className="size-3" aria-hidden /> Needs credentials:
                      {server.envNames.map((name) => <Tag key={name} className="font-mono">{name}</Tag>)}
                      <span>(values hidden)</span>
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
          {servers && servers.length > 0 ? <div className="border-t border-line px-4 py-3"><SessionNote>Drafts appear under MCP servers. Credentials are entered later, in the vault.</SessionNote></div> : null}
        </Panel>
      </div>
    </>
  );
}
