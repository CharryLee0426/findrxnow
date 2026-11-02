/*
 * Wire format between the support chat widget and POST /api/support-chat. Shared by the browser and the server.
 *
 * The browser keeps the conversation and sends the visible text turns with every message; the server is
 * stateless. The reply streams back as newline-delimited JSON, one ChatEvent per line.
 */

export type ChatTurn = { role: "user" | "assistant"; text: string };

export type ChatRequest = {
  locale: string;
  /** Path of the page the visitor is on, e.g. "/es/account". */
  page: string;
  /** True once a live-rep handoff was shown in this chat, so the agent doesn't start another. */
  handoff: boolean;
  messages: ChatTurn[];
};

export type ChatEvent =
  | { type: "text"; text: string }
  /** The agent handed the chat to a person (or couldn't answer): the widget shows "Contacting a live rep…". */
  | { type: "handoff" }
  | { type: "error"; code: "busy" | "failed" }
  | { type: "done" };

/** Error codes in the JSON body of a non-200 response. */
export type ChatRequestError = "invalid" | "too_long" | "forbidden" | "unavailable";

export const CHAT_LIMITS = {
  /** Characters in one visitor message (the textarea's maxLength). */
  messageChars: 2000,
  /** Turns sent per request; the widget sends the most recent ones. */
  turns: 40,
  /** Characters across all turns sent. Past this the visitor is asked to start a new chat. */
  totalChars: 24_000,
} as const;
