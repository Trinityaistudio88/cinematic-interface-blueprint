import type { SkillUsageEvent } from "@/lib/contracts";

/** Descriptive evaluation only; never proof of production readiness. */
export function scoreSkillUsage(events: readonly SkillUsageEvent[]): number | null {
  const observed = events.filter((event) => event.origin === "session");
  if (!observed.length) return null;
  const total = observed.reduce((sum, event) => {
    const outcomes = {
      completed: 1,
      "completed-with-corrections": 0.7,
      failed: 0.2,
      rejected: 0.1,
    };
    const rating = event.ownerRating;
    const weight =
      typeof rating === "number" && Number.isFinite(rating)
        ? Math.max(1, Math.min(5, rating)) / 5
        : 0.8;
    return sum + outcomes[event.outcome] * weight;
  }, 0);
  return Math.round((total / observed.length) * 100);
}
