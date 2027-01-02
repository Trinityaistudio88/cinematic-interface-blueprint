import type { Message } from "@/lib/contracts";
import type { ChatTurn } from "@/lib/contracts/engine";

export function answerMessage(turn: ChatTurn, answer: string, mode: string): Message {
  return {
    id: turn.requestId + "-answer",
    role: "assistant",
    content: answer,
    attachments: [],
    mode,
    at: turn.at,
  };
}
/** Stored turns as messages. A question without an answer is marked, never filled in. */
export function turnsToMessages(turns: ChatTurn[]): Message[] {
  return turns.flatMap((turn): Message[] => [
    {
      id: turn.requestId,
      role: "user",
      content: turn.question,
      attachments: [],
      mode: "ask",
      at: turn.at,
    },
    turn.answer === null
      ? {
          id: turn.requestId + "-notice",
          role: "notice",
          content: "No answer was recorded for this message.",
          attachments: [],
          mode: "ask",
          at: turn.at,
        }
      : answerMessage(turn, turn.answer, "ask"),
  ]);
}
/** Says which picks chat cannot use yet, so none is silently ignored. */
export function unsupportedInChat(input: {
  attachments: string[];
  skills: string[];
  tools: string[];
  agent: string | null;
}): string | null {
  const picks = [
    input.attachments.length > 0 && "files",
    input.skills.length > 0 && "skills",
    input.tools.length > 0 && "tools",
    input.agent !== null && "agents",
  ].filter((name) => name !== false);
  return picks.length === 0
    ? null
    : `Chat cannot use ${picks.join(" and ")} yet, so nothing was sent. Remove them and send again.`;
}
