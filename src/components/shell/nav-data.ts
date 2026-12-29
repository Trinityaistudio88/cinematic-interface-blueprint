import { useLocation, useParams } from "@tanstack/react-router";

import {
  getEnvironment,
  getSection,
  type Environment,
  type Section,
} from "@/lib/registry/environments";

/** The environment and screen the owner is currently looking at. */
export function useCurrentScreen(): {
  environment: Environment | undefined;
  section: Section | undefined;
} {
  const params = useParams({ strict: false });
  const pathname = useLocation({ select: (location) => location.pathname });
  const envId = pathname === "/" ? "command" : (params.env ?? "");
  const environment = getEnvironment(envId);
  const section = environment ? getSection(envId, params.section ?? "index") : undefined;
  return { environment, section };
}
