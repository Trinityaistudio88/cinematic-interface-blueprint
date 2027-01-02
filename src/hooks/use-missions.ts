import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { toast } from "sonner";

import { services } from "@/lib/api/client";
import type { ServiceResult } from "@/lib/api/request";
import type { Mission, MissionStatus } from "@/lib/contracts";
import type { MissionInput, MissionRow } from "@/lib/contracts/missions";
import { omni } from "@/lib/store/omni-store";

import { useOwnerSession } from "./use-foundation";

const STATUS: Record<MissionRow["status"], MissionStatus> = {
  queued: "queued",
  running: "running",
  done: "completed",
  failed: "failed",
  cancelled: "cancelled",
};

export const toMission = (row: MissionRow): Mission => ({
  id: row.id,
  title: row.title,
  objective: row.goal,
  mode: "mission",
  agentId: null,
  projectId: row.projectId,
  status: STATUS[row.status],
  schedule: null,
  steps: [],
  result: row.result ?? row.error,
  origin: "persisted",
  createdAt: row.createdAt,
});

/** Server missions, mirrored into the session store and polled while any is still open. */
export function useMissions() {
  const session = useOwnerSession();
  const owner = session.data?.ok === true && session.data.data.mode === "owner";
  const status = useQuery({
    queryKey: ["missions", "status"],
    queryFn: services.liveMissions.status,
    enabled: owner,
    retry: false,
  });
  const live = owner && status.data?.ok === true && status.data.data.configured;
  const list = useQuery({
    queryKey: ["missions", "list"],
    queryFn: services.liveMissions.list,
    enabled: live,
    retry: false,
    refetchInterval: (query) => {
      const data = query.state.data;
      const open = data?.ok && data.data.some((m) => ["queued", "running"].includes(m.status));
      return open ? 5000 : false;
    },
  });
  useEffect(() => {
    if (!owner) omni.replacePersisted("missions", []);
    else if (list.data?.ok) omni.replacePersisted("missions", list.data.data.map(toMission));
  }, [owner, list.data]);

  const queries = useQueryClient();
  const settle = async (action: Promise<ServiceResult<unknown>>) => {
    const result = await action;
    if (!result.ok) toast.error(result.message);
    await queries.invalidateQueries({ queryKey: ["missions", "list"] });
    return result.ok;
  };
  return {
    live,
    create: (input: MissionInput) => settle(services.liveMissions.create(input)),
    cancel: (id: string) => settle(services.liveMissions.cancel(id)),
    remove: async (id: string) => {
      if (!window.confirm("Permanently delete this mission and its result?")) return false;
      const done = await settle(services.liveMissions.remove(id));
      if (done) omni.remove("missions", id);
      return done;
    },
  };
}
