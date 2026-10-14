import type { NextClerkProviderProps } from "@clerk/nextjs/types";

/** Matches Clerk's prebuilt components to the site's design system (see globals.css tokens). */
export const clerkAppearance: NextClerkProviderProps["appearance"] = {
  cssLayerName: "clerk",
  variables: {
    colorPrimary: "#2563eb",
    colorForeground: "#0b1020",
    colorMutedForeground: "#6b7286",
    colorBackground: "#ffffff",
    colorInput: "#ffffff",
    colorInputForeground: "#0b1020",
    colorNeutral: "#0b1020",
    colorDanger: "#e5484d",
    fontFamily: "var(--font-inter), ui-sans-serif, system-ui, sans-serif",
    fontFamilyButtons: "var(--font-inter), ui-sans-serif, system-ui, sans-serif",
    fontSize: "0.9rem",
    borderRadius: "0.85rem",
  },
  options: {
    socialButtonsVariant: "blockButton",
    socialButtonsPlacement: "top",
    logoPlacement: "none",
    showOptionalFields: true,
  },
  elements: {
    rootBox: "w-full",
    cardBox: "w-full max-w-none shadow-none",
    card: "shadow-none border-0 bg-transparent p-0",
    header: "items-start text-left",
    headerTitle: "font-display text-[28px] font-extrabold leading-tight tracking-[-0.04em] text-left",
    headerSubtitle: "text-[14px] text-left",
    socialButtons: "grid-cols-2",
    socialButtonsBlockButton: "h-11 rounded-full border-line hover:bg-canvas",
    formButtonPrimary:
      "h-11 rounded-full bg-brand-600 text-sm font-semibold shadow-glow hover:bg-brand-700 normal-case",
    formFieldInput: "h-11 rounded-xl",
    footer: "bg-transparent",
  },
};
