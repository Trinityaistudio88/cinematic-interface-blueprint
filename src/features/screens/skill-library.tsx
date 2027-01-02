import { Check, Plus } from "lucide-react";
import { toast } from "sonner";

import { Panel } from "@/components/omni/primitives";
import { Button } from "@/components/ui/button";
import { LIBRARY_SOURCE, type LibrarySkill, SKILL_LIBRARY } from "@/lib/skills/library";
import { newId, omni, useCollection } from "@/lib/store/omni-store";

function addToSession(skill: LibrarySkill): void {
  omni.add("skills", {
    id: newId("skill"),
    name: skill.name,
    description: skill.description,
    version: skill.version,
    source: LIBRARY_SOURCE,
    author: skill.author,
    license: skill.license,
    installStatus: skill.hasScripts ? "quarantined" : "enabled",
    requiredTools: skill.requiredTools,
    permissions: [],
    dependencies: skill.dependencies,
    hasScripts: skill.hasScripts,
    scope: "global",
    activation: "automatic",
    assignedAgents: [],
    assignedProjects: [],
    securityReview: "not-reviewed",
    testStatus: "untested",
    body: skill.body,
    history: [],
    origin: "session",
    updatedAt: new Date().toISOString(),
  });
}

export function SkillLibrary() {
  const installed = useCollection("skills");
  const names = new Set(
    installed.filter((item) => item.source === LIBRARY_SOURCE).map((item) => item.name),
  );
  const missing = SKILL_LIBRARY.filter((skill) => !names.has(skill.name));

  return (
    <Panel
      title="Ready-made skills"
      eyebrow={`${SKILL_LIBRARY.length - missing.length} of ${SKILL_LIBRARY.length} added`}
      action={
        <Button
          size="sm"
          disabled={missing.length === 0}
          onClick={() => {
            missing.forEach(addToSession);
            toast(`${missing.length} skills added for this visit`);
          }}
        >
          <Plus /> Add all
        </Button>
      }
    >
      <p className="mb-4 text-sm text-muted-foreground">
        Tap Add to put a skill in your library. Added skills last for this visit, and they start
        working once an agent runtime is connected.
      </p>
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {SKILL_LIBRARY.map((skill) => {
          const added = names.has(skill.name);
          return (
            <li key={skill.name} className="flex flex-col gap-2 rounded-sm border border-line p-3">
              <h3 className="text-sm font-medium">{skill.title}</h3>
              <p className="text-xs text-muted-foreground">{skill.description}</p>
              <details className="text-xs">
                <summary className="cursor-pointer">What it needs</summary>
                <p className="mt-1 text-muted-foreground">{skill.needs}</p>
              </details>
              <Button
                size="sm"
                variant="outline"
                className="mt-auto self-start"
                disabled={added}
                aria-label={`${added ? "Added" : "Add"} ${skill.title}`}
                onClick={() => {
                  addToSession(skill);
                  toast(`${skill.title} added for this visit`);
                }}
              >
                {added ? <Check /> : <Plus />} {added ? "Added" : "Add"}
              </Button>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}
