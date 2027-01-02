/** Saved conversations: loads them into the one session store and keeps the server in step. */
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import { services } from "@/lib/api/client";
import type { Conversation, Message } from "@/lib/contracts";
import type { TurnRow } from "@/lib/contracts/chat";
import { omni, useOmniState } from "@/lib/store/omni-store";

import { useOwnerSession } from "./use-foundation";

export function turnMessages(turn: TurnRow): Message[] {
  const base = { attachments: [], mode: "ask", at: turn.createdAt };
  const question: Message = { ...base, id: turn.id + ":q", role: "user", content: turn.question };
  if (turn.answer)
    return [
      question,
      {
        ...base,
        id: turn.id + ":a",
        role: "assistant",
        content: turn.answer,
        evidence: { model: turn.model ?? "", skills: [], tools: [] },
      },
    ];
  return [
    question,
    {
      ...base,
      id: turn.id + ":n",
      role: "notice",
      content: "No reply was saved for this message.",
    },
  ];
}

export function useChat(activeId: string | null) {
  const queries = useQueryClient();
  const session = useOwnerSession();
  const owner = session.data?.ok === true && session.data.data.mode === "owner";
  const status = useQuery({
    queryKey: ["chat", "status"],
    queryFn: services.chat.status,
    enabled: owner,
    retry: false,
  });
  const list = useQuery({
    queryKey: ["chat", "conversations"],
    queryFn: services.chat.conversations,
    enabled: owner,
    retry: false,
  });
  const [busy, setBusy] = useState(false);
  const live = owner && status.data?.ok === true && status.data.data.configured;

  useEffect(() => {
    if (!owner) omni.replacePersisted("conversations", []);
    else if (list.data?.ok)
      omni.replacePersisted(
        "conversations",
        list.data.data.map((row) => ({
          ...row,
          origin: "persisted" as const,
          // Messages already loaded or still streaming stay; the list carries none.
          messages: omni.find("conversations", row.id)?.messages ?? [],
        })),
      );
  }, [owner, list.data]);

  const { session: collections } = useOmniState();
  const active = collections.conversations.find((item) => item.id === activeId);
  const needsTurns = active?.origin === "persisted" && active.messages.length === 0;
  useEffect(() => {
    if (!needsTurns || !activeId) return;
    let current = true;
    void services.chat.turns(activeId).then((result) => {
      if (!current) return;
      if (!result.ok) toast.error(result.message);
      else if (omni.find("conversations", activeId)?.messages.length === 0)
        omni.patch("conversations", activeId, { messages: result.data.flatMap(turnMessages) });
    });
    return () => {
      current = false;
    };
  }, [activeId, needsTurns]);

  const update = useCallback(
    async (item: Conversation, change: { pinned?: boolean; archived?: boolean }) => {
      if (item.origin === "persisted") {
        const result = await services.chat.update({
          conversationId: item.id,
          pinned: change.pinned ?? item.pinned,
          archived: change.archived ?? item.archived,
        });
        if (!result.ok) return void toast.error(result.message);
      }
      omni.patch("conversations", item.id, change);
    },
    [],
  );
  const remove = useCallback(async (item: Conversation) => {
    if (item.origin === "persisted") {
      if (!window.confirm(`Permanently delete "${item.title}"?`)) return;
      const result = await services.chat.remove(item.id);
      if (!result.ok) return void toast.error(result.message);
    }
    omni.remove("conversations", item.id);
  }, []);

  /** Sends one message and streams the reply into the conversation. */
  const send = useCallback(
    async (conversation: Conversation, message: Message) => {
      const turnId = crypto.randomUUID();
      const reply: Message = {
        id: turnId + ":a",
        role: "assistant",
        content: "",
        attachments: [],
        mode: message.mode,
        at: new Date().toISOString(),
      };
      const before = [...conversation.messages, message];
      const show = (tail: Message[]) =>
        omni.patch("conversations", conversation.id, {
          messages: [...before, ...tail],
          updatedAt: new Date().toISOString(),
        });
      setBusy(true);
      show([reply]);
      let text = "";
      const result = await services.chat.send(
        {
          conversationId: conversation.id,
          turnId,
          projectId: conversation.projectId,
          message: message.content,
          mode: message.mode,
        },
        (piece) => {
          text += piece;
          show([{ ...reply, content: text }]);
        },
      );
      const answered = text ? [{ ...reply, content: text }] : [];
      const warning = !result.ok
        ? result.message
        : result.data.saved
          ? null
          : "This reply was not saved. Copy it if you need it.";
      if (result.ok)
        answered.forEach((item) => {
          item.evidence = { model: result.data.model, skills: [], tools: [] };
        });
      show([
        ...answered,
        ...(warning
          ? [{ ...reply, id: turnId + ":n", role: "notice" as const, content: warning }]
          : []),
      ]);
      // Only a turn the server accepted makes this a saved conversation.
      if (result.ok || text) omni.patch("conversations", conversation.id, { origin: "persisted" });
      // Without this a remount would restore the list as it was before this turn.
      void queries.invalidateQueries({ queryKey: ["chat", "conversations"] });
      setBusy(false);
    },
    [queries],
  );

  // A reply must not be appended before the earlier turns have arrived.
  return {
    live,
    busy: busy || needsTurns,
    model: status.data?.ok ? status.data.data.model : null,
    send,
    update,
    remove,
  };
}
