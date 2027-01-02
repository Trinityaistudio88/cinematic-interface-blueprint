import { useQuery } from "@tanstack/react-query";

import { services } from "@/lib/api/client";

import { useOwnerSession } from "./use-foundation";

/** True once the owner is signed in and the server holds a GitHub token. */
export function useGithubLive() {
  const session = useOwnerSession();
  const owner = session.data?.ok === true && session.data.data.mode === "owner";
  const status = useQuery({
    queryKey: ["github", "status"],
    queryFn: services.github.status,
    enabled: owner,
    retry: false,
  });
  return owner && status.data?.ok === true && status.data.data.configured;
}
