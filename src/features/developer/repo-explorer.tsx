import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, FileCode2, Folder } from "lucide-react";
import { useState } from "react";

import { services } from "@/lib/api/client";
import type { GitHubFile } from "@/lib/contracts/github";

const row =
  "flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left font-mono text-xs text-muted-foreground hover:bg-accent";

/** Read-only repository browser. Choosing a file hands its text to the editor. */
export function RepoExplorer({ onOpen }: { onOpen: (file: GitHubFile) => void }) {
  const [repo, setRepo] = useState("");
  const [path, setPath] = useState("");
  const [error, setError] = useState<string | null>(null);
  const repos = useQuery({ queryKey: ["github", "repos"], queryFn: services.github.repos });
  const tree = useQuery({
    queryKey: ["github", "tree", repo, path],
    queryFn: () => services.github.tree(repo, path),
    enabled: repo !== "",
  });

  const open = async (file: string) => {
    setError(null);
    const result = await services.github.file(repo, file);
    if (result.ok) onOpen(result.data);
    else setError("That file could not be opened. It may be binary or too large.");
  };
  const failed = [repos.data, tree.data].find((result) => result && !result.ok);

  return (
    <div className="min-h-0 flex-1 overflow-y-auto p-2">
      <select
        aria-label="Repository"
        value={repo}
        onChange={(event) => {
          setRepo(event.target.value);
          setPath("");
        }}
        className="mb-2 h-8 w-full rounded-sm border border-line bg-surface px-2 text-xs"
      >
        <option value="">Choose a repository</option>
        {repos.data?.ok
          ? repos.data.data.map((item) => <option key={item.fullName}>{item.fullName}</option>)
          : null}
      </select>
      {path ? (
        <button
          type="button"
          className={row}
          onClick={() => setPath(path.split("/").slice(0, -1).join("/"))}
        >
          <ChevronLeft className="size-3.5" aria-hidden /> Up
        </button>
      ) : null}
      {error || (failed && !failed.ok) ? (
        <p role="alert" className="px-2 py-2 text-xs text-warning">
          {error ?? (failed && !failed.ok ? failed.message : "")}
        </p>
      ) : null}
      <ul>
        {tree.data?.ok
          ? tree.data.data.map((item) => (
              <li key={item.path}>
                <button
                  type="button"
                  className={row}
                  onClick={() =>
                    item.kind === "directory" ? setPath(item.path) : void open(item.path)
                  }
                >
                  {item.kind === "directory" ? (
                    <Folder className="size-3.5 shrink-0" aria-hidden />
                  ) : (
                    <FileCode2 className="size-3.5 shrink-0" aria-hidden />
                  )}
                  <span className="truncate">{item.name}</span>
                </button>
              </li>
            ))
          : null}
      </ul>
    </div>
  );
}
