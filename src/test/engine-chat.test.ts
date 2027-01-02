import { afterEach, describe, expect, it, vi } from "vitest";
import { services } from "@/lib/api/client";
import type { Conversation, Message } from "@/lib/contracts";
import { turnsToMessages, unsupportedInChat } from "@/lib/engine-chat";
import { getOmniState, omni } from "@/lib/store/omni-store";

const id = "b2222222-2222-4222-8222-222222222222";
const requestId = "c3333333-3333-4333-8333-333333333333";
const at = "2026-01-01T00:00:00.000Z";
const turn = { requestId, question: "Hello", answer: "Hi there", at };
const message: Message = {
  id: requestId,
  role: "user",
  content: "Hello",
  attachments: [],
  mode: "ask",
  at,
};
const answer = (body: unknown, status = 200) =>
  vi.stubGlobal(
    "fetch",
    vi.fn<typeof fetch>(async () => new Response(JSON.stringify(body), { status })),
  );
afterEach(() => {
  vi.unstubAllGlobals();
  omni.replacePersistedConversations([]);
});

describe("chat with the private engine", () => {
  it("returns the answer to this message, in the mode it was asked", async () => {
    answer({
      id,
      title: "Hello",
      updatedAt: at,
      turns: [{ ...turn, requestId: id, answer: "older" }, turn],
    });
    const result = await services.intelligence.send({ conversationId: id, message, modelId: null });
    expect(result).toEqual({
      ok: true,
      data: {
        id: requestId + "-answer",
        role: "assistant",
        content: "Hi there",
        attachments: [],
        mode: "ask",
        at,
      },
    });
  });
  it("does not present a reply that lacks an answer to this message", async () => {
    answer({ id, title: "Hello", updatedAt: at, turns: [{ ...turn, answer: null }] });
    expect(
      (await services.intelligence.send({ conversationId: id, message, modelId: null })).ok,
    ).toBe(false);
  });
  it("explains each refusal in plain words", async () => {
    for (const [error, status, words] of [
      ["not-configured", 503, "No AI model is connected yet"],
      ["engine-not-configured", 503, "private engine is not connected"],
      ["model-not-configured", 503, "no AI model"],
      ["engine-paused", 503, "paused"],
      ["budget", 429, "limit"],
      ["answer-unconfirmed", 502, "may already have been processed"],
      ["unauthorized", 401, "expired"],
    ] as const) {
      answer({ error }, status);
      const result = await services.intelligence.send({
        conversationId: id,
        message,
        modelId: null,
      });
      expect(result.ok ? "" : result.message).toContain(words);
    }
  });
  it("sends nothing for a chosen model, which the engine cannot honour yet", async () => {
    answer({});
    expect(
      (await services.intelligence.send({ conversationId: id, message, modelId: "m1" })).ok,
    ).toBe(false);
    expect(fetch).not.toHaveBeenCalled();
  });
  it("names the picks that chat would otherwise silently ignore", () => {
    const none = { attachments: [], skills: [], tools: [], agent: null };
    expect(unsupportedInChat(none)).toBeNull();
    expect(unsupportedInChat({ ...none, attachments: ["a.pdf"], agent: "Ada" })).toContain(
      "files and agents",
    );
  });
  it("marks a stored question that never got an answer", () => {
    expect(turnsToMessages([turn, { ...turn, answer: null }]).map((m) => m.role)).toEqual([
      "user",
      "assistant",
      "user",
      "notice",
    ]);
  });
});

describe("saved conversations in the session store", () => {
  const session: Conversation = {
    id: "draft",
    title: "Draft",
    projectId: null,
    pinned: false,
    archived: false,
    messages: [],
    origin: "session",
    updatedAt: at,
  };
  it("keeps drafts, local pins and loaded messages, and drops what the engine no longer has", () => {
    omni.add("conversations", session);
    omni.replacePersistedConversations([
      { id, title: "Hello", updatedAt: at },
      { id: requestId, title: "Gone", updatedAt: at },
    ]);
    omni.patch("conversations", id, { pinned: true, messages: [message] });
    omni.replacePersistedConversations([{ id, title: "Renamed", updatedAt: at }]);
    const list = getOmniState().session.conversations;
    expect(list.map((c) => c.id).sort()).toEqual(["draft", id].sort());
    expect(list.find((c) => c.id === id)).toMatchObject({
      title: "Renamed",
      pinned: true,
      messages: [message],
      origin: "persisted",
    });
  });
});
