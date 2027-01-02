// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { GITHUB_ROWS } from "@/features/developer/github-rows";
import { RepoExplorer } from "@/features/developer/repo-explorer";
import { useChat } from "@/hooks/use-chat";
import { useMissions } from "@/hooks/use-missions";
import { chatService } from "@/lib/api/chat";
import type { Conversation, Message } from "@/lib/contracts";
import { omni } from "@/lib/store/omni-store";

const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const stream = (...events: unknown[]) =>
  new Response(events.map((e) => `data: ${JSON.stringify(e)}\n\n`).join(""));
const serve = (routes: Record<string, () => Response>) => {
  const f = vi.fn<typeof fetch>(async (input) => {
    const hit = Object.entries(routes).find(([path]) => String(input).includes(path));
    return hit ? hit[1]() : reply({}, 404);
  });
  vi.stubGlobal("fetch", f);
  return f;
};
const wrapper = ({ children }: { children: ReactNode }) =>
  createElement(QueryClientProvider, { client: new QueryClient() }, children);
const input = {
  conversationId: crypto.randomUUID(),
  turnId: crypto.randomUUID(),
  projectId: null,
  message: "Hi",
  mode: "ask",
};

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("chat client", () => {
  it("delivers each piece and reports whether the reply was saved", async () => {
    serve({
      "/chat/send": () =>
        stream(
          { type: "delta", text: "a" },
          { type: "delta", text: "b" },
          { type: "done", model: "m", saved: false },
        ),
    });
    const pieces: string[] = [];
    expect(await chatService.send(input, (t) => pieces.push(t))).toEqual({
      ok: true,
      data: { model: "m", saved: false },
    });
    expect(pieces).toEqual(["a", "b"]);
  });
  it("never reports success for a stream that stops early or a refused request", async () => {
    serve({ "/chat/send": () => stream({ type: "delta", text: "a" }) });
    expect(await chatService.send(input, () => {})).toMatchObject({
      ok: false,
      message: "The reply ended early.",
    });
    serve({ "/chat/send": () => reply({}, 429) });
    expect(await chatService.send(input, () => {})).toMatchObject({
      ok: false,
      message: "A usage limit was reached.",
    });
  });
  it("shows the streamed reply in the conversation", async () => {
    serve({
      "/session": () => reply({ mode: "owner" }),
      "/chat/send": () =>
        stream({ type: "delta", text: "Hello" }, { type: "done", model: "m", saved: true }),
    });
    const question: Message = {
      id: "q",
      role: "user",
      content: "Hi",
      attachments: [],
      mode: "ask",
      at: new Date().toISOString(),
    };
    const item: Conversation = {
      id: crypto.randomUUID(),
      title: "Hi",
      projectId: null,
      pinned: false,
      archived: false,
      messages: [question],
      origin: "session",
      updatedAt: question.at,
    };
    omni.add("conversations", { ...item, messages: [] });
    const { result } = renderHook(() => useChat(item.id), { wrapper });
    await result.current.send({ ...item, messages: [] }, question);
    const saved = omni.find("conversations", item.id)!;
    expect(saved.messages.map((m) => m.content)).toEqual(["Hi", "Hello"]);
    expect(saved.origin).toBe("persisted");
    omni.remove("conversations", item.id);
  });
});

describe("GitHub on screen", () => {
  it("maps live records into the columns each screen declares", async () => {
    serve({
      "/github/repos": () =>
        reply([
          {
            fullName: "me/app",
            defaultBranch: "main",
            isPrivate: true,
            language: "TypeScript",
            pushedAt: "2026-01-02T03:04:05Z",
          },
        ]),
    });
    expect(await GITHUB_ROWS.repositories()).toEqual({
      ok: true,
      data: [["me/app", "main", "Private", "TypeScript", "2026-01-02"]],
    });
  });
  it("opens a chosen file", async () => {
    serve({
      "/github/repos": () =>
        reply([
          {
            fullName: "me/app",
            defaultBranch: "main",
            isPrivate: false,
            language: "",
            pushedAt: null,
          },
        ]),
      "/github/tree": () => reply([{ name: "a.md", path: "a.md", kind: "file" }]),
      "/github/file": () => reply({ path: "a.md", content: "hi" }),
    });
    const onOpen = vi.fn();
    render(createElement(wrapper, null, createElement(RepoExplorer, { onOpen })));
    await screen.findByRole("option", { name: "me/app" });
    fireEvent.change(screen.getByLabelText("Repository"), { target: { value: "me/app" } });
    fireEvent.click(await screen.findByRole("button", { name: "a.md" }));
    await waitFor(() => expect(onOpen).toHaveBeenCalledWith({ path: "a.md", content: "hi" }));
  });
});

describe("missions on screen", () => {
  it("mirrors server missions, with their result, once the runner is switched on", async () => {
    const row = {
      id: crypto.randomUUID(),
      projectId: null,
      title: "T",
      goal: "G",
      status: "done",
      result: "Draft",
      error: null,
      createdAt: "2026-01-01T00:00:00.000Z",
    };
    serve({
      "/session": () => reply({ mode: "owner" }),
      "/missions/status": () => reply({ configured: true }),
      "/missions": () => reply([row]),
    });
    const { result } = renderHook(() => useMissions(), { wrapper });
    await waitFor(() => expect(result.current.live).toBe(true));
    await waitFor(() =>
      expect(omni.find("missions", row.id)).toMatchObject({
        status: "completed",
        result: "Draft",
        origin: "persisted",
      }),
    );
    omni.remove("missions", row.id);
  });
});
