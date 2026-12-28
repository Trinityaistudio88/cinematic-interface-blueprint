/** Regenerates docs/FEATURE_REGISTRY.md from the screen registry. Run: bun scripts/generate-feature-registry.ts */
import { writeFileSync } from "node:fs";

import { STATUS_META } from "../src/lib/contracts/status.ts";
import { ENVIRONMENTS } from "../src/lib/registry/environments.ts";
import { REQUIREMENTS } from "../src/lib/registry/requirements.ts";

const lines: string[] = [
  "# Feature registry",
  "",
  "Generated from `src/lib/registry/environments.ts` by `bun scripts/generate-feature-registry.ts`. Do not edit by hand.",
  "",
  "IDs are stable and append-only: add new screens at the end of an environment's list.",
  "",
  "These are registered interface routes, not certified features. Backend-required and not-configured entries remain unavailable until independently verified.",
  "Evidence: registry validation in src/test/prompt05.test.ts. Browser and live backend certification are separate gates.",
  "",
];
for (const environment of ENVIRONMENTS) {
  lines.push(
    `## ${environment.name}`,
    "",
    "| ID | Screen | Route | In-app status | Needs | View |",
    "| --- | --- | --- | --- | --- | --- |",
  );
  for (const section of environment.sections) {
    const route =
      section.id === "index"
        ? environment.id === "command"
          ? "/"
          : `/${environment.id}`
        : `/${environment.id}/${section.id}`;
    const needs = section.requires.map((id) => REQUIREMENTS[id].label).join(", ") || "Nothing";
    const view = section.view.type === "custom" ? `custom: ${section.view.key}` : section.view.type;
    lines.push(
      `| ${section.featureId} | ${section.title} | \`${route}\` | ${STATUS_META[section.status].label} | ${needs} | ${view} |`,
    );
  }
  lines.push("");
}
writeFileSync("docs/FEATURE_REGISTRY.md", lines.join("\n"));
console.log(
  `Wrote ${ENVIRONMENTS.reduce((sum, environment) => sum + environment.sections.length, 0)} features`,
);
