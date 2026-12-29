import { z } from "zod";

import {
  chatEvent,
  chatStatus,
  conversationRow,
  turnRow,
  type ChatSend,
  type ConversationUpdate,
} from "@/lib/contracts/chat";
import { readSse } from "@/lib/sse";

import { API_BASE, apiRequest, failure, type ServiceResult } from "./request";

const requires = ["model-provider", "model-gateway"] as const;
const path = "/chat/conversations";

async function send(
  input: ChatSend,
  onDelta: (text: string) => void,
): Promise<ServiceResult<{ model: string; saved: boolean }>> {
  const failed = (message: string): ServiceResult<never> => ({
    ok: false,
    reason: "failed",
    message,
    requires: [...requires],
  });
  try {
    const response = await fetch(API_BASE + "/chat/send", {
      method: "POST",
      credentials: "same-origin",
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(150_000),
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    if (!response.ok || !response.body) return failure(response.status, [...requires]);
    for await (const data of readSse(response.body)) {
      const event = chatEvent.parse(JSON.parse(data));
      if (event.type === "delta") onDelta(event.text);
      else if (event.type === "error") return failed(event.message);
      else return { ok: true, data: { model: event.model, saved: event.saved } };
    }
    return failed("The reply ended early.");
  } catch {
    return failed("The connection to the workspace was lost.");
  }
}

export const chatService = {
  status: () => apiRequest("/chat/status", chatStatus, [...requires]),
  conversations: () => apiRequest(path, z.array(conversationRow), ["storage"]),
  turns: (conversationId: string) =>
    apiRequest(
      "/chat/turns?conversationId=" + encodeURIComponent(conversationId),
      z.array(turnRow),
      ["storage"],
    ),
  update: (data: ConversationUpdate) =>
    apiRequest(path, z.object({ saved: z.literal(true) }), ["storage"], "PATCH", data),
  remove: (conversationId: string) =>
    apiRequest(path, z.object({ deleted: z.literal(true) }), ["storage"], "DELETE", {
      conversationId,
    }),
  send,
};
