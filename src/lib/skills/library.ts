/** Ready-made Trinity skills, bundled with the app. Text only: nothing in them is executed. */
import { type ParsedSkill, parseSkillMarkdown } from "./parse";

export const LIBRARY_SOURCE = "Trinity starter library";

export interface LibrarySkill extends ParsedSkill {
  title: string;
  /** Plain-language list of what the skill needs before it can do real work. */
  needs: string;
}

const files = import.meta.glob<string>("./library/*.md", {
  query: "?raw",
  import: "default",
  eager: true,
});

const field = (text: string, key: string) =>
  new RegExp(`^${key}:[ \\t]*(.+)$`, "m").exec(text)?.[1]?.trim() ?? "";

export const SKILL_LIBRARY: LibrarySkill[] = Object.values(files)
  .map((text) => {
    const skill = parseSkillMarkdown(text);
    return { ...skill, title: field(text, "title") || skill.name, needs: field(text, "needs") };
  })
  .sort((a, b) => a.title.localeCompare(b.title));
