import { createFileRoute, notFound, redirect } from "@tanstack/react-router";

import { SectionScreen } from "@/features/generic/section-screen";
import { getEnvironment, getSection } from "@/lib/registry/environments";

export const Route = createFileRoute("/$env/")({
  beforeLoad: ({ params }) => {
    if (params.env === "command") throw redirect({ to: "/" });
    if (!getSection(params.env, "index")) throw notFound();
  },
  head: ({ params }) => {
    const environment = getEnvironment(params.env);
    const title = `${environment?.name ?? "Environment"} — Trinity Omni`;
    const description = environment?.tagline ?? "A Trinity Omni environment.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary" },
      ],
    };
  },
  component: EnvironmentIndex,
});

function EnvironmentIndex() {
  const { env } = Route.useParams();
  const section = getSection(env, "index");
  return section ? <SectionScreen section={section} /> : null;
}
