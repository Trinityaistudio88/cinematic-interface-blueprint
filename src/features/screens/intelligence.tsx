import { Markdown } from "@/components/omni/markdown";
import {
  Archive,
  ArchiveRestore,
  Bot,
  Download,
  FolderKanban,
  GalleryHorizontalEnd,
  Maximize2,
  MessagesSquare,
  Minimize2,
  PanelLeft,
  PanelRight,
  Pin,
  PinOff,
  Plus,
  Search,
  Target,
  Trash2,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import {
  EmptyState,
  explainUnavailable,
  OriginTag,
  Panel,
  RequirementList,
  SessionNote,
  Tag,
} from "@/components/omni/primitives";
import { SectionLink } from "@/components/omni/section-link";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { ScreenHeader } from "@/features/generic/screen-header";
import { Composer, type ComposerSubmit } from "@/features/intelligence/composer";
import { useSavedConversations } from "@/hooks/use-engine";
import { useLayout } from "@/hooks/use-layout";
import { services } from "@/lib/api/client";
import type { Conversation, Message } from "@/lib/contracts";
import { downloadText } from "@/lib/download";
import { turnsToMessages, unsupportedInChat } from "@/lib/engine-chat";
import { MODES, resolveSlashCommand } from "@/lib/registry/commands";
import { getEnvironment, type Section } from "@/lib/registry/environments";
import { REQUIREMENTS } from "@/lib/registry/requirements";
import { getOmniState, newId, omni, useCollection, useOmniState } from "@/lib/store/omni-store";
import { cn } from "@/lib/utils";

type Props = { section: Section };

const STARTERS = [
  "/research what changed in my market this week",
  "/build a landing page for the autumn drop",
  "/mission prepare the weekly content plan",
  "Draft a creative brief for a 20 second reel",
];

function modeLabel(id: string): string {
  return MODES.find((mode) => mode.id === id)?.label ?? id;
}

/* ---------- Left: conversation navigation ---------- */

function ConversationNav({
  conversations,
  activeId,
  onSelect,
  onNew,
  onUpdate,
  onDelete,
}: {
  conversations: Conversation[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
  onUpdate: (conversation: Conversation, change: { pinned?: boolean; archived?: boolean }) => void;
  onDelete: (conversation: Conversation) => void;
}) {
  const [query, setQuery] = useState("");
  const [showArchived, setShowArchived] = useState(false);
  const agents = useCollection("agents");
  const filtered = conversations.filter(
    (conversation) =>
      conversation.archived === showArchived &&
      (conversation.title.toLowerCase().includes(query.toLowerCase()) ||
        conversation.messages.some((message) =>
          message.content.toLowerCase().includes(query.toLowerCase()),
        )),
  );
  const pinned = filtered.filter((conversation) => conversation.pinned);
  const recent = filtered.filter((conversation) => !conversation.pinned);

  const row = (conversation: Conversation) => (
    <li key={conversation.id} className="group relative">
      <button
        type="button"
        onClick={() => onSelect(conversation.id)}
        aria-current={conversation.id === activeId}
        className={cn(
          "block w-full rounded-sm py-2 pr-16 pl-2.5 text-left text-sm transition-colors hover:bg-accent",
          conversation.id === activeId ? "bg-accent text-foreground" : "text-muted-foreground",
        )}
      >
        <span className="block truncate">{conversation.title}</span>
        {conversation.origin === "demo" ? (
          <span className="text-[10px] tracking-wider text-primary uppercase">Demo</span>
        ) : null}
      </button>
      <span className="absolute top-1.5 right-1 hidden gap-0.5 group-focus-within:flex group-hover:flex">
        <button
          type="button"
          className="rounded-sm p-1 text-muted-foreground hover:text-foreground"
          aria-label={conversation.pinned ? "Unpin conversation" : "Pin conversation"}
          onClick={() => onUpdate(conversation, { pinned: !conversation.pinned })}
        >
          {conversation.pinned ? (
            <PinOff className="size-3.5" aria-hidden />
          ) : (
            <Pin className="size-3.5" aria-hidden />
          )}
        </button>
        <button
          type="button"
          className="rounded-sm p-1 text-muted-foreground hover:text-foreground"
          aria-label={conversation.archived ? "Restore conversation" : "Archive conversation"}
          onClick={() => onUpdate(conversation, { archived: !conversation.archived })}
        >
          {conversation.archived ? (
            <ArchiveRestore className="size-3.5" aria-hidden />
          ) : (
            <Archive className="size-3.5" aria-hidden />
          )}
        </button>
        <button
          type="button"
          className="rounded-sm p-1 text-muted-foreground hover:text-destructive"
          aria-label="Delete conversation"
          onClick={() => onDelete(conversation)}
        >
          <Trash2 className="size-3.5" aria-hidden />
        </button>
      </span>
    </li>
  );

  return (
    <div className="flex h-full flex-col bg-surface">
      <div className="grid gap-1.5 border-b border-line p-3">
        <Button onClick={onNew} className="justify-start">
          <Plus /> New conversation
        </Button>
        <div className="grid grid-cols-2 gap-1.5">
          <SectionLink
            env="automation"
            section="missions"
            className="inline-flex h-8 items-center justify-center gap-1.5 rounded-sm border border-line text-xs text-muted-foreground hover:text-foreground"
          >
            <Target className="size-3.5" aria-hidden /> Mission
          </SectionLink>
          <SectionLink
            env="intelligence"
            section="artifacts"
            className="inline-flex h-8 items-center justify-center gap-1.5 rounded-sm border border-line text-xs text-muted-foreground hover:text-foreground"
          >
            <GalleryHorizontalEnd className="size-3.5" aria-hidden /> Artifact
          </SectionLink>
        </div>
        <div className="relative mt-1">
          <Search
            className="absolute top-2.5 left-2.5 size-3.5 text-muted-foreground"
            aria-hidden
          />
          <Input
            aria-label="Search conversations"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search conversations"
            className="h-8 pl-8 text-sm"
          />
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-2">
        {pinned.length > 0 ? (
          <>
            <p className="eyebrow px-2.5 pt-2 pb-1.5">Pinned</p>
            <ul>{pinned.map(row)}</ul>
          </>
        ) : null}
        <p className="eyebrow px-2.5 pt-3 pb-1.5">{showArchived ? "Archived" : "Recent"}</p>
        {recent.length === 0 && pinned.length === 0 ? (
          <p className="px-2.5 py-2 text-sm text-muted-foreground">
            {query
              ? "No conversation matches."
              : showArchived
                ? "Nothing archived."
                : "No conversations yet."}
          </p>
        ) : (
          <ul>{recent.map(row)}</ul>
        )}
        <p className="eyebrow px-2.5 pt-5 pb-1.5">Connected agents</p>
        {agents.length === 0 ? (
          <p className="px-2.5 py-1 text-sm text-muted-foreground">None yet.</p>
        ) : (
          <ul>
            {agents.map((agent) => (
              <li
                key={agent.id}
                className="flex items-center gap-2 px-2.5 py-1.5 text-sm text-muted-foreground"
              >
                <Bot className="size-3.5" aria-hidden />{" "}
                <span className="truncate">{agent.name}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="flex items-center justify-between border-t border-line p-2">
        <button
          type="button"
          onClick={() => setShowArchived((current) => !current)}
          className="rounded-sm px-2 py-1.5 text-xs text-muted-foreground hover:text-foreground"
        >
          {showArchived ? "Show recent" : "Show archived"}
        </button>
        <SectionLink
          env="automation"
          section="muse"
          className="rounded-sm px-2 py-1.5 text-xs text-muted-foreground hover:text-foreground"
        >
          MUSE
        </SectionLink>
      </div>
    </div>
  );
}

/* ---------- Center: messages ---------- */

function MessageView({ message }: { message: Message }) {
  if (message.role === "notice") {
    return (
      <div role="status" className="rounded-md border border-warning/40 bg-surface px-4 py-3">
        <p className="eyebrow text-warning">No answer</p>
        <p className="mt-1.5 text-sm">{message.content}</p>
        <SectionLink
          env="control"
          section="connections"
          className="mt-2 inline-block text-xs font-medium text-primary hover:underline"
        >
          Open connections
        </SectionLink>
      </div>
    );
  }
  const user = message.role === "user";
  return (
    <article>
      <p className="eyebrow flex items-center gap-2">
        {user ? "You" : "Omni"}
        <span className="text-line-strong" aria-hidden>
          ·
        </span>
        <span>{modeLabel(message.mode)}</span>
      </p>
      {user ? (
        <p className="mt-2 font-display text-xl leading-snug font-extrabold tracking-tight whitespace-pre-wrap sm:text-2xl">
          {message.content}
        </p>
      ) : (
        <div className="omni-prose mt-2">
          <Markdown>{message.content}</Markdown>
        </div>
      )}
      {message.attachments.length > 0 ? (
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {message.attachments.map((name) => (
            <li key={name}>
              <Tag>{name}</Tag>
            </li>
          ))}
        </ul>
      ) : null}
      {message.evidence ? (
        <p className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-line pt-2.5 text-xs text-muted-foreground">
          <span>Produced with</span>
          <Tag>{message.evidence.model}</Tag>
          {message.evidence.skills.map((skill) => (
            <Tag key={skill}>skill: {skill}</Tag>
          ))}
          {message.evidence.tools.map((tool) => (
            <Tag key={tool}>tool: {tool}</Tag>
          ))}
        </p>
      ) : null}
    </article>
  );
}

/* ---------- Right: adaptive workspace panel ---------- */

function AdaptivePanel({
  conversation,
  engineModel,
  full,
  onFull,
  onClose,
}: {
  conversation: Conversation | undefined;
  engineModel: string | null;
  full: boolean;
  onFull: () => void;
  onClose: () => void;
}) {
  const { activeProjectId, activeModelId } = useOmniState();
  const projects = useCollection("projects");
  const models = useCollection("models");
  const artifacts = useCollection("artifacts");
  const memory = useCollection("memory");
  const activity = useCollection("activity");
  const project = projects.find((item) => item.id === (conversation?.projectId ?? activeProjectId));
  const model = models.find((item) => item.id === activeModelId);
  const lastUser = conversation?.messages.filter((message) => message.role === "user").at(-1);
  const capability = lastUser ? resolveSlashCommand(lastUser.content) : undefined;

  return (
    <Tabs defaultValue="context" className="flex h-full flex-col gap-0 bg-surface">
      <div className="flex h-11 shrink-0 items-center justify-between gap-2 border-b border-line px-2">
        <TabsList className="h-8 bg-transparent p-0">
          {["context", "artifacts", "memory", "activity"].map((tab) => (
            <TabsTrigger
              key={tab}
              value={tab}
              className="h-8 px-2.5 text-xs capitalize data-[state=active]:bg-accent"
            >
              {tab}
            </TabsTrigger>
          ))}
        </TabsList>
        <span className="flex gap-0.5">
          <Button
            variant="ghost"
            size="icon-xs"
            className="hidden lg:inline-flex"
            onClick={onFull}
            aria-label={full ? "Exit full screen panel" : "Open panel full screen"}
          >
            {full ? <Minimize2 /> : <Maximize2 />}
          </Button>
          <Button
            variant="ghost"
            size="icon-xs"
            className="hidden lg:inline-flex"
            onClick={onClose}
            aria-label="Collapse panel"
          >
            <PanelRight />
          </Button>
        </span>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <TabsContent value="context" className="m-0 grid gap-5 p-4">
          <div>
            <p className="eyebrow mb-2">Project</p>
            <p className="flex items-center gap-2 text-sm">
              <FolderKanban className="size-4 text-muted-foreground" aria-hidden />{" "}
              {project?.name ?? "No project selected"}
            </p>
          </div>
          <div>
            <p className="eyebrow mb-2">Model</p>
            <p className="text-sm">
              {model
                ? `${model.name} · ${model.providerName}`
                : engineModel
                  ? `${engineModel} · your private engine`
                  : "No model connected"}
            </p>
          </div>
          {capability ? (
            <div>
              <p className="eyebrow mb-2">Last command resolved to</p>
              <p className="text-sm font-medium">{capability.label}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {capability.summary} Lives in {getEnvironment(capability.env)?.name}.
              </p>
              <SectionLink
                env={capability.env}
                section={capability.section}
                className="mt-2 inline-block text-xs font-medium text-primary hover:underline"
              >
                Open it
              </SectionLink>
              {capability.requires.length > 0 ? (
                <p className="mt-2 text-xs text-muted-foreground">
                  Needs: {capability.requires.map((id) => REQUIREMENTS[id].label).join(", ")}.
                </p>
              ) : null}
            </div>
          ) : null}
          {engineModel ? null : (
            <div>
              <p className="eyebrow mb-2">Needed for live answers</p>
              <RequirementList requires={["private-engine", "model-provider"]} compact />
            </div>
          )}
          <p className="text-xs text-muted-foreground">
            Answers show their plan, the tools used and evidence. Hidden model reasoning is never
            displayed.
          </p>
        </TabsContent>
        <TabsContent value="artifacts" className="m-0 p-2">
          {artifacts.length === 0 ? (
            <EmptyState
              icon={GalleryHorizontalEnd}
              title="No artifacts"
              body="Documents, pages and code created in conversations appear here."
              className="py-8"
            />
          ) : (
            <ul className="divide-y divide-line">
              {artifacts.map((artifact) => (
                <li key={artifact.id}>
                  <SectionLink
                    env="intelligence"
                    section="artifacts"
                    className="flex items-center justify-between gap-2 px-2 py-2.5 hover:bg-accent"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{artifact.title}</span>
                      <span className="block text-xs text-muted-foreground">
                        {artifact.kind} · v{artifact.versions.length}
                      </span>
                    </span>
                    <OriginTag origin={artifact.origin} />
                  </SectionLink>
                </li>
              ))}
            </ul>
          )}
        </TabsContent>
        <TabsContent value="memory" className="m-0 p-2">
          {memory.length === 0 ? (
            <EmptyState
              icon={MessagesSquare}
              title="No memory records"
              body="What the system remembers, with its source, appears here."
              className="py-8"
            />
          ) : (
            <ul className="divide-y divide-line">
              {memory.map((record) => (
                <li key={record.id} className="px-2 py-2.5">
                  <p className="flex items-center justify-between gap-2 text-sm font-medium">
                    <span className="truncate">{record.title}</span>
                    <Tag>{record.scope}</Tag>
                  </p>
                  <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                    {record.content}
                  </p>
                </li>
              ))}
            </ul>
          )}
          <SectionLink
            env="intelligence"
            section="memory"
            className="mt-2 block px-2 py-2 text-xs font-medium text-primary hover:underline"
          >
            Manage memory
          </SectionLink>
        </TabsContent>
        <TabsContent value="activity" className="m-0 p-2">
          {activity.length === 0 ? (
            <EmptyState
              icon={Target}
              title="No execution yet"
              body="Tool actions, browser and computer sessions and logs appear here while work runs."
              className="py-8"
            />
          ) : (
            <ul className="divide-y divide-line">
              {activity.map((event) => (
                <li key={event.id} className="px-2 py-2.5">
                  <p className="text-sm">{event.title}</p>
                  <p className="text-xs text-muted-foreground">{event.detail}</p>
                </li>
              ))}
            </ul>
          )}
        </TabsContent>
      </div>
    </Tabs>
  );
}

/* ---------- Workspace ---------- */

export function Workspace(_: Props) {
  const all = useCollection("conversations");
  const { activeProjectId, activeModelId } = useOmniState();
  const conversations = useMemo(
    () =>
      activeProjectId
        ? all.filter((conversation) => conversation.projectId === activeProjectId)
        : all,
    [all, activeProjectId],
  );
  const [activeId, setActiveId] = useState<string | null>(null);
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);
  const [rightFull, setRightFull] = useState(false);
  const [sheet, setSheet] = useState<"left" | "right" | null>(null);
  const layout = useLayout();
  const isMobile = layout !== "desktop";
  const end = useRef<HTMLDivElement>(null);
  const conversation = conversations.find((item) => item.id === activeId);
  const messageCount = conversation?.messages.length ?? 0;
  const lastLength = conversation?.messages.at(-1)?.content.length ?? 0;
  const engine = useSavedConversations();
  const [answering, setAnswering] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Conversation | null>(null);

  const open = async (id: string) => {
    setActiveId(id);
    setSheet(null);
    const item = conversations.find((entry) => entry.id === id);
    if (item?.origin !== "persisted" || item.messages.length > 0) return;
    const result = await services.intelligence.getConversation(id);
    if (result.ok)
      omni.patch("conversations", id, { messages: turnsToMessages(result.data.turns) });
    else explainUnavailable(result, "Conversation not opened");
  };
  const remove = async (item: Conversation) => {
    if (item.origin === "persisted") {
      const result = await services.intelligence.deleteConversation(item.id);
      if (!result.ok) return explainUnavailable(result, "Conversation not deleted");
    }
    omni.remove("conversations", item.id);
    engine.refresh();
  };

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [messageCount, lastLength, activeId]);

  const send = async (input: ComposerSubmit) => {
    const now = new Date().toISOString();
    // The engine keeps both ids, so a message can never be stored or answered twice.
    const message: Message = {
      id: crypto.randomUUID(),
      role: "user",
      content: input.text,
      attachments: input.attachments,
      mode: input.mode,
      at: now,
    };
    let id = conversation?.id ?? null;
    let history = conversation?.messages ?? [];
    if (!id) {
      id = crypto.randomUUID();
      omni.add("conversations", {
        id,
        title: input.text.replace(/^\/\S+\s*/, "").slice(0, 48) || input.text.slice(0, 48),
        projectId: activeProjectId,
        pinned: false,
        archived: false,
        messages: [],
        origin: "session",
        updatedAt: now,
      });
      setActiveId(id);
      history = [];
    }
    omni.patch("conversations", id, { messages: [...history, message], updatedAt: now });
    const target = id;
    // Read the conversation again: the owner may have changed it while the answer was on its way.
    const append = (reply: Message, saved: boolean) => {
      const latest = getOmniState().session.conversations.find((item) => item.id === target);
      if (latest)
        omni.patch("conversations", target, {
          messages: [...latest.messages, reply],
          updatedAt: reply.at,
          ...(saved ? { origin: "persisted" as const } : {}),
        });
    };
    const notice = (content: string) =>
      append(
        {
          id: newId("msg"),
          role: "notice",
          content,
          attachments: [],
          mode: input.mode,
          at: new Date().toISOString(),
        },
        false,
      );
    const unsupported = unsupportedInChat(input);
    if (unsupported) return notice(unsupported);
    setAnswering(target);
    try {
      const result = await services.intelligence.send({
        conversationId: target,
        message,
        modelId: activeModelId,
      });
      if (result.ok) return append(result.data, true);
      const needs = result.requires
        .map((requirement) => REQUIREMENTS[requirement].label)
        .join(", ");
      notice(
        `${result.message} Your message is kept in this conversation.${needs ? ` Needs: ${needs}.` : ""}`,
      );
    } finally {
      setAnswering(null);
      engine.refresh();
    }
  };

  const exportConversation = () => {
    if (!conversation) return;
    const body = conversation.messages
      .map(
        (message) =>
          `## ${message.role === "user" ? "You" : message.role === "assistant" ? "Omni" : "Notice"}\n\n${message.content}`,
      )
      .join("\n\n");
    downloadText(
      `${conversation.title.replace(/[^\w-]+/g, "-").toLowerCase() || "conversation"}.md`,
      `# ${conversation.title}\n\n${body}\n`,
      "text/markdown",
    );
  };

  const nav = (
    <ConversationNav
      conversations={conversations}
      activeId={activeId}
      onSelect={(id) => void open(id)}
      onUpdate={(item, change) => omni.patch("conversations", item.id, change)}
      onDelete={(item) => (item.origin === "persisted" ? setDeleting(item) : void remove(item))}
      onNew={() => {
        setActiveId(null);
        setSheet(null);
      }}
    />
  );
  const panel = (
    <AdaptivePanel
      conversation={conversation}
      engineModel={engine.model}
      full={rightFull}
      onFull={() => setRightFull((current) => !current)}
      onClose={() => {
        setRightOpen(false);
        setRightFull(false);
      }}
    />
  );

  const center = (
    <div className="flex h-full min-w-0 flex-col">
      <div className="flex h-11 shrink-0 items-center gap-1 border-b border-line px-2">
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Conversations"
          onClick={() => (isMobile ? setSheet("left") : setLeftOpen((current) => !current))}
        >
          <PanelLeft />
        </Button>
        <p className="min-w-0 flex-1 truncate px-1 text-sm font-medium">
          {conversation?.title ?? "New conversation"}
          {conversation?.origin === "demo" ? (
            <span className="ml-2 align-middle">
              <OriginTag origin="demo" />
            </span>
          ) : null}
        </p>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Export conversation"
          disabled={!conversation}
          onClick={exportConversation}
        >
          <Download />
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Workspace panel"
          onClick={() => (isMobile ? setSheet("right") : setRightOpen((current) => !current))}
        >
          <PanelRight />
        </Button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {conversation ? (
          <div className="mx-auto grid max-w-3xl gap-8 px-4 py-8 sm:px-6">
            {conversation.messages.map((message) => (
              <MessageView key={message.id} message={message} />
            ))}
            {answering === conversation.id ? (
              <p role="status" className="text-sm text-muted-foreground">
                Waiting for an answer…
              </p>
            ) : null}
            <div ref={end} />
          </div>
        ) : (
          <div className="cine-light flex min-h-full flex-col items-center justify-center px-4 py-10 text-center">
            <p className="eyebrow">Omni Intelligence</p>
            <h1 className="headline mt-3 text-4xl sm:text-5xl">
              One mind.
              <br />
              Every tool.
            </h1>
            <p className="statement mt-3 max-w-md text-xl text-muted-foreground">
              Ask, research, create, build, execute — from one place.
            </p>
            <ul className="mt-8 grid w-full max-w-xl gap-2 sm:grid-cols-2">
              {STARTERS.map((starter) => (
                <li key={starter}>
                  <button
                    type="button"
                    onClick={() => omni.setDraft(starter)}
                    className="h-full w-full rounded-md border border-line px-3 py-2.5 text-left text-sm text-muted-foreground transition-colors hover:border-line-strong hover:text-foreground"
                  >
                    {starter}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <div className="shrink-0 border-t border-line p-3 sm:p-4">
        <div className="mx-auto max-w-3xl">
          <Composer busy={answering !== null} onSubmit={(input) => void send(input)} />
          <p className="mt-2 text-center text-[11px] text-muted-foreground">
            {engine.connected
              ? "Conversations are saved in your private engine."
              : (engine.problem ?? "Conversations are kept for this visit only.")}
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="h-[calc(100dvh-10.25rem-var(--chrome-extra))] md:h-[calc(100dvh-6.25rem-var(--chrome-extra))]">
      {isMobile ? (
        <>
          {center}
          <Sheet open={sheet !== null} onOpenChange={(open) => !open && setSheet(null)}>
            <SheetContent
              side={sheet === "right" ? "bottom" : "left"}
              className={cn("p-0", sheet === "right" ? "h-[80dvh]" : "w-80")}
            >
              <SheetTitle className="sr-only">
                {sheet === "right" ? "Workspace panel" : "Conversations"}
              </SheetTitle>
              <SheetDescription className="sr-only">Intelligence workspace</SheetDescription>
              {sheet === "right" ? panel : nav}
            </SheetContent>
          </Sheet>
        </>
      ) : (
        <ResizablePanelGroup orientation="horizontal">
          {leftOpen && !rightFull ? (
            <>
              <ResizablePanel id="nav" defaultSize="20%" minSize="14%" maxSize="32%">
                {nav}
              </ResizablePanel>
              <ResizableHandle />
            </>
          ) : null}
          {rightFull ? null : (
            <ResizablePanel id="center" minSize="35%">
              {center}
            </ResizablePanel>
          )}
          {rightOpen ? (
            <>
              {rightFull ? null : <ResizableHandle />}
              <ResizablePanel id="panel" defaultSize={rightFull ? "100%" : "26%"} minSize="18%">
                {panel}
              </ResizablePanel>
            </>
          ) : null}
        </ResizablePanelGroup>
      )}
      <AlertDialog open={deleting !== null} onOpenChange={(next) => !next && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this conversation?</AlertDialogTitle>
            <AlertDialogDescription>
              “{deleting?.title}” is removed from your private engine and cannot be brought back.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (deleting) void remove(deleting);
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

/* ---------- Model comparison ---------- */

export function Compare({ section }: Props) {
  const models = useCollection("models");
  const [picked, setPicked] = useState<string[]>([]);
  const [prompt, setPrompt] = useState("");
  const chosen = models.filter((model) => picked.includes(model.id));

  const run = async () => {
    const result = await services.intelligence.compare({ prompt, modelIds: picked });
    explainUnavailable(result, "Comparison not run");
  };

  return (
    <>
      <ScreenHeader section={section} />
      <div className="grid gap-4 p-4 sm:p-6 lg:grid-cols-[20rem_minmax(0,1fr)] lg:p-8">
        <div className="grid content-start gap-4">
          <Panel title="Models to compare" bodyClassName="p-0">
            {models.length === 0 ? (
              <div className="p-4">
                <p className="text-sm text-muted-foreground">
                  No models are available. Connect a provider to list its models here.
                </p>
                <SectionLink
                  env="control"
                  section="connections"
                  className="mt-3 inline-block text-sm font-medium text-primary hover:underline"
                >
                  Connect a provider
                </SectionLink>
              </div>
            ) : (
              <ul className="divide-y divide-line">
                {models.map((model) => (
                  <li key={model.id}>
                    <label className="flex cursor-pointer items-center gap-3 px-4 py-2.5 hover:bg-accent/50">
                      <Checkbox
                        checked={picked.includes(model.id)}
                        disabled={!picked.includes(model.id) && picked.length >= 3}
                        onCheckedChange={(checked) =>
                          setPicked((current) =>
                            checked
                              ? [...current, model.id]
                              : current.filter((id) => id !== model.id),
                          )
                        }
                      />
                      <span className="min-w-0 flex-1 truncate text-sm">{model.name}</span>
                      <OriginTag origin={model.origin} />
                    </label>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          <Panel title="Shared prompt">
            <label htmlFor="compare-prompt" className="sr-only">
              Prompt
            </label>
            <Textarea
              id="compare-prompt"
              rows={5}
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              placeholder="The same prompt goes to every chosen model"
            />
            <Button
              className="mt-3 w-full"
              disabled={!prompt.trim() || chosen.length < 2}
              onClick={() => void run()}
            >
              Compare
            </Button>
            <div className="mt-3">
              <SessionNote>
                Choose two or three models. Running a comparison needs the model gateway.
              </SessionNote>
            </div>
          </Panel>
        </div>
        <div
          className={cn(
            "grid content-start gap-4",
            chosen.length === 2 && "xl:grid-cols-2",
            chosen.length === 3 && "xl:grid-cols-3",
          )}
        >
          {chosen.length === 0 ? (
            <Panel>
              <EmptyState
                icon={MessagesSquare}
                title="Choose models to compare"
                body="Each chosen model gets its own column so the answers can be read side by side, with cost and speed once they are real."
              />
            </Panel>
          ) : (
            chosen.map((model) => (
              <Panel
                key={model.id}
                title={model.name}
                eyebrow={model.providerName}
                action={<OriginTag origin={model.origin} />}
              >
                <p className="min-h-48 text-sm text-muted-foreground">
                  No answer yet. Nothing is invented while no request can run.
                </p>
                <dl className="grid grid-cols-2 gap-3 border-t border-line pt-3 text-xs text-muted-foreground">
                  <div>
                    <dt>Time</dt>
                    <dd className="font-mono text-foreground">—</dd>
                  </div>
                  <div>
                    <dt>Cost</dt>
                    <dd className="font-mono text-foreground">—</dd>
                  </div>
                </dl>
              </Panel>
            ))
          )}
        </div>
      </div>
    </>
  );
}
