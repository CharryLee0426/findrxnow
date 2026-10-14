"use client";

import { useAuth, useUser } from "@clerk/nextjs";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useI18n } from "@/components/providers/i18n-provider";
import { Menu, User, XMark } from "@/components/ui/icons";
import { localizedPath } from "@/lib/i18n/config";
import { LanguageSwitcher } from "./language-switcher";
import { Logo } from "./logo";

const SECTIONS = ["science", "compare", "process", "safety"] as const;

export function Navbar() {
  const { locale, t } = useI18n();
  const { isSignedIn } = useAuth();
  const { user } = useUser();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActiveSection(entry.target.id);
        }
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    for (const id of SECTIONS) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, []);

  const solid = scrolled || menuOpen;
  const tone = solid ? "dark" : "light";

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${
        solid ? "bg-white/85 shadow-[0_1px_0_rgba(15,23,42,0.06)] backdrop-blur-xl" : "bg-transparent"
      }`}
    >
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:text-sm"
      >
        {t.common.skipToContent}
      </a>
      <nav className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-6 px-5 sm:px-8">
        <Logo locale={locale} tone={tone} />

        <ul className="hidden items-center gap-1 lg:flex">
          {SECTIONS.map((id) => (
            <li key={id}>
              <Link
                href={localizedPath(locale, `/#${id}`)}
                className={`relative rounded-full px-4 py-2 text-[14px] font-medium transition-colors ${
                  solid ? "text-ink-soft hover:text-ink" : "text-white/80 hover:text-white"
                } ${activeSection === id ? (solid ? "text-ink" : "text-white") : ""}`}
              >
                {t.nav[id]}
                <span
                  className={`absolute inset-x-4 -bottom-0.5 h-0.5 origin-left rounded-full bg-brand-500 transition-transform duration-300 ${
                    activeSection === id ? "scale-x-100" : "scale-x-0"
                  }`}
                />
              </Link>
            </li>
          ))}
        </ul>

        <div className="hidden items-center gap-3 lg:flex">
          <LanguageSwitcher tone={tone} />
          <Link
            href={localizedPath(locale, "/get-started")}
            className="inline-flex h-10 items-center rounded-full bg-gradient-to-b from-brand-500 to-brand-600 px-5 text-[12px] font-bold uppercase tracking-[0.08em] text-white shadow-glow transition-transform hover:-translate-y-px"
          >
            {t.common.getStarted}
          </Link>
          {isSignedIn ? (
            <Link
              href={localizedPath(locale, "/account")}
              className={`inline-flex h-8 items-center gap-2 rounded-full pl-1 pr-3 text-[12px] font-semibold ring-1 transition-colors ${
                solid ? "text-ink ring-line hover:bg-canvas" : "text-white ring-white/30 hover:bg-white/10"
              }`}
            >
              {user?.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={user.imageUrl} alt="" className="size-6 rounded-full object-cover" />
              ) : (
                <User className="ml-1 size-4" />
              )}
              {t.common.myAccount}
            </Link>
          ) : (
            <Link
              href={localizedPath(locale, "/sign-in")}
              className={`inline-flex h-8 items-center rounded-full px-3.5 text-[12px] font-semibold ring-1 transition-colors ${
                solid ? "text-ink ring-line hover:bg-canvas" : "text-white ring-white/30 hover:bg-white/10"
              }`}
            >
              {t.common.signIn}
            </Link>
          )}
        </div>

        <button
          type="button"
          className={`grid size-10 place-items-center rounded-full lg:hidden ${solid ? "text-ink" : "text-white"}`}
          aria-expanded={menuOpen}
          aria-label={menuOpen ? t.common.closeMenu : t.common.openMenu}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <XMark className="size-6" /> : <Menu className="size-6" />}
        </button>
      </nav>

      {menuOpen && (
        <div className="border-t border-line bg-white px-5 pb-6 pt-2 lg:hidden">
          <ul className="flex flex-col">
            {SECTIONS.map((id) => (
              <li key={id}>
                <Link
                  href={localizedPath(locale, `/#${id}`)}
                  onClick={() => setMenuOpen(false)}
                  className="block border-b border-line py-4 font-display text-lg font-bold tracking-tight text-ink"
                >
                  {t.nav[id]}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-5 flex flex-col gap-3">
            <Link
              href={localizedPath(locale, "/get-started")}
              className="flex h-12 items-center justify-center rounded-full bg-brand-600 text-sm font-bold uppercase tracking-[0.08em] text-white shadow-glow"
            >
              {t.common.getStarted}
            </Link>
            <Link
              href={localizedPath(locale, isSignedIn ? "/account" : "/sign-in")}
              className="flex h-11 items-center justify-center rounded-full text-sm font-semibold text-ink ring-1 ring-line"
            >
              {isSignedIn ? t.common.myAccount : t.common.signIn}
            </Link>
            <LanguageSwitcher className="self-center" />
          </div>
        </div>
      )}
    </header>
  );
}
