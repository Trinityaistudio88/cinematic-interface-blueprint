/**
 * Truthful status vocabulary. Every feature and every connection shows exactly one of these.
 * "verified-live" may only be reported with verification evidence: see connectionStatus().
 */
export const FEATURE_STATUSES = [
  "ui-ready",
  "backend-required",
  "not-configured",
  "demo-preview",
  "integration-pending",
  "verified-live",
  "failed-verification",
] as const;

export type FeatureStatus = (typeof FEATURE_STATUSES)[number];

export type StatusTone = "neutral" | "active" | "warn" | "ok" | "bad";

export const STATUS_META: Record<
  FeatureStatus,
  { label: string; tone: StatusTone; description: string }
> = {
  "ui-ready": {
    label: "UI ready",
    tone: "neutral",
    description: "The screen works in the interface. Nothing here depends on a live service.",
  },
  "backend-required": {
    label: "Backend required",
    tone: "warn",
    description: "The screen is built. It needs a server-side service that is not implemented yet.",
  },
  "not-configured": {
    label: "Connection not configured",
    tone: "warn",
    description: "No connection has been set up for this yet.",
  },
  "demo-preview": {
    label: "Demo preview",
    tone: "active",
    description: "Sample content for visual review only. It is not real data.",
  },
  "integration-pending": {
    label: "Integration pending",
    tone: "neutral",
    description: "Details are saved as a draft. It cannot be verified until the backend exists.",
  },
  "verified-live": {
    label: "Verified live",
    tone: "ok",
    description: "A real verification succeeded against the live service.",
  },
  "failed-verification": {
    label: "Failed verification",
    tone: "bad",
    description: "A real verification was attempted and failed.",
  },
};

/** Where a record came from. Demo and example records are never real data. */
export type Origin = "session" | "demo" | "example" | "persisted";

export interface Verification {
  ok: boolean;
  verifiedAt: string;
  detail?: string;
}

/**
 * Status of a connection record. A connection is only "verified-live" when a real
 * verification result says so; demo records are always "demo-preview".
 */
export function connectionStatus(connection: {
  origin: Origin;
  verification: Verification | null;
}): FeatureStatus {
  if (connection.origin !== "session") return "demo-preview";
  if (connection.verification) {
    return connection.verification.ok ? "verified-live" : "failed-verification";
  }
  return "integration-pending";
}
