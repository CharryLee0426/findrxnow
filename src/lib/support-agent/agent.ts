import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import type { ChatEvent, ChatTurn } from "./protocol";
import { SYSTEM_PROMPT } from "./prompt";

/*
 * The support agent's text layer: Claude with the support instructions and one tool, transfer_to_human, run as a
 * streamed tool-use loop. This is the "brain" of the Duplex Voice Lab phone agent without the phone, speech-to-text
 * and text-to-speech around it. The model matches the phone agent's (Claude Haiku 5.5); SUPPORT_AGENT_MODEL and
 * SUPPORT_AGENT_EFFORT override it.
 */

const MODEL = process.env.SUPPORT_AGENT_MODEL?.trim() || "claude-haiku-5-5";
const EFFORTS = ["low", "medium", "high", "xhigh", "max"] as const;
type Effort = (typeof EFFORTS)[number];
const configuredEffort = process.env.SUPPORT_AGENT_EFFORT?.trim();
const EFFORT: Effort = EFFORTS.includes(configuredEffort as Effort) ? (configuredEffort as Effort) : "medium";

/** Model calls per visitor message: an answer, or a hand-off and the sentence after it. */
const MAX_ROUNDS = 3;

const TRANSFER_TOOL: Anthropic.Tool = {
  name: "transfer_to_human",
  description:
    "Hand the chat to FindRxNow's support team. Use when the visitor asks for a person, is still frustrated after " +
    "one attempt to help, or needs something outside what you can do. The chat window then shows the visitor that " +
    "a live rep is being contacted.",
  input_schema: {
    type: "object",
    properties: {
      reason: {
        type: "string",
        description: "Why the chat is handed over, in a few words, e.g. 'asked for a person' or 'refund request'.",
      },
      summary: {
        type: "string",
        description: "Two or three sentences for the support team: what the visitor needs and what was tried.",
      },
    },
    required: ["reason", "summary"],
    additionalProperties: false,
  },
  // The API validates the input against the schema. Eager input streaming stays off: the input is two short
  // strings, and the server-side validation is worth more here than streaming them.
  strict: true,
};

let client: Anthropic | undefined;

function getClient(): Anthropic {
  client ??= new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY?.trim(), maxRetries: 2, timeout: 60_000 });
  return client;
}

/**
 * Runs one visitor message through the agent and yields the reply as it streams: text deltas, and a "handoff"
 * event when the agent calls transfer_to_human (or declines to answer, which is handed to the team too).
 * `history` ends with the visitor's message; `context` is the per-request system message.
 */
export async function* runSupportTurn(history: ChatTurn[], context: string, signal: AbortSignal): AsyncGenerator<ChatEvent> {
  const messages: Anthropic.MessageParam[] = [
    ...history.map((turn): Anthropic.MessageParam => ({ role: turn.role, content: turn.text })),
    { role: "system", content: context },
  ];
  let wroteText = false;

  for (let round = 0; round < MAX_ROUNDS; round++) {
    const stream = getClient().messages.stream(
      {
        model: MODEL,
        max_tokens: 16_000,
        thinking: { type: "adaptive" },
        output_config: { effort: EFFORT },
        cache_control: { type: "ephemeral" },
        system: SYSTEM_PROMPT,
        tools: [TRANSFER_TOOL],
        messages,
      },
      { signal },
    );

    let separated = round === 0;
    for await (const event of stream) {
      if (event.type !== "content_block_delta" || event.delta.type !== "text_delta" || !event.delta.text) continue;
      // Text from a later round (after the hand-off) is a new paragraph of the same reply.
      if (!separated && wroteText) yield { type: "text", text: "\n\n" };
      separated = true;
      wroteText = true;
      yield { type: "text", text: event.delta.text };
    }
    const message = await stream.finalMessage();

    if (message.stop_reason === "refusal") {
      yield { type: "handoff" };
      return;
    }
    const toolUses = message.content.filter((block): block is Anthropic.ToolUseBlock => block.type === "tool_use");
    // Only a completed tool call runs: end_turn, max_tokens or a context limit end the reply as it is.
    if (message.stop_reason !== "tool_use" || toolUses.length === 0) return;

    messages.push({ role: "assistant", content: message.content });
    const results: Anthropic.ToolResultBlockParam[] = toolUses.map((toolUse) => {
      if (toolUse.name !== TRANSFER_TOOL.name) {
        return { type: "tool_result", tool_use_id: toolUse.id, is_error: true, content: `Unknown tool ${toolUse.name}.` };
      }
      return {
        type: "tool_result",
        tool_use_id: toolUse.id,
        content:
          "Hand-off started: the chat window now tells the visitor that a live rep is being contacted. Tell them in one " +
          "or two short sentences, in their language, that you are contacting the support team and they can keep this " +
          "window open. Don't say a person has joined or promise a wait time.",
      };
    });
    // A real deployment would put the case (toolUse.input.reason / .summary) in the support team's queue here.
    // There is no live-rep desk yet, so the hand-off is shown to the visitor and goes nowhere else.
    if (toolUses.some((toolUse) => toolUse.name === TRANSFER_TOOL.name)) yield { type: "handoff" };
    messages.push({ role: "user", content: results });
  }
}
