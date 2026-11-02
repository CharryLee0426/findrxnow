"use client";

import { useAuth, useUser } from "@clerk/nextjs";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { ArrowRight, Menu, X } from "@/components/landing/icons";
import { QuintWordmark } from "@/components/landing/quint-wordmark";
import { useI18n } from "@/components/providers/i18n-provider";
import { User } from "@/components/ui/icons";
import { localizedPath } from "@/lib/i18n/config";
import { LanguageSwitcher } from "./language-switcher";

const SECTIONS = [
  { id: "how-it-works", key: "howItWorks" },
  { id: "quint", key: "quint" },
  { id: "delivery", key: "delivery" },
  { id: "safety", key: "safety" },
] as const;

/** Observed too, so the active-link indicator clears over the hero and the FAQ (neither has a nav link). */
const UNLINKED_SECTIONS = ["top", "faq"];

const LINKED_IDS = new Set<string>(SECTIONS.map(({ id }) => id));

/**
 * Landing-page nav (spec §3 row 1): fixed and transparent over the hero, blurred --bg-0 with a hairline once the
 * page scrolls. QUINT wordmark left, section links centered (lg+) with an active-section indicator, language,
 * account and the "Start assessment" CTA right. Below lg the links, CTA, account and language move into a panel.
 */
export function Navbar() {
  const { locale, t } = useI18n();
  const { isSignedIn } = useAuth();
  const { user } = useUser();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string | null>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  const closeMenu = useCallback(() => setMenuOpen(false), []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    // Track every observed section currently under the detection band and show the last one in page order.
    // Deriving the state from the whole set (rather than single enter/leave events) keeps the indicator right
    // when the band straddles two sections and the scroll direction reverses; over the unobserved stat tiles the
    // set is empty, so no link is marked.
    const inBand = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) inBand.add(entry.target.id);
          else inBand.delete(entry.target.id);
        }
        const current = [...document.querySelectorAll<HTMLElement>("main section[id]")]
          .map((el) => el.id)
          .filter((id) => inBand.has(id))
          .at(-1);
        setActiveSection(current && LINKED_IDS.has(current) ? current : null);
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    for (const id of [...LINKED_IDS, ...UNLINKED_SECTIONS]) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, []);

  // While the mobile panel is open: Escape closes it (focus back on the toggle), the page behind does not
  // scroll and is inert (Tab can't reach content hidden under the panel), and widening the window to the
  // desktop layout closes it.
  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setMenuOpen(false);
      toggleRef.current?.focus();
    };
    const desktop = window.matchMedia("(min-width: 1024px)");
    const onBreakpoint = () => {
      if (desktop.matches) setMenuOpen(false);
    };
    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    root.style.overflow = "hidden";
    const behind = [
      document.getElementById("main"),
      document.querySelector<HTMLElement>(".theme-quint > footer"),
      document.getElementById("support-chat-launcher"),
    ].filter(
      (el): el is HTMLElement => el !== null,
    );
    behind.forEach((el) => {
      el.inert = true;
    });
    window.addEventListener("keydown", onKeyDown);
    desktop.addEventListener("change", onBreakpoint);
    return () => {
      root.style.overflow = previousOverflow;
      behind.forEach((el) => {
        el.inert = false;
      });
      window.removeEventListener("keydown", onKeyDown);
      desktop.removeEventListener("change", onBreakpoint);
    };
  }, [menuOpen]);

  const solid = scrolled || menuOpen;
  const startHref = localizedPath(locale, "/get-started");
  const accountHref = localizedPath(locale, isSignedIn ? "/account" : "/sign-in");
  const accountLabel = isSignedIn ? t.common.myAccount : t.common.signIn;
  const accountIcon =
    isSignedIn && user?.imageUrl ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={user.imageUrl} alt="" className="size-7 shrink-0 rounded-full object-cover ring-1 ring-white/15" />
    ) : (
      <User className="size-[18px] shrink-0" />
    );

  return (
    <MotionConfig reducedMotion="user">
      <header
        className={`fixed inset-x-0 top-0 z-50 border-b transition-[background-color,border-color] duration-300 ${
          menuOpen
            ? "border-hairline bg-bg-0/95 backdrop-blur-xl"
            : solid
              ? "border-hairline bg-bg-0/70 backdrop-blur-xl backdrop-saturate-150"
              : "border-transparent bg-transparent"
        }`}
      >
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-2.5 focus:z-10 focus:inline-flex focus:min-h-11 focus:items-center focus:rounded-pill focus:bg-bg-2 focus:px-5 focus:text-[16px] focus:font-medium focus:text-text-1 focus:ring-1 focus:ring-hairline"
        >
          {t.common.skipToContent}
        </a>

        <div className="q-container flex h-16 items-center gap-2 lg:grid lg:h-[72px] lg:grid-cols-[1fr_auto_1fr] lg:gap-6">
          <QuintWordmark
            locale={locale}
            by={t.nav.wordmarkBy}
            onClick={closeMenu}
            className="justify-self-start"
          />

          <nav className="hidden lg:block">
            <ul className="flex items-center gap-1">
              {SECTIONS.map(({ id, key }) => {
                const active = activeSection === id;
                return (
                  <li key={id}>
                    <Link
                      href={localizedPath(locale, `/#${id}`)}
                      aria-current={active ? "location" : undefined}
                      className={`relative isolate inline-flex h-11 items-center whitespace-nowrap rounded-pill px-3 text-[16px] font-medium transition-colors duration-200 xl:px-4 ${
                        active ? "text-text-1" : "text-text-2 hover:text-text-1"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="quint-nav-active"
                          aria-hidden="true"
                          className="absolute inset-x-0 inset-y-1 -z-10 rounded-pill bg-white/[0.07] ring-1 ring-inset ring-white/10"
                          transition={{ type: "spring", stiffness: 520, damping: 42 }}
                        >
                          <span className="absolute -bottom-px left-1/2 h-px w-6 -translate-x-1/2 bg-gradient-to-r from-transparent via-quint-300 to-transparent" />
                        </motion.span>
                      )}
                      {t.nav[key]}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="ml-auto flex items-center gap-2 lg:ml-0 lg:gap-3 lg:justify-self-end">
            <div className="hidden lg:block">
              <LanguageSwitcher tone="quint" />
            </div>
            {/* Icon-only between lg and xl so the Spanish labels fit; the aria-label names it at every width. */}
            <Link
              href={accountHref}
              aria-label={accountLabel}
              title={accountLabel}
              className="hidden h-11 min-w-11 items-center justify-center gap-2 whitespace-nowrap rounded-pill text-[16px] font-medium text-text-2 ring-1 ring-inset ring-hairline transition-colors duration-200 hover:text-text-1 hover:ring-white/20 lg:inline-flex xl:pl-3.5 xl:pr-4"
            >
              {accountIcon}
              <span className="hidden xl:inline">{accountLabel}</span>
            </Link>
            <Link href={startHref} className="btn-primary hidden min-h-11 px-4 min-[375px]:inline-flex lg:min-h-[52px] lg:px-6">
              {t.nav.start}
            </Link>
            <button
              ref={toggleRef}
              type="button"
              className="quint-menu-toggle -mr-1.5 grid size-11 shrink-0 place-items-center rounded-pill text-text-1 transition-colors hover:bg-white/[0.06] lg:hidden"
              aria-expanded={menuOpen}
              aria-controls={menuId}
              aria-label={menuOpen ? t.common.closeMenu : t.common.openMenu}
              onClick={() => setMenuOpen((open) => !open)}
            >
              {menuOpen ? <X className="size-6" /> : <Menu className="size-6" />}
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            key="quint-mobile-menu"
            id={menuId}
            className="fixed inset-x-0 bottom-0 top-16 z-40 lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
          >
            <div aria-hidden="true" className="absolute inset-0 bg-bg-0/70 backdrop-blur-sm" onClick={closeMenu} />
            <motion.div
              className="q-noise relative isolate max-h-full overflow-y-auto overscroll-contain border-b border-hairline bg-bg-0/95 shadow-[0_32px_64px_-24px_rgba(0,0,0,0.8)] backdrop-blur-xl"
              initial={{ y: -12 }}
              animate={{ y: 0 }}
              exit={{ y: -12 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            >
              <div className="q-container pb-8 pt-2">
                <nav>
                  <ul>
                    {SECTIONS.map(({ id, key }) => {
                      const active = activeSection === id;
                      return (
                        <li key={id} className="border-b border-hairline">
                          <Link
                            href={localizedPath(locale, `/#${id}`)}
                            onClick={closeMenu}
                            aria-current={active ? "location" : undefined}
                            className="group flex min-h-16 items-center justify-between gap-4 py-3 text-[22px] font-semibold leading-tight tracking-[-0.01em] text-text-1"
                          >
                            <span className="flex items-center gap-3">
                              <span
                                aria-hidden="true"
                                className={`size-1.5 shrink-0 rounded-full transition-colors ${
                                  active ? "bg-quint-400 shadow-[0_0_10px_rgba(90,166,255,0.9)]" : "bg-white/15"
                                }`}
                              />
                              {t.nav[key]}
                            </span>
                            <ArrowRight className="size-5 shrink-0 text-text-2 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-text-1" />
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </nav>

                <div className="mt-8 flex flex-col gap-3">
                  <Link href={startHref} onClick={closeMenu} className="btn-primary w-full">
                    {t.nav.start}
                    <ArrowRight className="size-[18px]" />
                  </Link>
                  <Link href={accountHref} onClick={closeMenu} className="btn-secondary w-full">
                    {accountIcon}
                    {accountLabel}
                  </Link>
                </div>

                <div className="mt-8 flex items-center justify-between gap-4 border-t border-hairline pt-6">
                  <span aria-hidden="true" className="text-[16px] text-text-2">
                    {t.common.language}
                  </span>
                  <LanguageSwitcher tone="quint" />
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}
