import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect } from "react";
import { useOwnerSession } from "@/hooks/use-foundation";
import { services } from "@/lib/api/client";
import { omni } from "@/lib/store/omni-store";

/** Keeps the signed-in owner's saved conversations in the session store. */
export function useSavedConversations() {
  const session = useOwnerSession();
  const client = useQueryClient();
  const owner = session.data?.ok === true && session.data.data.mode === "owner";
  const saved = useQuery({
    queryKey: ["engine", "conversations"],
    queryFn: services.intelligence.listConversations,
    enabled: owner,
    retry: false,
  });
  const connected = owner && saved.data?.ok === true;
  const status = useQuery({
    queryKey: ["engine", "status"],
    queryFn: services.intelligence.status,
    enabled: connected,
    retry: false,
  });
  useEffect(() => {
    if (owner && saved.data?.ok) omni.replacePersistedConversations(saved.data.data);
    else if (session.data !== undefined && !owner) omni.replacePersistedConversations([]);
  }, [owner, saved.data, session.data]);
  // Call after every send and delete, so a later visit to the screen never starts from an old list.
  const refresh = useCallback(
    () => void client.invalidateQueries({ queryKey: ["engine", "conversations"] }),
    [client],
  );
  return {
    refresh,
    connected,
    model:
      connected && status.data?.ok && status.data.data.modelReady ? status.data.data.model : null,
    problem: owner && saved.data?.ok === false ? saved.data.message : null,
  };
}
