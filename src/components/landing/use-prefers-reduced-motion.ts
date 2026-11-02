"use client";

import { useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

function subscribe(onChange: () => void) {
  const mq = window.matchMedia(QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

const getSnapshot = () => window.matchMedia(QUERY).matches;
const getServerSnapshot = () => null;

/**
 * prefers-reduced-motion as a live store: `null` on the server and during hydration ("unknown"), then
 * true/false, re-rendering whenever the visitor changes the OS setting. framer-motion's useReducedMotion reads
 * the preference once, so a change after load would otherwise be ignored.
 */
export function usePrefersReducedMotion(): boolean | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
