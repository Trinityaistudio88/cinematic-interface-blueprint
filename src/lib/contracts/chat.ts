import { z } from "zod";

import { uuid } from "./foundation";

const timestamp = z.string().datetime({ offset: true });

export const chatSend = z
  .object({
    conversationId: uuid,
    turnId: uuid,
    projectId: uuid.nullable(),
    message: z.string().trim().min(1).max(20000),
    mode: z.string().regex(/^[a-z-]{1,24}$/),
  })
  .strict();
export const conversationRow = z
  .object({
    id: uuid,
    projectId: uuid.nullable(),
    title: z.string().min(1).max(160),
    pinned: z.boolean(),
    archived: z.boolean(),
    updatedAt: timestamp,
  })
  .strict();
export const turnRow = z
  .object({
    id: uuid,
    question: z.string().max(20000),
    answer: z.string().max(200000).nullable(),
    model: z.string().max(200).nullable(),
    createdAt: timestamp,
  })
  .strict();
export const conversationUpdate = z
  .object({ conversationId: uuid, pinned: z.boolean(), archived: z.boolean() })
  .strict();
export const conversationRef = z.object({ conversationId: uuid }).strict();
export const chatStatus = z
  .object({ configured: z.boolean(), model: z.string().nullable() })
  .strict();
export const chatEvent = z.discriminatedUnion("type", [
  z.object({ type: z.literal("delta"), text: z.string() }).strict(),
  z.object({ type: z.literal("done"), model: z.string(), saved: z.boolean() }).strict(),
  z.object({ type: z.literal("error"), message: z.string() }).strict(),
]);

export type ChatSend = z.infer<typeof chatSend>;
export type ConversationRow = z.infer<typeof conversationRow>;
export type TurnRow = z.infer<typeof turnRow>;
export type ConversationUpdate = z.infer<typeof conversationUpdate>;
export type ChatStatus = z.infer<typeof chatStatus>;
export type ChatEvent = z.infer<typeof chatEvent>;
