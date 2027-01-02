import { useState } from "react";
import { ExternalLink } from "lucide-react";
import { Panel } from "@/components/omni/primitives";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { DIRECTORY_CHECKED, SKILL_DIRECTORY } from "@/lib/skills/directory";

const CATEGORIES = ["All", ...new Set(SKILL_DIRECTORY.map((entry) => entry.category))];

export function SkillDirectory() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const needle = query.trim().toLowerCase();
  const shown = SKILL_DIRECTORY.filter(
    (entry) =>
      (category === "All" || entry.category === category) &&
      `${entry.name} ${entry.summary} ${entry.repo}`.toLowerCase().includes(needle),
  );

  return (
    <Panel title="More skills on GitHub" eyebrow={`${shown.length} of ${SKILL_DIRECTORY.length}`}>
      <div className="space-y-4 p-4">
        <p className="text-sm text-muted-foreground">
          Other people's skills and tools. Nothing here is installed or tested. Matched by name on{" "}
          {DIRECTORY_CHECKED}; check the licence and scan a skill before you install it.
        </p>
        <Input
          type="search"
          aria-label="Search the skill directory"
          placeholder="Search, for example: video, SEO, Blender"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((name) => (
            <Button
              key={name}
              size="sm"
              variant={name === category ? "default" : "outline"}
              aria-pressed={name === category}
              onClick={() => setCategory(name)}
            >
              {name}
            </Button>
          ))}
        </div>
        {shown.length === 0 ? (
          <p className="text-sm text-muted-foreground">No match. Try another word.</p>
        ) : (
          <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {shown.map((entry) => (
              <li key={entry.repo} className="flex flex-col gap-2 rounded-sm border p-3">
                <h3 className="text-sm font-medium">{entry.name}</h3>
                <p className="text-xs text-muted-foreground">{entry.summary}</p>
                <p className="text-xs text-muted-foreground">
                  Licence: {entry.license === "check" ? "check before use" : entry.license}
                </p>
                <a
                  className="mt-auto inline-flex items-center gap-1 text-xs text-primary underline"
                  href={`https://github.com/${entry.repo}`}
                  target="_blank"
                  rel="noreferrer noopener"
                >
                  Open on GitHub <ExternalLink aria-hidden className="size-3" />
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Panel>
  );
}
