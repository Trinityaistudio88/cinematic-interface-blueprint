import type { LucideIcon } from "lucide-react";
import { ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";
import { toast } from "sonner";

import type { ServiceResult } from "@/lib/api/client";
import { type FeatureStatus, type Origin, STATUS_META, type StatusTone } from "@/lib/contracts";
import { REQUIREMENTS, type RequirementId } from "@/lib/registry/requirements";
import { cn } from "@/lib/utils";
import { SectionLink } from "./section-link";

const TONE: Record<StatusTone, string> = {
  neutral: "border-line-strong text-muted-foreground",
  active: "border-primary/60 text-primary",
  warn: "border-warning/50 text-warning",
  ok: "border-success/50 text-success",
  bad: "border-destructive/60 text-destructive",
};
const DOT: Record<StatusTone, string> = {
  neutral: "bg-muted-foreground",
  active: "bg-primary",
  warn: "bg-warning",
  ok: "bg-success",
  bad: "bg-destructive",
};

export function StatusBadge({ status, className }: { status: FeatureStatus; className?: string }) {
  const meta = STATUS_META[status];
  return (
    <span
      title={meta.description}
      className={cn(
        "inline-flex h-6 shrink-0 items-center gap-1.5 rounded-sm border px-2 text-[11px] font-medium tracking-wide whitespace-nowrap",
        TONE[meta.tone],
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", DOT[meta.tone])} aria-hidden />
      {meta.label}
    </span>
  );
}

/** Marks records that are not the owner's real data. */
export function OriginTag({ origin }: { origin: Origin }) {
  if (origin === "persisted")
    return (
      <span className="rounded-sm border border-success px-1.5 py-0.5 text-[10px] font-medium text-success uppercase">
        Saved
      </span>
    );
  if (origin === "session") {
    return (
      <span className="rounded-sm border border-line-strong px-1.5 py-0.5 text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
        This session
      </span>
    );
  }
  return (
    <span className="rounded-sm border border-primary/60 px-1.5 py-0.5 text-[10px] font-medium tracking-wider text-primary uppercase">
      {origin === "demo" ? "Demo" : "Example"}
    </span>
  );
}

export function Tag({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-sm border border-line px-1.5 py-0.5 text-[11px] text-muted-foreground",
        className,
      )}
    >
      {children}
    </span>
  );
}

export function PageHeader({
  eyebrow,
  title,
  summary,
  status,
  actions,
}: {
  eyebrow: string;
  title: string;
  summary: string;
  status?: FeatureStatus;
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-4 border-b border-line px-4 py-5 sm:px-6 lg:flex-row lg:items-end lg:justify-between lg:px-8 lg:py-6">
      <div className="min-w-0">
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="headline mt-2 text-3xl sm:text-4xl">{title}</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{summary}</p>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        {status ? <StatusBadge status={status} /> : null}
        {actions}
      </div>
    </header>
  );
}

export function Panel({
  title,
  eyebrow,
  action,
  children,
  className,
  bodyClassName,
}: {
  title?: string;
  eyebrow?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section
      className={cn("flex min-w-0 flex-col rounded-md border border-line bg-surface", className)}
    >
      {title || action ? (
        <div className="flex min-h-11 items-center justify-between gap-3 border-b border-line px-4 py-2">
          <div className="min-w-0">
            {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
            {title ? <h2 className="truncate text-sm font-semibold">{title}</h2> : null}
          </div>
          {action ? <div className="flex shrink-0 items-center gap-2">{action}</div> : null}
        </div>
      ) : null}
      <div className={cn("min-w-0 flex-1 p-4", bodyClassName)}>{children}</div>
    </section>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  body,
  action,
  className,
}: {
  icon: LucideIcon;
  title: string;
  body: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn("flex flex-col items-center justify-center px-6 py-12 text-center", className)}
    >
      <div className="flex size-11 items-center justify-center rounded-full border border-line-strong">
        <Icon className="size-5 text-muted-foreground" aria-hidden />
      </div>
      <p className="mt-4 font-display text-base font-extrabold tracking-tight">{title}</p>
      <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">{body}</p>
      {action ? <div className="mt-5 flex flex-wrap justify-center gap-2">{action}</div> : null}
    </div>
  );
}

/** What a screen still needs before it can go live, each with the place to set it up. */
export function RequirementList({
  requires,
  compact,
}: {
  requires: RequirementId[];
  compact?: boolean;
}) {
  if (requires.length === 0) {
    return <p className="text-sm text-muted-foreground">Nothing else is needed for this screen.</p>;
  }
  return (
    <ul className="divide-y divide-line">
      {requires.map((id) => {
        const requirement = REQUIREMENTS[id];
        return (
          <li
            key={id}
            className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 py-2.5 first:pt-0 last:pb-0"
          >
            <div className="min-w-0">
              <p className="text-sm font-medium">{requirement.label}</p>
              {compact ? null : (
                <p className="mt-0.5 text-xs text-muted-foreground">{requirement.detail}</p>
              )}
            </div>
            {requirement.template ? (
              <SectionLink
                env="control"
                section="connections"
                className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-primary hover:underline"
              >
                Connect <ArrowUpRight className="size-3" aria-hidden />
              </SectionLink>
            ) : (
              <span className="shrink-0 text-xs text-muted-foreground">Later stage</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** Tell the owner plainly why an action did not happen. Never reports success. */
export function explainUnavailable<T>(result: ServiceResult<T>, title = "Not available yet"): void {
  if (result.ok) return;
  const needs = result.requires.map((id) => REQUIREMENTS[id].label).join(", ");
  toast(title, {
    description: needs ? `${result.message} Needs: ${needs}.` : result.message,
    duration: 7000,
  });
}

export function SessionNote({ children }: { children?: ReactNode }) {
  return (
    <p className="text-xs text-muted-foreground">
      {children ?? "Kept for this visit only. Permanent storage arrives with the backend."}
    </p>
  );
}

export function Field({
  label,
  hint,
  htmlFor,
  children,
}: {
  label: string;
  hint?: string;
  htmlFor?: string;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-1.5">
      <label
        htmlFor={htmlFor}
        className="text-xs font-medium tracking-wide text-muted-foreground uppercase"
      >
        {label}
      </label>
      {children}
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export function Monogram({ name, active }: { name: string; active?: boolean }) {
  const letters = name
    .split(/[\s-]+/)
    .map((part) => part[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-9 shrink-0 items-center justify-center rounded-sm border font-display text-xs font-extrabold",
        active
          ? "border-primary bg-primary text-primary-foreground"
          : "border-line-strong bg-background text-foreground",
      )}
    >
      {letters}
    </span>
  );
}

export function formatWhen(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}
