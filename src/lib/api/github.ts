import { z } from "zod";

import {
  githubEntry,
  githubFile,
  githubRepo,
  githubStatus,
  githubThread,
} from "@/lib/contracts/github";

import { apiRequest } from "./request";

const get = <T>(path: string, schema: z.ZodType<T>) => apiRequest(path, schema, ["github"]);
const at = (repo: string, path: string) =>
  `?repo=${encodeURIComponent(repo)}&path=${encodeURIComponent(path)}`;

export const githubService = {
  status: () => get("/github/status", githubStatus),
  repos: () => get("/github/repos", z.array(githubRepo)),
  pulls: () => get("/github/pulls", z.array(githubThread)),
  issues: () => get("/github/issues", z.array(githubThread)),
  tree: (repo: string, path: string) => get("/github/tree" + at(repo, path), z.array(githubEntry)),
  file: (repo: string, path: string) => get("/github/file" + at(repo, path), githubFile),
};
