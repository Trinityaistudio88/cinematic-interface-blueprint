import { services } from "@/lib/api/client";
import type { ServiceResult } from "@/lib/api/request";
import type { GitHubThread } from "@/lib/contracts/github";

export type GithubSource = "repositories" | "pulls" | "issues";

const day = (iso: string | null) => (iso ? iso.slice(0, 10) : "—");

async function threadRows(
  load: () => Promise<ServiceResult<GitHubThread[]>>,
  cells: (t: GitHubThread) => string[],
): Promise<ServiceResult<string[][]>> {
  const result = await load();
  return result.ok ? { ok: true, data: result.data.map(cells) } : result;
}

/** Live rows in the column order each screen already declares in the registry. */
export const GITHUB_ROWS: Record<GithubSource, () => Promise<ServiceResult<string[][]>>> = {
  repositories: async () => {
    const result = await services.github.repos();
    if (!result.ok) return result;
    return {
      ok: true,
      data: result.data.map((r) => [
        r.fullName,
        r.defaultBranch,
        r.isPrivate ? "Private" : "Public",
        r.language || "—",
        day(r.pushedAt),
      ]),
    };
  },
  pulls: () =>
    threadRows(services.github.pulls, (t) => [
      `#${t.number} ${t.title}`,
      t.repository,
      t.author,
      t.state,
      day(t.updatedAt),
    ]),
  issues: () =>
    threadRows(services.github.issues, (t) => [
      `#${t.number} ${t.title}`,
      t.repository,
      t.labels.join(", ") || "—",
      t.assignee ?? "—",
      day(t.updatedAt),
    ]),
};
