/**
 * Looks inside a ZIP package in the browser. Files are only listed and SKILL.md is read
 * as text. Nothing inside the package is ever run.
 */
export interface ArchiveInspection {
  files: string[];
  skillPath: string | null;
  skillText: string | null;
  scripts: string[];
  hasPluginManifest: boolean;
}

const MAX_BYTES = 25 * 1024 * 1024;
const SCRIPT = /\.(sh|bash|zsh|py|js|mjs|cjs|ts|rb|pl|ps1|bat|cmd|exe|bin)$/i;

export function isScriptPath(path: string): boolean {
  return SCRIPT.test(path) || /(^|\/)scripts\//i.test(path);
}

export async function inspectSkillArchive(file: Blob): Promise<ArchiveInspection> {
  if (file.size > MAX_BYTES) throw new Error("This package is larger than 25 MB and was not opened.");
  const { default: JSZip } = await import("jszip");
  let zip: Awaited<ReturnType<typeof JSZip.loadAsync>>;
  try {
    zip = await JSZip.loadAsync(file);
  } catch {
    throw new Error("This file could not be opened as a ZIP package.");
  }
  const files = Object.values(zip.files)
    .filter((entry) => !entry.dir && !entry.name.startsWith("__MACOSX/"))
    .map((entry) => entry.name)
    .sort();
  const skillPath =
    files
      .filter((name) => /(^|\/)SKILL\.md$/i.test(name))
      .sort((a, b) => a.split("/").length - b.split("/").length)[0] ?? null;
  const skillText = skillPath ? ((await zip.file(skillPath)?.async("string")) ?? null) : null;
  return {
    files,
    skillPath,
    skillText,
    scripts: files.filter(isScriptPath),
    hasPluginManifest: files.some((name) => /(^|\/)\.claude-plugin\/plugin\.json$/.test(name)),
  };
}
