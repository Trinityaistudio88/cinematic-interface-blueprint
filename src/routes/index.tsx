import { createFileRoute } from "@tanstack/react-router";

import { EnvFrame } from "@/components/shell/env-frame";
import { SectionScreen } from "@/features/generic/section-screen";
import { getEnvironment } from "@/lib/registry/environments";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Omni Command — Trinity Omni" },
      {
        name: "description",
        content:
          "Your executive command center: what needs attention, what is running and what you can do next.",
      },
      { property: "og:title", content: "Omni Command — Trinity Omni" },
      {
        property: "og:description",
        content:
          "Your executive command center: what needs attention, what is running and what you can do next.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CommandIndex,
});

function CommandIndex() {
  const environment = getEnvironment("command");
  const section = environment?.sections[0];
  if (!environment || !section) return null;
  return (
    <EnvFrame environment={environment}>
      <SectionScreen section={section} />
    </EnvFrame>
  );
}
