import { Check, FileCode2, FolderGit2, GitBranch, MessageSquareWarning } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import {
  EmptyState,
  explainUnavailable,
  OriginTag,
  StatusBadge,
} from "@/components/omni/primitives";
import { SectionLink } from "@/components/omni/section-link";
import { Button } from "@/components/ui/button";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { RepoExplorer } from "@/features/developer/repo-explorer";
import { useGithubLive } from "@/hooks/use-github";
import { useLayout } from "@/hooks/use-layout";
import { services } from "@/lib/api/client";
import type { GitHubFile } from "@/lib/contracts/github";
import type { Section } from "@/lib/registry/environments";
import { omni, useOmniState } from "@/lib/store/omni-store";
import { cn } from "@/lib/utils";

const DEMO_FILES: Record<string, string> = {
  "AGENTS.md":
    "# TELESHOP\n\n- Run `bun test` before every pull request.\n- Never deploy on Fridays.\n- Money is stored in cents.\n",
  "src/checkout/order-total.ts":
    "export interface Line {\n  price: number;\n  quantity: number;\n}\n\nexport function orderTotal(lines: Line[]): number {\n  return lines.reduce((sum, line) => sum + line.price * line.quantity, 0);\n}\n",
  "src/checkout/OrderSummary.tsx":
    'import { orderTotal, type Line } from "./order-total";\n\nexport function OrderSummary({ lines }: { lines: Line[] }) {\n  return (\n    <section aria-label="Order summary">\n      <p>Total: {orderTotal(lines) / 100}</p>\n    </section>\n  );\n}\n',
};

const DEMO_DIFF: Array<{ kind: "add" | "del" | "ctx"; text: string }> = [
  { kind: "ctx", text: "export function orderTotal(lines: Line[]): number {" },
  { kind: "del", text: "  return lines.reduce((sum, line) => sum + line.price, 0);" },
  {
    kind: "add",
    text: "  return lines.reduce((sum, line) => sum + line.price * line.quantity, 0);",
  },
  { kind: "ctx", text: "}" },
];

function CodeArea({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange?: (value: string) => void;
  label: string;
}) {
  const lines = value.split("\n").length;
  return (
    <div className="flex min-h-full font-mono text-[13px] leading-6">
      <div
        aria-hidden
        className="shrink-0 border-r border-line px-3 py-3 text-right text-muted-foreground select-none"
      >
        {Array.from({ length: lines }, (_, index) => (
          <div key={index}>{index + 1}</div>
        ))}
      </div>
      <textarea
        aria-label={label}
        value={value}
        readOnly={!onChange}
        onChange={(event) => onChange?.(event.target.value)}
        spellCheck={false}
        wrap="off"
        className="min-h-full flex-1 resize-none overflow-x-auto bg-transparent px-4 py-3 whitespace-pre outline-hidden"
        style={{ height: `${lines * 1.5 + 1.5}rem` }}
      />
    </div>
  );
}

/** Professional workbench: explorer, editor, changes and terminal. */
export function Workbench({ section }: { section: Section }) {
  const { prefs, docs } = useOmniState();
  const isMobile = useLayout() !== "desktop";
  const [file, setFile] = useState("src/checkout/order-total.ts");
  const [terminal, setTerminal] = useState<string[]>([]);
  const [command, setCommand] = useState("");
  const demo = prefs.demo;
  const githubLive = useGithubLive() && !demo;
  const [opened, setOpened] = useState<GitHubFile | null>(null);
  const scratch = docs["dev-scratch"] ?? "";

  const run = async () => {
    const text = command.trim();
    if (!text) return;
    setCommand("");
    setTerminal((current) => [
      ...current,
      `$ ${text}`,
      "  not run — no execution worker is connected",
    ]);
    explainUnavailable(await services.missions.start("terminal"), "Command not run");
  };

  const explorer = (
    <div className="flex h-full flex-col bg-surface">
      <div className="flex h-10 shrink-0 items-center justify-between border-b border-line px-3">
        <p className="eyebrow">Explorer</p>
        {demo ? <OriginTag origin="demo" /> : null}
      </div>
      {demo ? (
        <div className="min-h-0 flex-1 overflow-y-auto p-2">
          <p className="flex items-center gap-2 px-2 py-1.5 text-xs text-muted-foreground">
            <FolderGit2 className="size-3.5" aria-hidden /> trinity/teleshop
          </p>
          <ul>
            {Object.keys(DEMO_FILES).map((name) => (
              <li key={name}>
                <button
                  type="button"
                  onClick={() => setFile(name)}
                  aria-current={file === name}
                  className={cn(
                    "flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left font-mono text-xs hover:bg-accent",
                    file === name ? "bg-accent text-foreground" : "text-muted-foreground",
                  )}
                >
                  <FileCode2 className="size-3.5 shrink-0" aria-hidden />{" "}
                  <span className="truncate">{name}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : githubLive ? (
        <RepoExplorer onOpen={setOpened} />
      ) : (
        <EmptyState
          icon={FolderGit2}
          title="No repository"
          body="Connect GitHub and import a repository to browse its files here."
          action={
            <SectionLink
              env="control"
              section="connections"
              className="inline-flex h-8 items-center rounded-sm bg-primary px-3 text-xs font-semibold text-primary-foreground"
            >
              Connect GitHub
            </SectionLink>
          }
          className="flex-1 px-4"
        />
      )}
      <div className="flex h-10 shrink-0 items-center gap-2 border-t border-line px-3 text-xs text-muted-foreground">
        <GitBranch className="size-3.5" aria-hidden />{" "}
        {demo ? "feature/order-summary" : githubLive ? "Default branch · read only" : "No branch"}
      </div>
    </div>
  );

  const editor = (
    <div className="h-full overflow-auto">
      {demo ? (
        <CodeArea label={`Contents of ${file}`} value={DEMO_FILES[file] ?? ""} />
      ) : githubLive && opened ? (
        <CodeArea label={`Contents of ${opened.path}`} value={opened.content} />
      ) : (
        <CodeArea
          label="Scratch file"
          value={scratch}
          onChange={(value) => omni.setDoc("dev-scratch", value)}
        />
      )}
    </div>
  );

  const changes = demo ? (
    <div className="h-full overflow-auto">
      <p className="border-b border-line px-4 py-2 font-mono text-xs text-muted-foreground">
        src/checkout/order-total.ts
      </p>
      <pre className="font-mono text-[13px] leading-6">
        {DEMO_DIFF.map((line, index) => (
          <div
            key={index}
            className={cn(
              "px-4",
              line.kind === "add" && "bg-success/10 text-success",
              line.kind === "del" && "bg-destructive/10 text-destructive",
            )}
          >
            <span className="mr-3 inline-block w-3 select-none">
              {line.kind === "add" ? "+" : line.kind === "del" ? "−" : " "}
            </span>
            {line.text}
          </div>
        ))}
      </pre>
      <div className="flex flex-wrap gap-2 border-t border-line p-4">
        <Button
          size="sm"
          onClick={() =>
            toast("Approved in demo", { description: "This is a demo change. Nothing was merged." })
          }
        >
          <Check /> Approve
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() =>
            toast("Changes requested in demo", { description: "This is a demo change." })
          }
        >
          <MessageSquareWarning /> Request changes
        </Button>
      </div>
    </div>
  ) : (
    <EmptyState
      icon={GitBranch}
      title="No changes to review"
      body="Changes proposed by agents or made on a branch appear here for comparison and approval."
      className="h-full"
    />
  );

  const terminalPane = (
    <div className="flex h-full flex-col bg-surface">
      <div className="flex h-9 shrink-0 items-center justify-between border-b border-line px-3">
        <p className="font-mono text-xs">Terminal</p>
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="size-1.5 rounded-full bg-muted-foreground" aria-hidden /> Disconnected
        </p>
      </div>
      <div
        role="log"
        className="min-h-0 flex-1 overflow-y-auto px-3 py-2 font-mono text-xs leading-relaxed text-muted-foreground"
      >
        <p>No execution worker is connected.</p>
        {terminal.map((line, index) => (
          <p key={index} className={line.startsWith("$") ? "mt-1 text-foreground" : "text-warning"}>
            {line}
          </p>
        ))}
      </div>
      <form
        className="flex items-center gap-2 border-t border-line px-3 py-1.5"
        onSubmit={(event) => {
          event.preventDefault();
          void run();
        }}
      >
        <span className="font-mono text-xs text-primary" aria-hidden>
          $
        </span>
        <input
          aria-label="Terminal command"
          value={command}
          onChange={(event) => setCommand(event.target.value)}
          placeholder="Type a command"
          className="h-7 min-w-0 flex-1 bg-transparent font-mono text-xs outline-hidden placeholder:text-muted-foreground"
        />
      </form>
    </div>
  );

  const header = (
    <div className="flex h-11 shrink-0 items-center justify-between gap-3 border-b border-line px-3 sm:px-4">
      <h1 className="sr-only">{section.title}</h1>
      <p className="min-w-0 truncate text-sm">
        <span className="font-mono text-xs text-muted-foreground">{section.featureId}</span>
        <span className="ml-3 font-medium">
          {demo
            ? file
            : githubLive && opened
              ? opened.path
              : "Scratch file — not saved to any repository"}
        </span>
      </p>
      <StatusBadge status={demo ? "demo-preview" : section.status} />
    </div>
  );

  if (isMobile) {
    return (
      <div className="flex h-[calc(100dvh-10.25rem-var(--chrome-extra))] flex-col md:h-[calc(100dvh-6.25rem-var(--chrome-extra))]">
        {header}
        <Tabs defaultValue="code" className="flex min-h-0 flex-1 flex-col gap-0">
          <TabsList className="mx-3 mt-2 grid grid-cols-4">
            <TabsTrigger value="files">Files</TabsTrigger>
            <TabsTrigger value="code">Code</TabsTrigger>
            <TabsTrigger value="changes">Review</TabsTrigger>
            <TabsTrigger value="terminal">Terminal</TabsTrigger>
          </TabsList>
          <TabsContent value="files" className="min-h-0 flex-1">
            {explorer}
          </TabsContent>
          <TabsContent value="code" className="min-h-0 flex-1">
            {editor}
          </TabsContent>
          <TabsContent value="changes" className="min-h-0 flex-1">
            {changes}
          </TabsContent>
          <TabsContent value="terminal" className="min-h-0 flex-1">
            {terminalPane}
          </TabsContent>
        </Tabs>
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100dvh-6.25rem-var(--chrome-extra))] flex-col">
      {header}
      <ResizablePanelGroup orientation="horizontal" className="min-h-0 flex-1">
        <ResizablePanel id="explorer" defaultSize="20%" minSize="14%" maxSize="35%">
          {explorer}
        </ResizablePanel>
        <ResizableHandle />
        <ResizablePanel id="main" minSize="40%">
          <ResizablePanelGroup orientation="vertical">
            <ResizablePanel id="editor" defaultSize="70%" minSize="30%">
              <Tabs defaultValue="code" className="flex h-full flex-col gap-0">
                <TabsList className="h-9 shrink-0 justify-start rounded-none border-b border-line bg-transparent px-2">
                  <TabsTrigger value="code" className="h-7 text-xs">
                    Editor
                  </TabsTrigger>
                  <TabsTrigger value="changes" className="h-7 text-xs">
                    Changes
                  </TabsTrigger>
                </TabsList>
                <TabsContent value="code" className="m-0 min-h-0 flex-1">
                  {editor}
                </TabsContent>
                <TabsContent value="changes" className="m-0 min-h-0 flex-1">
                  {changes}
                </TabsContent>
              </Tabs>
            </ResizablePanel>
            <ResizableHandle />
            <ResizablePanel id="terminal" defaultSize="30%" minSize="12%">
              {terminalPane}
            </ResizablePanel>
          </ResizablePanelGroup>
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  );
}
