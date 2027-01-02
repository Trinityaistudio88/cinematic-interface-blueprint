/** The one way the browser talks to the owner API, and the result shape every service returns. */
import { z } from "zod";

import type { RequirementId } from "@/lib/registry/requirements";

export type ServiceResult<T> =
  | { ok: true; data: T }
  | {
      ok: false;
      reason: "backend-required" | "not-configured" | "permission-denied" | "failed";
      message: string;
      requires: RequirementId[];
    };

export const API_BASE = "/api/omni/v1";

export function failure(status: number, requires: RequirementId[]): ServiceResult<never> {
  const reason =
    status === 401 || status === 403
      ? "permission-denied"
      : status === 503
        ? "not-configured"
        : "failed";
  const message =
    status === 409
      ? "This record changed elsewhere. Refresh before editing."
      : status === 401
        ? "Your owner session expired. Sign in again."
        : status === 429
          ? "A usage limit was reached."
          : status === 503
            ? "This is not configured on the server yet."
            : "The secure workspace operation could not be completed.";
  return { ok: false, reason, message, requires };
}

export async function apiRequest<T>(
  path: string,
  schema: z.ZodType<T>,
  requires: RequirementId[],
  method = "GET",
  data?: unknown,
): Promise<ServiceResult<T>> {
  try {
    const response = await fetch(API_BASE + path, {
      method,
      credentials: "same-origin",
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(15000),
      ...(data === undefined
        ? {}
        : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) }),
    });
    if (!response.ok) return failure(response.status, requires);
    const result = schema.safeParse(await response.json());
    if (result.success) return { ok: true, data: result.data };
  } catch {
    /* no provider payloads or tokens in errors */
  }
  return { ok: false, reason: "failed", message: "The secure workspace is unavailable.", requires };
}
