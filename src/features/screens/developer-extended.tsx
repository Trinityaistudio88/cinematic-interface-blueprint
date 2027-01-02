/**
 * Developer control surface. One shared renderer, one services client, no demo
 * execution or additional stores. The previous incompatible implementations
 * are retained in Git history, not in the production module.
 */
import { useState } from "react";
import { ProductIntake } from "./product-intake";
import { ArrowRight, FolderGit2, ShieldCheck } from "lucide-react";
import { EmptyState, Field, Panel, RequirementList, Tag } from "@/components/omni/primitives";
import { SectionLink } from "@/components/omni/section-link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ScreenHeader } from "@/features/generic/screen-header";
import { services, type ServiceResult } from "@/lib/api/client";
import type { Section } from "@/lib/registry/environments";
import { useOmniState } from "@/lib/store/omni-store";

type Props = { section: Section };

function DeveloperPanel({ section, children }: Props & { children?: React.ReactNode }) {
  return (
    <div className="grid gap-5 p-4 sm:p-6 lg:p-8">
      <ScreenHeader section={section} />
      <Panel title="Execution requirements">
        <RequirementList requires={section.requires} />
        <p className="mt-3 text-sm text-muted-foreground">
          No live developer runtime has been commissioned. Actions cannot run until the server
          verifies the required connections and authorizations.
        </p>
      </Panel>
      {children}
      <Panel title="Planned capabilities">
        <ul className="grid gap-2 sm:grid-cols-2">
          {section.includes.map((item) => (
            <li key={item} className="flex items-center gap-2 text-sm">
              <ShieldCheck className="size-4 text-muted-foreground" />
              {item}
              <Tag>Pending</Tag>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}

function Result({ result }: { result: ServiceResult<unknown> | null }) {
  if (!result) return null;
  return (
    <p role="status" className="rounded-md border border-line p-3 text-sm">
      {result.ok ? "Server returned a result; review its evidence before acting." : result.message}
    </p>
  );
}

function ReadOnlyCheck({
  action,
  label = "Check availability",
}: {
  action: () => Promise<ServiceResult<unknown>>;
  label?: string;
}) {
  const [result, setResult] = useState<ServiceResult<unknown> | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <div className="grid gap-3">
      <Button
        className="justify-self-start"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          try {
            setResult(await action());
          } catch {
            setResult({
              ok: false,
              reason: "failed",
              message: "The request failed. No action was confirmed.",
              requires: [],
            });
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? "Checking…" : label}
      </Button>
      <Result result={result} />
    </div>
  );
}

export function DeveloperOverview({ section }: Props) {
  return (
    <DeveloperPanel section={section}>
      <Panel title="Developer workspace">
        <div className="grid gap-3 sm:grid-cols-2">
          {["repositories", "studio", "missions", "testing", "deployments", "recovery"].map(
            (id) => (
              <SectionLink
                key={id}
                env="developer"
                section={id}
                className="flex items-center justify-between rounded-md border border-line p-3 text-sm capitalize"
              >
                {id}
                <ArrowRight className="size-4" />
              </SectionLink>
            ),
          )}
        </div>
      </Panel>
      <Panel title="Repository availability">
        <ReadOnlyCheck action={() => services.github.repos()} />
      </Panel>
    </DeveloperPanel>
  );
}

export function DevelopmentMissions({ section }: Props) {
  const { activeProjectId } = useOmniState();
  const [title, setTitle] = useState("");
  const [objective, setObjective] = useState("");
  const [result, setResult] = useState<ServiceResult<unknown> | null>(null);
  return (
    <DeveloperPanel section={section}>
      <Panel title="Prepare a mission brief">
        <div className="grid gap-3">
          <Field label="Mission title" htmlFor="mission-title">
            <Input id="mission-title" value={title} onChange={(e) => setTitle(e.target.value)} />
          </Field>
          <Field label="Objective and acceptance criteria" htmlFor="mission-objective">
            <Textarea
              id="mission-objective"
              rows={6}
              value={objective}
              onChange={(e) => setObjective(e.target.value)}
            />
          </Field>
          <p className="text-xs text-muted-foreground">
            Local draft only. Select and authorize repositories in the backend before creating or
            starting a mission.
          </p>
          <Button
            disabled={!title.trim() || !objective.trim()}
            onClick={async () =>
              setResult(await services.devMissions.list(activeProjectId ?? undefined))
            }
          >
            Check mission service
          </Button>
          <Result result={result} />
        </div>
      </Panel>
    </DeveloperPanel>
  );
}
export function CodeReview({ section }: Props) {
  return (
    <DeveloperPanel section={section}>
      <Panel title="Pull request review">
        <EmptyState
          icon={FolderGit2}
          title="No verified pull request selected"
          body="Connect GitHub, select a repository and retrieve its pull request before review or merge."
          action={
            <SectionLink env="developer" section="pull-requests" className="text-primary text-sm">
              Open pull requests
            </SectionLink>
          }
        />
      </Panel>
    </DeveloperPanel>
  );
}
export function TestingLab({ section }: Props) {
  return (
    <DeveloperPanel section={section}>
      <Panel title="Test evidence">
        <EmptyState
          icon={ShieldCheck}
          title="No test execution evidence"
          body="No tests have been run by OMNI. Select a repository, branch and worker before scheduling a test."
        />
      </Panel>
    </DeveloperPanel>
  );
}
export function BugIntelligence({ section }: Props) {
  return (
    <DeveloperPanel section={section}>
      <Panel title="Issue evidence">
        <EmptyState
          icon={FolderGit2}
          title="No verified issue inventory"
          body="A connected repository and execution logs are required."
          action={
            <SectionLink env="developer" section="issues" className="text-primary text-sm">
              Open issues
            </SectionLink>
          }
        />
      </Panel>
    </DeveloperPanel>
  );
}
export function SoftwareFactory({ section }: Props) {
  return <DevelopmentMissions section={section} />;
}
export function ArchitectureExplorer({ section }: Props) {
  return (
    <DeveloperPanel section={section}>
      <Panel title="Repository evidence">
        <ReadOnlyCheck action={() => services.github.repos()} />
      </Panel>
    </DeveloperPanel>
  );
}
export function ExecutionEnvironments({ section }: Props) {
  return (
    <DeveloperPanel section={section}>
      <Panel title="Workspace availability">
        <ReadOnlyCheck action={() => services.workspaces.list()} />
      </Panel>
    </DeveloperPanel>
  );
}
export function RecoveryCenter({ section }: Props) {
  return (
    <DeveloperPanel section={section}>
      <Panel title="Recovery availability">
        <ReadOnlyCheck action={() => services.recovery.list()} />
      </Panel>
    </DeveloperPanel>
  );
}
export function CommercialReadiness({ section }: Props) {
  return (
    <DeveloperPanel section={section}>
      <ProductIntake />
      <Panel title="Certification">
        <EmptyState
          icon={ShieldCheck}
          title="Not certified"
          body="Verified checkout, entitlement, delivery, refund, reconciliation and operational evidence are required. Unavailable evidence is never a pass."
        />
      </Panel>
    </DeveloperPanel>
  );
}
export function Dependencies({ section }: Props) {
  return <DeveloperPanel section={section} />;
}
export function DeveloperDocumentation({ section }: Props) {
  return (
    <DeveloperPanel section={section}>
      <Panel title="Project instructions">
        <SectionLink env="developer" section="instructions" className="text-primary text-sm">
          Open project instructions
        </SectionLink>
      </Panel>
    </DeveloperPanel>
  );
}
export function InfrastructureConnections({ section }: Props) {
  return (
    <DeveloperPanel section={section}>
      <Panel title="Connection registry">
        <SectionLink env="control" section="connections" className="text-primary text-sm">
          Manage connections
        </SectionLink>
      </Panel>
    </DeveloperPanel>
  );
}
export function DeveloperSettings({ section }: Props) {
  return (
    <DeveloperPanel section={section}>
      <Panel title="Shared settings">
        <SectionLink env="control" section="settings" className="text-primary text-sm">
          Manage application settings
        </SectionLink>
      </Panel>
    </DeveloperPanel>
  );
}
