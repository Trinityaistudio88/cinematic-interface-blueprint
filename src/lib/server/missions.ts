// Server-only: the owner's side of missions. Running them is the background worker's job.
import { z } from "zod";

import { missionInput, missionRef, missionRow } from "../contracts/missions";
import { type Env, type Fetcher, get, json, readJson } from "./http";
import { type FoundationConfig, rpc, rpcFailure } from "./supabase";

const saved = z.object({ saved: z.literal(true) }).strict();

/** Routes under /missions. The caller has already been verified as the owner. */
export async function missionRoute(
  resource: string,
  request: Request,
  env: Env,
  config: FoundationConfig,
  token: string,
  f: Fetcher,
): Promise<Response> {
  const method = request.method;
  if (resource === "/missions/status" && method === "GET")
    return json(200, { configured: get(env, "OMNI_MISSIONS_ENABLED") === "1" });
  let operation: string, args: unknown, output: z.ZodType;
  if (resource === "/missions" && method === "GET") {
    [operation, args, output] = ["list", {}, z.array(missionRow)];
  } else if (resource === "/missions" && method === "POST") {
    args = missionInput.parse(await readJson(request));
    [operation, output] = ["create", saved];
  } else if (resource === "/missions" && (method === "PATCH" || method === "DELETE")) {
    args = missionRef.parse(await readJson(request));
    [operation, output] = [method === "PATCH" ? "cancel" : "delete", saved];
  } else return json(404, { error: "not-found" });
  const res = await rpc(config, f, token, "omni_mission", operation, args);
  if (!res.ok) return rpcFailure(res.status);
  const parsed = output.safeParse(await res.json());
  return parsed.success ? json(200, parsed.data) : json(502, { error: "invalid-storage-response" });
}
