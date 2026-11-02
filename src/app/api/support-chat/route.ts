import Anthropic from "@anthropic-ai/sdk";
import { auth } from "@clerk/nextjs/server";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { formatPrice } from "@/lib/i18n/format";
import { SUPPORT_EMAIL } from "@/lib/site";
import { getQuintPrice } from "@/lib/stripe";
import { runSupportTurn } from "@/lib/support-agent/agent";
import { supportAgentEnabled } from "@/lib/support-agent/config";
import { contextMessage } from "@/lib/support-agent/prompt";
import {
  CHAT_LIMITS,
  type ChatEvent,
  type ChatRequestError,
  type ChatTurn,
} from "@/lib/support-agent/protocol";

/*
 * POST /api/support-chat — one visitor message to the support agent, answered as a stream of newline-delimited
 * JSON events (see src/lib/support-agent/protocol.ts). Stateless: the widget sends the conversation each time.
 */

function fail(error: ChatRequestError, status: number) {
  return Response.json({ error }, { status, headers: { "Cache-Control": "no-store" } });
}

/** Browsers send Origin on every POST; another site's page must not spend this deployment's API key. */
function fromThisSite(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

type ParsedRequest = { locale: Locale; page: string; handoff: boolean; messages: ChatTurn[] };

function parseRequest(body: unknown): ParsedRequest | ChatRequestError {
  if (!body || typeof body !== "object") return "invalid";
  const { locale, page, handoff, messages } = body as Record<string, unknown>;
  if (!Array.isArray(messages) || messages.length === 0 || messages.length > CHAT_LIMITS.turns) return "invalid";

  let total = 0;
  const turns: ChatTurn[] = [];
  for (const item of messages) {
    const { role, text } = (item ?? {}) as Record<string, unknown>;
    if ((role !== "user" && role !== "assistant") || typeof text !== "string" || !text.trim()) return "invalid";
    if (role === "user" && text.length > CHAT_LIMITS.messageChars) return "too_long";
    total += text.length;
    turns.push({ role, text });
  }
  if (total > CHAT_LIMITS.totalChars) return "too_long";
  // The conversation starts with the visitor and ends with the message being answered.
  if (turns[0].role !== "user" || turns.at(-1)?.role !== "user") return "invalid";

  return {
    locale: isLocale(locale) ? locale : "en",
    page: typeof page === "string" && page.startsWith("/") ? page.slice(0, 200) : "/",
    handoff: handoff === true,
    messages: turns,
  };
}

async function planPrice(locale: Locale): Promise<string | null> {
  try {
    const price = await getQuintPrice();
    return price ? formatPrice(price.unitAmount, price.currency, locale) : null;
  } catch {
    return null; // Stripe unreachable: the agent says it can't quote a price rather than failing the chat.
  }
}

function errorCode(error: unknown): "busy" | "failed" {
  if (error instanceof Anthropic.RateLimitError) return "busy";
  if (error instanceof Anthropic.APIError && error.status === 529) return "busy"; // overloaded
  return "failed";
}

export async function POST(request: Request) {
  if (!supportAgentEnabled()) return fail("unavailable", 503);
  if (!fromThisSite(request)) return fail("forbidden", 403);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return fail("invalid", 400);
  }
  const parsed = parseRequest(body);
  if (typeof parsed === "string") return fail(parsed, parsed === "too_long" ? 413 : 400);

  const [{ userId }, price] = await Promise.all([auth(), planPrice(parsed.locale)]);
  const context = contextMessage({
    locale: parsed.locale,
    page: parsed.page,
    signedIn: Boolean(userId),
    price,
    supportEmail: SUPPORT_EMAIL,
    handoff: parsed.handoff,
  });

  // Stops the model call when the visitor closes the page or starts a new chat mid-reply.
  const abort = new AbortController();
  request.signal.addEventListener("abort", () => abort.abort());
  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: ChatEvent) => controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      try {
        for await (const event of runSupportTurn(parsed.messages, context, abort.signal)) send(event);
        send({ type: "done" });
      } catch (error) {
        if (!abort.signal.aborted) {
          console.error("[support-chat]", error instanceof Anthropic.APIError ? `${error.status} ${error.message}` : error);
          send({ type: "error", code: errorCode(error) });
        }
      } finally {
        try {
          controller.close();
        } catch {
          // Already closed by a cancelled request.
        }
      }
    },
    cancel() {
      abort.abort();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Accel-Buffering": "no",
    },
  });
}
