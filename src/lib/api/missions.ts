import { z } from "zod";

import { missionRow, missionStatus, type MissionInput } from "@/lib/contracts/missions";

import { apiRequest } from "./request";

const requires = ["execution-worker", "model-provider"] as const;
const saved = z.object({ saved: z.literal(true) });
const change = (method: string, data: unknown) =>
  apiRequest("/missions", saved, [...requires], method, data);

export const missionService = {
  status: () => apiRequest("/missions/status", missionStatus, [...requires]),
  list: () => apiRequest("/missions", z.array(missionRow), [...requires]),
  create: (input: MissionInput) => change("POST", input),
  cancel: (id: string) => change("PATCH", { id }),
  remove: (id: string) => change("DELETE", { id }),
};
