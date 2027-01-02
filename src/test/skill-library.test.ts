import { describe, expect, it } from "vitest";
import { SKILL_LIBRARY } from "@/lib/skills/library";
import { SKILL_DIRECTORY } from "@/lib/skills/directory";

describe("starter skill library", () => {
  it("ships complete skills with unique names", () => {
    expect(SKILL_LIBRARY.length).toBe(14);
    expect(new Set(SKILL_LIBRARY.map((skill) => skill.name)).size).toBe(14);
    for (const skill of SKILL_LIBRARY) {
      expect(skill.title && skill.description && skill.needs && skill.body).toBeTruthy();
    }
  });

  it("holds text only, so nothing lands in quarantine", () => {
    expect(SKILL_LIBRARY.filter((skill) => skill.hasScripts)).toEqual([]);
  });
});

describe("skill directory", () => {
  it("lists unique GitHub repositories with complete details", () => {
    expect(new Set(SKILL_DIRECTORY.map((entry) => entry.repo)).size).toBe(SKILL_DIRECTORY.length);
    for (const entry of SKILL_DIRECTORY) {
      expect(entry.repo).toMatch(/^[\w.-]+\/[\w.-]+$/);
      expect(Object.values(entry).every(Boolean)).toBe(true);
    }
  });
});
