import { cn } from "@/lib/utils";

/** The Trinity Omni mark: an aperture ring with an orange core. */
export function OmniMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={cn("size-7", className)} aria-hidden>
      <circle cx="32" cy="32" r="20" fill="none" stroke="currentColor" strokeWidth="6" />
      <circle cx="32" cy="32" r="7" className="fill-primary" />
    </svg>
  );
}

export function OmniWordmark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "font-display text-[15px] leading-none font-extrabold tracking-tight uppercase",
        className,
      )}
    >
      Trinity <span className="text-primary">Omni</span>
    </span>
  );
}
