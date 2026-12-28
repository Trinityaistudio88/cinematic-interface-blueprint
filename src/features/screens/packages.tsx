import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";

import { EmptyState, Field, Panel, RequirementList, SessionNote } from "@/components/omni/primitives";
import { ScreenHeader } from "@/features/generic/screen-header";
import { services } from "@/lib/api/client";
import type { CatalogEntry, Skill, Plugin } from "@/lib/contracts";
import type { Section } from "@/lib/registry/environments";
import { newId, omni, useCollection } from "@/lib/store/omni-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

type Props = { section: Section };

export function Skills({ section }: Props) {
  const skills = useCollection("skills");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("custom");
  const [version, setVersion] = useState("1.0.0");
  const [instructions, setInstructions] = useState("");

  const create = () => {
    if (!name.trim()) return;
    omni.add("skills", {
      id: newId("skill"),
      name: name.trim(),
      description: description.trim() || undefined,
      category,
      version,
      instructions: instructions.trim() || undefined,
      origin: "session",
      createdAt: new Date().toISOString(),
    });
    setName("");
    setDescription("");
    setInstructions("");
    toast.success("Skill saved");
  };

  return (
    <>
      <ScreenHeader section={section} />
      <div className="grid gap-4 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_24rem] lg:p-8">
        <div className="grid content-start gap-3">
          {skills.length === 0 ? (
            <Panel>
              <EmptyState icon={Plus} title="No skills yet" body="Skills are reusable instructions that agents can load. Create one or import from the marketplace." />
            </Panel>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2">
              {skills.map((skill) => (
                <li key={skill.id} className="rounded-md border border-line bg-surface p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-display text-base font-extrabold uppercase">{skill.name}</p>
                      <p className="mt-1 text-xs text-muted-foreground">{skill.category} · v{skill.version}</p>
                    </div>
                    {skill.origin === "session" && (
                      <button onClick={() => omni.remove("skills", skill.id)} className="text-muted-foreground hover:text-destructive">
                        <Trash2 className="size-4" />
                      </button>
                    )}
                  </div>
                  {skill.description && <p className="mt-2 text-sm text-muted-foreground">{skill.description}</p>}
                </li>
              ))}
            </ul>
          )}
        </div>
        <Panel title="Create skill">
          <div className="grid gap-4">
            <Field label="Name" htmlFor="skill-name">
              <Input id="skill-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Code review" />
            </Field>
            <Field label="Description" htmlFor="skill-desc">
              <Input id="skill-desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What this skill does" />
            </Field>
            <Field label="Category">
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="coding">Coding</SelectItem>
                  <SelectItem value="writing">Writing</SelectItem>
                  <SelectItem value="analysis">Analysis</SelectItem>
                  <SelectItem value="automation">Automation</SelectItem>
                  <SelectItem value="custom">Custom</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field label="Version">
              <Input value={version} onChange={(e) => setVersion(e.target.value)} placeholder="1.0.0" />
            </Field>
            <Field label="Instructions" htmlFor="skill-instructions">
              <Textarea id="skill-instructions" rows={4} value={instructions} onChange={(e) => setInstructions(e.target.value)} placeholder="Step-by-step instructions for the agent..." />
            </Field>
            <Button onClick={create} disabled={!name.trim()}><Plus /> Save skill</Button>
            <SessionNote>Skills are stored locally. Install from marketplace for production use.</SessionNote>
          </div>
        </Panel>
      </div>
    </>
  );
}

export function Plugins({ section }: Props) {
  const plugins = useCollection("plugins");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [version, setVersion] = useState("1.0.0");

  const create = () => {
    if (!name.trim()) return;
    omni.add("plugins", {
      id: newId("plugin"),
      name: name.trim(),
      description: description.trim() || undefined,
      version,
      origin: "session",
      createdAt: new Date().toISOString(),
    });
    setName("");
    setDescription("");
    toast.success("Plugin saved");
  };

  return (
    <>
      <ScreenHeader section={section} />
      <div className="grid gap-4 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_24rem] lg:p-8">
        <div className="grid content-start gap-3">
          {plugins.length === 0 ? (
            <Panel>
              <EmptyState icon={Plus} title="No plugins yet" body="Plugins extend Omni with new capabilities. Create one or install from the marketplace." />
            </Panel>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2">
              {plugins.map((plugin) => (
                <li key={plugin.id} className="rounded-md border border-line bg-surface p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-display text-base font-extrabold uppercase">{plugin.name}</p>
                      <p className="mt-1 text-xs text-muted-foreground">v{plugin.version}</p>
                    </div>
                    {plugin.origin === "session" && (
                      <button onClick={() => omni.remove("plugins", plugin.id)} className="text-muted-foreground hover:text-destructive">
                        <Trash2 className="size-4" />
                      </button>
                    )}
                  </div>
                  {plugin.description && <p className="mt-2 text-sm text-muted-foreground">{plugin.description}</p>}
                </li>
              ))}
            </ul>
          )}
        </div>
        <Panel title="Create plugin">
          <div className="grid gap-4">
            <Field label="Name" htmlFor="plugin-name">
              <Input id="plugin-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Email automation" />
            </Field>
            <Field label="Description" htmlFor="plugin-desc">
              <Input id="plugin-desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What this plugin does" />
            </Field>
            <Field label="Version">
              <Input value={version} onChange={(e) => setVersion(e.target.value)} placeholder="1.0.0" />
            </Field>
            <Button onClick={create} disabled={!name.trim()}><Plus /> Save plugin</Button>
            <SessionNote>Plugins are stored locally. Production plugins require backend services.</SessionNote>
          </div>
        </Panel>
      </div>
    </>
  );
}
