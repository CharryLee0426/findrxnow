"use client";

import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import Link from "next/link";
import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { useI18n } from "@/components/providers/i18n-provider";
import { ArrowUp, ChatBubble, ChevronDown, Headset, RotateCcw, XMark } from "@/components/ui/icons";
import { localizedPath, stripLocale, type Locale } from "@/lib/i18n/config";
import { CHAT_LIMITS, type ChatEvent, type ChatRequest, type ChatTurn } from "@/lib/support-agent/protocol";

/*
 * Support chat: a round button fixed bottom-right on every page that opens a chat panel with the support agent
 * (POST /api/support-chat). Full screen on phones, a floating card from 640 px up.
 *
 * When the agent hands the chat over (the visitor asks for a person, or the agent can't help), the panel shows
 * "Contacting a live rep…" until the chat is reset. There is no live-rep desk behind it yet: it is the visible
 * half of the hand-off only.
 *
 * The conversation lives in this component and in sessionStorage, so it survives navigation, reloads and a
 * language switch in the same tab, and is gone when the tab closes.
 */

type ErrorCode = "failed" | "busy" | "tooLong" | "unavailable";
type Item =
  | { id: string; kind: "user"; text: string }
  | { id: string; kind: "assistant"; text: string }
  | { id: string; kind: "error"; code: ErrorCode };
type Saved = { items: Item[]; handoff: boolean };

const STORAGE_KEY = "findrxnow:support-chat";
const PHONE_QUERY = "(max-width: 639.98px)";
/** Site paths the agent may write; they become links in the visitor's language. */
const PAGE_PATH = /(?<![\w/.-])\/(?:es\/)?(?:get-started|account|sign-in|sign-up)(?![\w/-])/g;

let idCounter = 0;
const newId = () => `${Date.now().toString(36)}-${(idCounter++).toString(36)}`;

const noSubscription = () => () => {};
/** True inside an iframe, such as the internal console's preview frames, where a chat button would only get in the way. */
const isFramed = () => window.self !== window.top;

function loadSaved(): Saved {
  const empty: Saved = { items: [], handoff: false };
  if (typeof window === "undefined") return empty;
  try {
    const saved = JSON.parse(window.sessionStorage.getItem(STORAGE_KEY) ?? "null") as Partial<Saved> | null;
    if (!saved || !Array.isArray(saved.items)) return empty;
    // A reply that was still streaming when the page unloaded has nothing worth keeping if it is empty.
    const items = saved.items.filter((item) => item?.kind === "error" || (typeof item?.text === "string" && item.text));
    return { items, handoff: saved.handoff === true };
  } catch {
    return empty;
  }
}

function save(state: Saved) {
  try {
    if (state.items.length === 0 && !state.handoff) window.sessionStorage.removeItem(STORAGE_KEY);
    else window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage blocked (private mode, disabled site data): the chat still works for this page view.
  }
}

/** The visible conversation as API turns, or null when it is past the size the endpoint accepts. */
function toTurns(items: Item[]): ChatTurn[] | null {
  const turns: ChatTurn[] = [];
  for (const item of items) {
    if (item.kind !== "error" && item.text.trim()) turns.push({ role: item.kind, text: item.text });
  }
  const total = turns.reduce((sum, turn) => sum + turn.text.length, 0);
  return turns.length > CHAT_LIMITS.turns || total > CHAT_LIMITS.totalChars ? null : turns;
}

async function* readEvents(body: ReadableStream<Uint8Array>): AsyncGenerator<ChatEvent> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let newline = buffer.indexOf("\n");
    while (newline >= 0) {
      const line = buffer.slice(0, newline).trim();
      buffer = buffer.slice(newline + 1);
      if (line) yield JSON.parse(line) as ChatEvent;
      newline = buffer.indexOf("\n");
    }
  }
}

async function responseError(response: Response): Promise<ErrorCode> {
  const { error } = ((await response.json().catch(() => ({}))) ?? {}) as { error?: string };
  if (response.status === 413 || error === "too_long") return "tooLong";
  if (response.status === 503 || error === "unavailable") return "unavailable";
  if (response.status === 429) return "busy";
  return "failed";
}

function linkify(text: string, locale: Locale, onNavigate: () => void): ReactNode[] {
  const parts: ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(PAGE_PATH)) {
    const index = match.index;
    parts.push(text.slice(last, index));
    parts.push(
      <Link
        key={index}
        href={localizedPath(locale, stripLocale(match[0]))}
        onClick={onNavigate}
        className="font-semibold text-brand-700 underline decoration-brand-300 underline-offset-2 hover:decoration-brand-700"
      >
        {match[0]}
      </Link>,
    );
    last = index + match[0].length;
  }
  parts.push(text.slice(last));
  return parts;
}

function TypingDots({ label }: { label: string }) {
  return (
    <span className="flex h-6 items-center gap-1" role="img" aria-label={label}>
      {[0, 150, 300].map((delay) => (
        <span
          key={delay}
          className="size-1.5 animate-bounce rounded-full bg-muted/70 [animation-duration:1s]"
          style={{ animationDelay: `${delay}ms` }}
        />
      ))}
    </span>
  );
}

export function SupportChat() {
  const { locale, t } = useI18n();
  const s = t.supportChat;
  const framed = useSyncExternalStore(noSubscription, isFramed, () => false);
  const panelId = useId();
  const titleId = useId();
  const inputId = useId();

  const [initial] = useState(loadSaved);
  const [items, setItems] = useState<Item[]>(initial.items);
  const [handoff, setHandoff] = useState(initial.handoff);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [replyingId, setReplyingId] = useState<string | null>(null);

  const launcherRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const stickToBottom = useRef(true);
  const requestRef = useRef<AbortController | null>(null);

  useEffect(() => save({ items, handoff }), [items, handoff]);
  useEffect(() => () => requestRef.current?.abort(), []);

  // Keep the newest message in view unless the visitor scrolled up to read.
  useEffect(() => {
    const list = listRef.current;
    if (list && stickToBottom.current) list.scrollTop = list.scrollHeight;
  }, [items, handoff, open]);

  // Opening: focus the message box (not on touch screens, where it would pop the keyboard over the greeting),
  // and on phones, where the panel covers the page, stop the page behind it from scrolling.
  useEffect(() => {
    if (!open) return;
    if (window.matchMedia("(pointer: fine)").matches) inputRef.current?.focus();
    if (!window.matchMedia(PHONE_QUERY).matches) return;
    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = previousOverflow;
    };
  }, [open]);

  const closePanel = () => {
    setOpen(false);
    launcherRef.current?.focus();
  };

  const closeOnPhone = () => {
    if (window.matchMedia(PHONE_QUERY).matches) setOpen(false);
  };

  const newChat = () => {
    requestRef.current?.abort();
    requestRef.current = null;
    setReplyingId(null);
    setItems([]);
    setHandoff(false);
    stickToBottom.current = true;
    inputRef.current?.focus();
  };

  const send = async (raw: string) => {
    const text = raw.trim();
    if (!text || replyingId) return;

    const userItem: Item = { id: newId(), kind: "user", text };
    const withMessage = [...items, userItem];
    const turns = toTurns(withMessage);
    stickToBottom.current = true;
    setDraft("");
    if (!turns) {
      setItems([...withMessage, { id: newId(), kind: "error", code: "tooLong" }]);
      return;
    }

    const replyId = newId();
    setItems([...withMessage, { id: replyId, kind: "assistant", text: "" }]);
    setReplyingId(replyId);
    const controller = new AbortController();
    requestRef.current = controller;

    let gotText = false;
    let handedOff = false;
    let error: ErrorCode | null = null;
    try {
      const payload: ChatRequest = { locale, page: window.location.pathname, handoff, messages: turns };
      const response = await fetch("/api/support-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      if (!response.ok || !response.body) {
        error = await responseError(response);
      } else {
        for await (const event of readEvents(response.body)) {
          if (event.type === "text") {
            gotText = true;
            setItems((current) =>
              current.map((item) =>
                item.id === replyId && item.kind === "assistant" ? { ...item, text: item.text + event.text } : item,
              ),
            );
          } else if (event.type === "handoff") {
            handedOff = true;
            setHandoff(true);
          } else if (event.type === "error") {
            error = event.code;
          }
        }
      }
    } catch {
      error = "failed";
    }
    // "Start a new chat" or leaving the page cancelled this reply; the chat it belonged to is gone.
    if (controller.signal.aborted) return;
    requestRef.current = null;
    setReplyingId(null);

    if (!gotText && handedOff) {
      setItems((current) =>
        current.map((item) => (item.id === replyId ? { ...item, text: s.handoffFallback } : item)),
      );
    } else if (!gotText) {
      setItems((current) => [
        ...current.filter((item) => item.id !== replyId),
        { id: newId(), kind: "error", code: error ?? "failed" },
      ]);
    } else if (error) {
      setItems((current) => [...current, { id: newId(), kind: "error", code: error }]);
    }
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    void send(draft);
  };

  const onInputKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    void send(draft);
  };

  if (framed) return null;

  const errorText: Record<ErrorCode, string> = s.errors;

  return (
    <MotionConfig reducedMotion="user">
      <button
        id="support-chat-launcher"
        ref={launcherRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={open ? s.close : s.open}
        title={open ? s.close : s.open}
        onClick={() => (open ? closePanel() : setOpen(true))}
        className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 z-30 grid size-14 place-items-center rounded-full bg-[linear-gradient(135deg,#2b7fff,#5aa6ff)] text-[#05070d] shadow-[0_16px_40px_-12px_rgba(43,127,255,0.8)] ring-1 ring-inset ring-white/30 transition-transform duration-200 ease-out hover:scale-105 active:scale-95 sm:bottom-6 sm:right-6"
      >
        {open ? <ChevronDown className="size-6" strokeWidth={2.2} /> : <ChatBubble className="size-6" strokeWidth={2} />}
        {handoff && !open && (
          <span aria-hidden="true" className="absolute right-0.5 top-0.5 size-3.5 rounded-full bg-amber-400 ring-2 ring-white" />
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            key="support-chat-panel"
            id={panelId}
            role="dialog"
            aria-labelledby={titleId}
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            onKeyDown={(event) => {
              if (event.key !== "Escape") return;
              event.stopPropagation();
              closePanel();
            }}
            className="fixed inset-0 z-[60] flex origin-bottom-right flex-col overflow-hidden bg-white font-sans text-ink sm:inset-auto sm:bottom-24 sm:right-6 sm:h-[min(640px,calc(100dvh-8rem))] sm:w-[400px] sm:rounded-[1.75rem] sm:shadow-float sm:ring-1 sm:ring-black/5"
          >
            <header className="flex shrink-0 items-center gap-3 bg-[linear-gradient(135deg,#071230_0%,#14275a_100%)] px-4 pb-4 pt-[max(1rem,env(safe-area-inset-top))] text-white sm:pt-4">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[linear-gradient(135deg,#2b7fff,#5aa6ff)] text-[#05070d]">
                <Headset className="size-5" strokeWidth={2} />
              </span>
              <div className="min-w-0 flex-1">
                <h2 id={titleId} className="truncate font-display text-[16px] font-extrabold tracking-tight">
                  {s.title}
                </h2>
                <p className="mt-0.5 flex items-center gap-1.5 text-[12.5px] text-white/75">
                  <span
                    aria-hidden="true"
                    className={`size-2 shrink-0 rounded-full ${handoff ? "animate-pulse bg-amber-400" : "bg-emerald-400"}`}
                  />
                  <span className="truncate">{handoff ? s.statusHandoff : s.status}</span>
                </p>
              </div>
              {(items.length > 0 || handoff) && (
                <button
                  type="button"
                  onClick={newChat}
                  aria-label={s.newChat}
                  title={s.newChat}
                  className="grid size-10 shrink-0 place-items-center rounded-full text-white/75 transition-colors hover:bg-white/10 hover:text-white"
                >
                  <RotateCcw className="size-[18px]" />
                </button>
              )}
              <button
                type="button"
                onClick={closePanel}
                aria-label={s.close}
                title={s.close}
                className="grid size-10 shrink-0 place-items-center rounded-full text-white/75 transition-colors hover:bg-white/10 hover:text-white"
              >
                <XMark className="size-5" />
              </button>
            </header>

            <div
              ref={listRef}
              role="log"
              aria-label={s.title}
              aria-busy={replyingId !== null}
              onScroll={(event) => {
                const list = event.currentTarget;
                stickToBottom.current = list.scrollHeight - list.scrollTop - list.clientHeight < 80;
              }}
              className="flex-1 space-y-3 overflow-y-auto overscroll-contain bg-canvas px-4 py-5"
            >
              <AssistantBubble label={s.assistant}>{s.greeting}</AssistantBubble>
              {items.length === 0 && (
                <div role="group" aria-label={s.suggestionsLabel} className="flex flex-wrap gap-2">
                  {s.suggestions.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => void send(suggestion)}
                      className="rounded-full bg-white px-3.5 py-2 text-[14px] font-semibold text-brand-700 ring-1 ring-brand-200 transition-colors hover:bg-brand-50"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              )}
              {items.map((item) => {
                if (item.kind === "user") {
                  return (
                    <div key={item.id} className="flex justify-end">
                      <p className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-brand-600 px-4 py-2.5 text-[15px] leading-relaxed text-white">
                        <span className="sr-only">{s.you}: </span>
                        {item.text}
                      </p>
                    </div>
                  );
                }
                if (item.kind === "assistant") {
                  return (
                    <AssistantBubble key={item.id} label={s.assistant}>
                      {item.text ? linkify(item.text, locale, closeOnPhone) : <TypingDots label={s.typing} />}
                    </AssistantBubble>
                  );
                }
                return (
                  <p
                    key={item.id}
                    role="alert"
                    className="mx-auto max-w-[90%] rounded-xl bg-red-50 px-3 py-2 text-center text-[13px] leading-snug text-red-700 ring-1 ring-red-100"
                  >
                    {errorText[item.code]}
                  </p>
                );
              })}
            </div>

            {handoff && (
              <div role="status" className="flex shrink-0 gap-3 border-t border-amber-200 bg-amber-50 px-4 py-3">
                <span aria-hidden="true" className="relative mt-1.5 flex size-2.5 shrink-0">
                  <span className="absolute inset-0 animate-ping rounded-full bg-amber-400/70" />
                  <span className="relative size-2.5 rounded-full bg-amber-500" />
                </span>
                <div className="min-w-0">
                  <p className="text-[14px] font-semibold text-amber-950">
                    {s.handoffTitle}
                    <span aria-hidden="true">
                      <span className="animate-blink">.</span>
                      <span className="animate-blink [animation-delay:200ms]">.</span>
                      <span className="animate-blink [animation-delay:400ms]">.</span>
                    </span>
                  </p>
                  <p className="mt-0.5 text-[13px] leading-snug text-amber-900">{s.handoffBody}</p>
                </div>
              </div>
            )}

            <form
              onSubmit={onSubmit}
              className="shrink-0 border-t border-line bg-white px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3"
            >
              <div className="flex items-end gap-2 rounded-2xl bg-canvas py-1.5 pl-3.5 pr-1.5 ring-1 ring-line transition-shadow focus-within:ring-2 focus-within:ring-brand-500">
                <label htmlFor={inputId} className="sr-only">
                  {s.placeholder}
                </label>
                <textarea
                  id={inputId}
                  ref={inputRef}
                  rows={1}
                  value={draft}
                  maxLength={CHAT_LIMITS.messageChars}
                  onChange={(event) => setDraft(event.target.value)}
                  onKeyDown={onInputKeyDown}
                  placeholder={s.placeholder}
                  className="max-h-32 min-h-9 flex-1 resize-none bg-transparent py-1.5 text-base leading-6 text-ink outline-none [field-sizing:content] placeholder:text-muted sm:text-[15px]"
                />
                <button
                  type="submit"
                  disabled={!draft.trim() || replyingId !== null}
                  aria-label={s.send}
                  title={s.send}
                  className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-600 text-white transition-colors hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-line disabled:text-muted"
                >
                  <ArrowUp className="size-[18px]" strokeWidth={2.2} />
                </button>
              </div>
              <p className="mt-2 text-center text-[12px] leading-snug text-muted">{s.disclaimer}</p>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}

function AssistantBubble({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex">
      <p className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-bl-md bg-white px-4 py-2.5 text-[15px] leading-relaxed text-ink shadow-[0_1px_2px_rgb(15_23_42/0.05)] ring-1 ring-line">
        <span className="sr-only">{label}: </span>
        {children}
      </p>
    </div>
  );
}
