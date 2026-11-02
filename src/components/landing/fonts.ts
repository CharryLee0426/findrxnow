import { Geist, Geist_Mono } from "next/font/google";

/*
 * Landing-page typefaces (spec §2): Geist for UI and display, Geist Mono for labels.
 * Declared here and imported only by the homepage, so they are preloaded on that route alone;
 * the stacks in globals.css fall back to Inter / JetBrains Mono. next/font adds size-adjusted
 * fallback faces, so the swap does not shift layout.
 */
export const geist = Geist({
  subsets: ["latin"],
  variable: "--font-geist",
  display: "swap",
});

export const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
});

/** Class names that define --font-geist / --font-geist-mono on the landing root. */
export const landingFontVariables = `${geist.variable} ${geistMono.variable}`;
