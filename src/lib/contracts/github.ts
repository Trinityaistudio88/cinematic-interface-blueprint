import { z } from "zod";

export const githubStatus = z.object({ configured: z.boolean() }).strict();
export const githubRepo = z
  .object({
    fullName: z.string(),
    defaultBranch: z.string(),
    isPrivate: z.boolean(),
    language: z.string(),
    pushedAt: z.string().nullable(),
  })
  .strict();
export const githubThread = z
  .object({
    number: z.number().int(),
    title: z.string(),
    repository: z.string(),
    author: z.string(),
    state: z.string(),
    labels: z.array(z.string()),
    assignee: z.string().nullable(),
    updatedAt: z.string(),
  })
  .strict();
export const githubEntry = z
  .object({ name: z.string(), path: z.string(), kind: z.enum(["file", "directory"]) })
  .strict();
export const githubFile = z.object({ path: z.string(), content: z.string() }).strict();

export type GitHubRepo = z.infer<typeof githubRepo>;
export type GitHubThread = z.infer<typeof githubThread>;
export type GitHubEntry = z.infer<typeof githubEntry>;
export type GitHubFile = z.infer<typeof githubFile>;
