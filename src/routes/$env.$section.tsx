import { createFileRoute, Link, notFound } from "@tanstack/react-router";

import { SectionScreen } from "@/features/generic/section-screen";
import { getEnvironment, getSection } from "@/lib/registry/environments";

export const Route = createFileRoute("/$env/$section")({
  beforeLoad: ({ params }) => {
    if (params.section === "index" || !getSection(params.env, params.section)) throw notFound();
  },
  head: ({ params }) => {
    const section = getSection(params.env, params.section);
    const environment = getEnvironment(params.env);
    const title = section
      ? `${section.title} — ${environment?.name ?? "Trinity Omni"}`
      : "Screen not found — Trinity Omni";
    const description = section?.summary ?? "This screen does not exist.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary" },
        ...(section ? [] : [{ name: "robots", content: "noindex" }]),
      ],
    };
  },
  component: SectionRoute,
  notFoundComponent: SectionNotFound,
});

function SectionRoute() {
  const { env, section: sectionId } = Route.useParams();
  const section = getSection(env, sectionId);
  return section ? <SectionScreen key={section.featureId} section={section} /> : null;
}

function SectionNotFound() {
  const { env } = Route.useParams();
  return (
    <div className="flex min-h-[60vh] items-center justify-center p-6 text-center">
      <div>
        <p className="eyebrow">Not found</p>
        <h1 className="headline mt-3 text-3xl">This screen does not exist</h1>
        <Link
          to="/$env"
          params={{ env }}
          className="mt-6 inline-block text-sm text-primary hover:underline"
        >
          Back to the environment
        </Link>
      </div>
    </div>
  );
}
