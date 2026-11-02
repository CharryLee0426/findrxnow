import type { Dictionary } from "@/lib/i18n/dictionaries";
import { Mic } from "./icons";

/**
 * Floating entrance to the voice agent, bottom-right on every scroll position of the homepage. The agent is a
 * separate app (the Duplex Voice Lab) that asks for the microphone, so it opens in a new tab.
 *
 * Render it inside <main>: the mobile menu makes <main> inert and covers it (z-40 over this z-30), so the button
 * can't be reached behind the open menu. Phones get the short label so the pill doesn't cover the page.
 */
export function VoiceAgentEntrance({ href, t }: { href: string; t: Dictionary }) {
  const v = t.voiceAgent;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 z-30 inline-flex min-h-[52px] items-center gap-3 rounded-pill bg-bg-2/85 py-1.5 pl-1.5 pr-5 text-[16px] font-medium text-text-1 shadow-[0_16px_40px_-12px_rgba(0,0,0,0.8)] ring-1 ring-inset ring-white/15 backdrop-blur-xl backdrop-saturate-150 transition-[transform,box-shadow] duration-200 ease-out hover:scale-[1.02] hover:shadow-[var(--glow)] hover:ring-quint-400/50 active:scale-[0.98] sm:bottom-6 sm:right-6"
    >
      <span className="relative grid size-10 shrink-0 place-items-center rounded-full bg-[linear-gradient(135deg,#2b7fff,#5aa6ff)] text-bg-0">
        <span
          aria-hidden="true"
          className="absolute inset-0 animate-ping rounded-full bg-quint-400/40 [animation-duration:2.4s] motion-reduce:hidden"
        />
        <Mic className="relative size-5" strokeWidth={2} />
      </span>
      <span className="sm:hidden">{v.short}</span>
      <span className="hidden sm:inline">{v.cta}</span>
      <span className="sr-only"> ({v.newTab})</span>
    </a>
  );
}
