/** Reads a SKILL.md from a public GitHub repository, straight from the browser. No key is used. */
export interface GitHubTarget {
  owner: string;
  repo: string;
  ref: string;
  path: string;
}

export function parseGitHubUrl(input: string): GitHubTarget | null {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    return null;
  }
  if (url.hostname !== "github.com" && url.hostname !== "www.github.com") return null;
  const parts = url.pathname.split("/").filter(Boolean);
  const [owner, repoRaw, kind, ref, ...rest] = parts;
  if (!owner || !repoRaw) return null;
  const repo = repoRaw.replace(/\.git$/, "");
  if (!kind) return { owner, repo, ref: "HEAD", path: "" };
  if ((kind !== "tree" && kind !== "blob") || !ref) return null;
  return { owner, repo, ref, path: rest.join("/") };
}

export function rawSkillUrl(target: GitHubTarget): string {
  const file = /\.md$/i.test(target.path) ? target.path : [target.path, "SKILL.md"].filter(Boolean).join("/");
  return `https://raw.githubusercontent.com/${target.owner}/${target.repo}/${target.ref}/${file}`;
}

export type PublicSkillResult = { ok: true; text: string; source: string } | { ok: false; message: string };

export async function fetchPublicSkill(input: string): Promise<PublicSkillResult> {
  const target = parseGitHubUrl(input);
  if (!target) return { ok: false, message: "This does not look like a GitHub repository or folder link." };
  try {
    const response = await fetch(rawSkillUrl(target));
    if (response.status === 404) {
      return { ok: false, message: "No SKILL.md was found there. If the repository is private, it needs a GitHub connection, which is not available yet." };
    }
    if (!response.ok) return { ok: false, message: `GitHub answered with an error (${response.status}). Nothing was imported.` };
    return { ok: true, text: await response.text(), source: `GitHub: ${target.owner}/${target.repo}${target.path ? `/${target.path}` : ""}` };
  } catch {
    return { ok: false, message: "GitHub could not be reached from this browser. Nothing was imported." };
  }
}
