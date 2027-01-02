import { z } from "zod";

import { uuid } from "./foundation";

export const missionInput = z
  .object({
    id: uuid,
    projectId: uuid.nullable(),
    title: z.string().trim().min(1).max(160),
    goal: z.string().trim().min(1).max(8000),
  })
  .strict();
export const missionRow = missionInput
  .extend({
    status: z.enum(["queued", "running", "done", "failed", "cancelled"]),
    result: z.string().max(200_000).nullable(),
    error: z.string().max(300).nullable(),
    createdAt: z.string().datetime({ offset: true }),
  })
  .strict();
export const missionRef = z.object({ id: uuid }).strict();
export const missionStatus = z.object({ configured: z.boolean() }).strict();
export type MissionInput = z.infer<typeof missionInput>;
export type MissionRow = z.infer<typeof missionRow>;
