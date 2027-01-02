import {
  ArrowUp,
  AtSign,
  Bot,
  ChevronDown,
  Maximize2,
  Mic,
  Minimize2,
  Paperclip,
  Slash,
  Square,
  Wrench,
  X,
  Zap,
} from "lucide-react";
import { type KeyboardEvent, useEffect, useMemo, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useDictation } from "@/hooks/use-dictation";
import { inferMode, MODES, type ModeId, suggestSlashCommands } from "@/lib/registry/commands";
import { omni, useCollection, useOmniState } from "@/lib/store/omni-store";
import { cn } from "@/lib/utils";

export interface ComposerSubmit {
  text: string;
  mode: Exclude<ModeId, "auto">;
  modeWasAutomatic: boolean;
  attachments: string[];
  skills: string[];
  tools: string[];
  agent: string | null;
}

interface Suggestion {
  key: string;
  insert: string;
  label: string;
  detail: string;
  group: string;
}

const chip =
  "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-sm border border-line px-2 text-xs text-muted-foreground transition-colors hover:border-line-strong hover:text-foreground";

function MultiPicker({
  icon: Icon,
  label,
  empty,
  options,
  selected,
  onChange,
}: {
  icon: typeof Zap;
  label: string;
  empty: string;
  options: Array<{ id: string; name: string; note: string }>;
  selected: string[];
  onChange: (next: string[]) => void;
}) {
  return (
    <Popover>
      <PopoverTrigger
        className={cn(chip, selected.length > 0 && "border-primary text-primary")}
        aria-label={`Select ${label.toLowerCase()}`}
      >
        <Icon className="size-3.5" aria-hidden />
        {label}
        {selected.length > 0 ? <span className="font-mono">{selected.length}</span> : null}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-72 p-0">
        <p className="eyebrow border-b border-line px-3 py-2.5">{label}</p>
        {options.length === 0 ? (
          <p className="px-3 py-4 text-sm text-muted-foreground">{empty}</p>
        ) : (
          <ul className="max-h-64 overflow-y-auto p-1.5">
            {options.map((option) => {
              const checked = selected.includes(option.name);
              return (
                <li key={option.id}>
                  <label className="flex cursor-pointer items-start gap-2.5 rounded-sm px-2 py-2 hover:bg-accent">
                    <Checkbox
                      checked={checked}
                      onCheckedChange={() =>
                        onChange(
                          checked
                            ? selected.filter((name) => name !== option.name)
                            : [...selected, option.name],
                        )
                      }
                      className="mt-0.5"
                    />
                    <span className="min-w-0">
                      <span className="block truncate text-sm">{option.name}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {option.note}
                      </span>
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        )}
        <p className="border-t border-line px-3 py-2 text-xs text-muted-foreground">
          Left empty, the system chooses automatically.
        </p>
      </PopoverContent>
    </Popover>
  );
}

/** The universal intelligence composer: minimal by default, expandable on demand. */
export function Composer({
  onSubmit,
  autoFocus,
  busy = false,
}: {
  onSubmit: (input: ComposerSubmit) => void;
  autoFocus?: boolean;
  busy?: boolean;
}) {
  const { draft, activeModelId } = useOmniState();
  const models = useCollection("models");
  const skills = useCollection("skills");
  const agents = useCollection("agents");
  const projects = useCollection("projects");
  const plugins = useCollection("plugins");
  const artifacts = useCollection("artifacts");
  const conversations = useCollection("conversations");
  const connections = useCollection("connections");
  const memory = useCollection("memory");

  const [text, setText] = useState("");
  const [mode, setMode] = useState<ModeId>("auto");
  const [expanded, setExpanded] = useState(false);
  const [attachments, setAttachments] = useState<string[]>([]);
  const [pickedSkills, setPickedSkills] = useState<string[]>([]);
  const [pickedTools, setPickedTools] = useState<string[]>([]);
  const [agent, setAgent] = useState<string | null>(null);
  const [highlight, setHighlight] = useState(0);
  const [dismissed, setDismissed] = useState(false);
  const input = useRef<HTMLTextAreaElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const dictation = useDictation((phrase) =>
    setText((current) => (current ? `${current} ${phrase}` : phrase)),
  );

  useEffect(() => {
    if (draft) {
      setText(draft);
      omni.setDraft("");
      input.current?.focus();
    }
  }, [draft]);

  const activeModel = models.find((model) => model.id === activeModelId);
  const effectiveMode = mode === "auto" ? inferMode(text) : mode;

  const suggestions = useMemo<Suggestion[]>(() => {
    if (dismissed) return [];
    if (/^\/\S*$/.test(text)) {
      return suggestSlashCommands(text).map((entry) => ({
        key: entry.command,
        insert: `${entry.command} `,
        label: entry.command,
        detail: entry.capability.summary,
        group: "Commands",
      }));
    }
    const mention = /(^|\s)@([^\s@]*)$/.exec(text);
    if (!mention) return [];
    const needle = (mention[2] ?? "").toLowerCase();
    const pool: Array<[string, string[]]> = [
      ["Agents", agents.map((item) => item.name)],
      ["Projects", projects.map((item) => item.name)],
      ["Skills", skills.map((item) => item.name)],
      ["Plugins", plugins.map((item) => item.name)],
      ["Artifacts", artifacts.map((item) => item.title)],
      ["Conversations", conversations.map((item) => item.title)],
      ["Services", connections.map((item) => item.name)],
      ["Memory", memory.map((item) => item.title)],
    ];
    const out: Suggestion[] = [];
    for (const [group, names] of pool) {
      for (const name of names) {
        if (name.toLowerCase().includes(needle)) {
          out.push({
            key: `${group}:${name}`,
            insert: `@${name.replace(/\s+/g, "-")} `,
            label: name,
            detail: group,
            group,
          });
        }
      }
    }
    return out.slice(0, 8);
  }, [
    text,
    dismissed,
    agents,
    projects,
    skills,
    plugins,
    artifacts,
    conversations,
    connections,
    memory,
  ]);

  const apply = (suggestion: Suggestion) => {
    setText((current) =>
      suggestion.group === "Commands"
        ? suggestion.insert
        : current.replace(/@([^\s@]*)$/, suggestion.insert),
    );
    setHighlight(0);
    input.current?.focus();
  };

  const submit = () => {
    const value = text.trim();
    if (!value || busy) return;
    dictation.stop();
    onSubmit({
      text: value,
      mode: effectiveMode,
      modeWasAutomatic: mode === "auto",
      attachments,
      skills: pickedSkills,
      tools: pickedTools,
      agent,
    });
    setText("");
    setAttachments([]);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (suggestions.length > 0) {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        const step = event.key === "ArrowDown" ? 1 : -1;
        setHighlight((current) => (current + step + suggestions.length) % suggestions.length);
        return;
      }
      if (event.key === "Enter" || event.key === "Tab") {
        const pick = suggestions[highlight] ?? suggestions[0];
        if (pick) {
          event.preventDefault();
          apply(pick);
          return;
        }
      }
      if (event.key === "Escape") {
        setDismissed(true);
        return;
      }
    }
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      submit();
    }
  };

  const modeMeta = MODES.find((entry) => entry.id === mode);
  const effectiveLabel = MODES.find((entry) => entry.id === effectiveMode)?.label ?? "";

  return (
    <div className="relative">
      {suggestions.length > 0 ? (
        <ul
          role="listbox"
          aria-label="Suggestions"
          className="absolute inset-x-0 bottom-full z-30 mb-2 max-h-72 overflow-y-auto rounded-md border border-line-strong bg-popover p-1.5 shadow-2xl"
        >
          {suggestions.map((suggestion, index) => (
            <li key={suggestion.key} role="option" aria-selected={index === highlight}>
              <button
                type="button"
                onMouseEnter={() => setHighlight(index)}
                onClick={() => apply(suggestion)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-sm px-2.5 py-2 text-left text-sm",
                  index === highlight && "bg-accent",
                )}
              >
                <span
                  className={cn(
                    "shrink-0",
                    suggestion.group === "Commands"
                      ? "w-24 font-mono text-xs text-primary"
                      : "max-w-48 truncate font-medium",
                  )}
                >
                  {suggestion.label}
                </span>
                <span className="min-w-0 flex-1 truncate text-muted-foreground">
                  {suggestion.detail}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      <div className="rounded-md border border-line-strong bg-surface transition-colors focus-within:border-primary">
        {attachments.length > 0 ? (
          <ul className="flex flex-wrap gap-1.5 px-3 pt-3">
            {attachments.map((name) => (
              <li
                key={name}
                className="inline-flex items-center gap-1.5 rounded-sm border border-line px-2 py-1 text-xs"
              >
                <Paperclip className="size-3" aria-hidden />
                <span className="max-w-40 truncate">{name}</span>
                <button
                  type="button"
                  onClick={() =>
                    setAttachments((current) => current.filter((item) => item !== name))
                  }
                  aria-label={`Remove ${name}`}
                >
                  <X className="size-3" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        <label htmlFor="composer-input" className="sr-only">
          Message
        </label>
        <textarea
          id="composer-input"
          ref={input}
          autoFocus={autoFocus}
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setDismissed(false);
            setHighlight(0);
          }}
          onKeyDown={onKeyDown}
          onPaste={(event) => {
            const files = Array.from(event.clipboardData.files);
            if (files.length > 0)
              setAttachments((current) => [
                ...current,
                ...files.map((file) => file.name || "Pasted image"),
              ]);
          }}
          rows={expanded ? 10 : 2}
          placeholder="Ask, or type / for commands and @ to reference something"
          className="block w-full resize-none bg-transparent px-4 pt-3.5 pb-1 text-[15px] leading-relaxed outline-hidden placeholder:text-muted-foreground"
        />
        <div className="flex items-center gap-1.5 overflow-x-auto px-3 pt-1 pb-3">
          <Popover>
            <PopoverTrigger
              className={cn(chip, "border-line-strong text-foreground")}
              aria-label="Operating mode"
            >
              <span className="size-1.5 rounded-full bg-primary" aria-hidden />
              {mode === "auto" ? `Auto · ${effectiveLabel}` : modeMeta?.label}
              <ChevronDown className="size-3" aria-hidden />
            </PopoverTrigger>
            <PopoverContent align="start" className="w-80 p-1.5">
              <ul>
                {MODES.map((entry) => (
                  <li key={entry.id}>
                    <button
                      type="button"
                      onClick={() => setMode(entry.id)}
                      aria-pressed={mode === entry.id}
                      className={cn(
                        "flex w-full items-baseline gap-3 rounded-sm px-2.5 py-2 text-left hover:bg-accent",
                        mode === entry.id && "bg-accent",
                      )}
                    >
                      <span
                        className={cn(
                          "w-20 shrink-0 text-sm font-medium",
                          mode === entry.id && "text-primary",
                        )}
                      >
                        {entry.label}
                      </span>
                      <span className="text-xs text-muted-foreground">{entry.hint}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </PopoverContent>
          </Popover>

          <MultiPicker
            icon={Zap}
            label="Skills"
            empty="No skills installed yet. Add one in Control."
            options={skills.map((skill) => ({
              id: skill.id,
              name: skill.name,
              note: skill.description,
            }))}
            selected={pickedSkills}
            onChange={setPickedSkills}
          />
          <MultiPicker
            icon={Wrench}
            label="Tools"
            empty="No services connected yet. Tools come from connections."
            options={connections.map((connection) => ({
              id: connection.id,
              name: connection.name,
              note: connection.protocol,
            }))}
            selected={pickedTools}
            onChange={setPickedTools}
          />

          <Popover>
            <PopoverTrigger
              className={cn(chip, agent && "border-primary text-primary")}
              aria-label="Select agent"
            >
              <Bot className="size-3.5" aria-hidden />
              {agent ?? "Agent"}
            </PopoverTrigger>
            <PopoverContent align="start" className="w-64 p-1.5">
              {agents.length === 0 ? (
                <p className="px-2 py-3 text-sm text-muted-foreground">
                  No AI employees yet. Create one in Automation.
                </p>
              ) : (
                <ul>
                  <li>
                    <button
                      type="button"
                      onClick={() => setAgent(null)}
                      className="w-full rounded-sm px-2.5 py-2 text-left text-sm hover:bg-accent"
                    >
                      No agent
                    </button>
                  </li>
                  {agents.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => setAgent(item.name)}
                        className={cn(
                          "w-full rounded-sm px-2.5 py-2 text-left text-sm hover:bg-accent",
                          agent === item.name && "text-primary",
                        )}
                      >
                        {item.name}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </PopoverContent>
          </Popover>

          <span className="hidden truncate px-1 text-xs text-muted-foreground lg:inline">
            {activeModel ? activeModel.name : "No model connected"}
          </span>

          <div className="ml-auto flex shrink-0 items-center gap-0.5">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Insert command"
              onClick={() => {
                setText("/");
                setDismissed(false);
                input.current?.focus();
              }}
            >
              <Slash />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Reference something"
              onClick={() => {
                setText((current) => `${current}${current && !current.endsWith(" ") ? " " : ""}@`);
                setDismissed(false);
                input.current?.focus();
              }}
            >
              <AtSign />
            </Button>
            <input
              ref={fileInput}
              type="file"
              multiple
              className="sr-only"
              tabIndex={-1}
              aria-hidden
              onChange={(event) => {
                const names = Array.from(event.target.files ?? []).map((file) => file.name);
                setAttachments((current) => [...current, ...names]);
                event.target.value = "";
              }}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Attach files"
              onClick={() => fileInput.current?.click()}
            >
              <Paperclip />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={dictation.listening ? "Stop dictation" : "Dictate"}
              disabled={!dictation.supported}
              title={dictation.supported ? "Dictate" : "This browser has no built-in dictation"}
              className={cn(dictation.listening && "text-primary")}
              onClick={dictation.listening ? dictation.stop : dictation.start}
            >
              {dictation.listening ? <Square /> : <Mic />}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={expanded ? "Shrink composer" : "Expand composer"}
              onClick={() => setExpanded((current) => !current)}
            >
              {expanded ? <Minimize2 /> : <Maximize2 />}
            </Button>
            <Button
              type="button"
              size="icon-sm"
              className="ml-1"
              disabled={busy || !text.trim()}
              onClick={submit}
              aria-label="Send"
            >
              <ArrowUp />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
