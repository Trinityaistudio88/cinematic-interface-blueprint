import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { services } from "@/lib/api/client";
import { omni } from "@/lib/store/omni-store";

export function useOwnerSession() {
  // Lazy route trees can hydrate after the shell has fetched session status.
  // Keep each component's first client render identical to SSR.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const result = useQuery({
    queryKey: ["foundation", "session"],
    queryFn: services.foundation.session,
    enabled: mounted,
    staleTime: 30000,
    refetchInterval: 30000,
    retry: false,
  });
  return { ...result, data: mounted ? result.data : undefined };
}
export function useFoundationProjects() {
  const session = useOwnerSession();
  const owner = session.data?.ok === true && session.data.data.mode === "owner";
  const projects = useQuery({
    queryKey: ["foundation", "projects"],
    queryFn: services.foundation.listProjects,
    enabled: owner,
    retry: false,
  });
  const client = useQueryClient();
  useEffect(() => {
    if (owner && projects.data?.ok)
      omni.replacePersisted(
        "projects",
        projects.data.data.map((p) => ({ ...p, origin: "persisted" as const })),
      );
    else if ((session.data !== undefined && !owner) || projects.data?.ok === false)
      omni.replacePersisted("projects", []);
  }, [owner, projects.data, session.data]);
  useEffect(() => {
    if (session.data?.ok === false && session.data.reason === "permission-denied") {
      client.removeQueries({ queryKey: ["foundation", "projects"] });
      client.removeQueries({ queryKey: ["foundation", "memory"] });
      window.location.assign("/api/omni/v1/auth/login");
    }
  }, [session.data, client]);
  return { session, owner, projects };
}
