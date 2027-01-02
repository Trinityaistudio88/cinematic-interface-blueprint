import { z } from "zod";
import { uuid } from "./foundation";

/** What the browser and Jarvis's own server say to each other about the private engine. */
export const PROMPT_LIMIT = 6000;
const timestamp = z.string().datetime({ offset: true });
export const chatInput = z
  .object({
    conversationId: uuid,
    requestId: uuid,
    prompt: z.string().trim().min(1).max(PROMPT_LIMIT),
  })
  .strict();
export const chatDelete = z.object({ id: uuid }).strict();
export const chatSummary = z
  .object({ id: uuid, title: z.string().max(200), updatedAt: timestamp })
  .strict();
export const chatTurn = z
  .object({
    requestId: uuid,
    question: z.string().max(PROMPT_LIMIT),
    answer: z.string().max(12000).nullable(),
    at: timestamp,
  })
  .strict();
export const chatConversation = chatSummary.extend({ turns: z.array(chatTurn).max(100) }).strict();
export const engineStatus = z
  .object({ modelReady: z.boolean(), model: z.string().max(200).nullable() })
  .strict();
export type ChatSummary = z.infer<typeof chatSummary>;
export type ChatTurn = z.infer<typeof chatTurn>;
export type ChatConversation = z.infer<typeof chatConversation>;
export type EngineStatus = z.infer<typeof engineStatus>;
