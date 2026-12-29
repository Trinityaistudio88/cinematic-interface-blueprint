import { z } from "zod";

export const uuid = z.string().uuid();
const title = z.string().trim().min(1).max(160);
const timestamp = z.string().datetime({ offset: true });
export const projectInput = z
  .object({
    name: title,
    summary: z.string().trim().max(4000),
    kind: z.enum(["software", "assistant", "commerce", "creative", "general"]),
  })
  .strict();
export const projectRow = projectInput.extend({ id: uuid, createdAt: timestamp }).strict();
export const projectUpdate = z
  .object({ id: uuid, expected: projectInput, data: projectInput })
  .strict();
export const projectDelete = z.object({ id: uuid }).strict();
export const memoryInput = z
  .object({
    scope: z.enum(["global", "personal", "project"]),
    projectId: uuid.nullable(),
    title,
    content: z.string().trim().min(1).max(20000),
    source: z.string().trim().min(1).max(300),
  })
  .strict()
  .refine(
    (v) => (v.scope === "project") === (v.projectId !== null),
    "Project scope requires a project",
  );
export const memoryRow = z
  .object({
    id: uuid,
    scope: z.enum(["global", "personal", "project"]),
    projectId: uuid.nullable(),
    title,
    content: z.string().max(20000),
    source: z.string().max(300),
    createdAt: timestamp,
    updatedAt: timestamp,
    revision: z.number().int().min(1).max(2147483647),
  })
  .strict()
  .refine((v) => (v.scope === "project") === (v.projectId !== null), "Invalid project scope");
export const memoryUpdate = z
  .object({ id: uuid, revision: z.number().int().min(1), data: memoryInput })
  .strict();
export const memoryDelete = z
  .object({ id: uuid, revision: z.number().int().min(1), projectId: uuid.nullable() })
  .strict();
export const ownerSession = z.discriminatedUnion("mode", [
  z.object({ mode: z.literal("preview") }).strict(),
  z.object({ mode: z.literal("owner") }).strict(),
]);
export type ProjectInput = z.infer<typeof projectInput>;
export type ProjectRow = z.infer<typeof projectRow>;
export type ProjectUpdate = z.infer<typeof projectUpdate>;
export type MemoryInput = z.infer<typeof memoryInput>;
export type MemoryRow = z.infer<typeof memoryRow>;
export type OwnerSession = z.infer<typeof ownerSession>;
