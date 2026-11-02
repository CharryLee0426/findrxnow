"use client";

import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";

import {
  HOLD_HIDDEN,
  HOLD_OFFSCREEN,
  HOLD_PAUSED,
  createDissolveEngine,
  type DissolveEngine,
} from "./dissolving-tablet/engine";

/*
 * Hero visual (spec §5): the QUINT tablet fizzing upward into a plume of blue bubbles on a 2-D canvas.
 *
 * Server render and no-JS show `fallbackSrc` (a static frame exported from this canvas). After mount, when motion
 * is allowed and a 2-D canvas exists, the canvas mounts on top and crossfades in once its first frame is drawn.
 * The wrapper's box is fixed by CSS, so nothing shifts. Under prefers-reduced-motion the static image stays; if that
 * image is missing, a single still canvas frame is drawn instead so the hero is never empty.
 */

export type DissolvingTabletProps = {
  /** CSS width; default 560 desktop, 100% mobile. */
  width?: number | string;
  /** CSS height; default 640 desktop, 420 mobile. */
  height?: number | string;
  /** Default 1800 desktop, 700 mobile. */
  particleCount?: number;
  paused?: boolean;
  /** Static frame shown under reduced motion / no canvas / no JS. */
  fallbackSrc?: string;
  /** Accessible label (localized). */
  label?: string;
  className?: string;
};

const TABLET_SRC = "/brand/quint-tablet.svg";
const DEFAULT_FALLBACK = "/brand/quint-dissolve-static.png";
/** Intrinsic size of the exported static frame (the 560 × 640 design frame at 2×); shown with object-fit: cover,
 *  which is the same mapping the engine uses for the live scene. */
const FALLBACK_W = 1120;
const FALLBACK_H = 1280;
const MOBILE_QUERY = "(max-width: 767px)";
const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";
const DESKTOP_PARTICLES = 1800;
const MOBILE_PARTICLES = 700;

/* prefers-reduced-motion as an external store: null on the server / during hydration ("unknown"). */
function subscribeReduced(onChange: () => void) {
  const mq = window.matchMedia(REDUCED_QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}
const getReduced = () => window.matchMedia(REDUCED_QUERY).matches;
const getReducedServer = () => null;

let canvasSupport: boolean | undefined;
function supports2D(): boolean {
  if (canvasSupport === undefined) {
    try {
      canvasSupport = !!document.createElement("canvas").getContext("2d");
    } catch {
      canvasSupport = false;
    }
  }
  return canvasSupport;
}
const noopSubscribe = () => () => {};
const getSupportServer = () => false;

function toCss(v: number | string | undefined): string | undefined {
  return typeof v === "number" ? `${v}px` : v;
}

export function DissolvingTablet({
  width,
  height,
  particleCount,
  paused = false,
  fallbackSrc = DEFAULT_FALLBACK,
  label,
  className,
}: DissolvingTabletProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<DissolveEngine | null>(null);
  const pausedRef = useRef(paused);

  const reduced = useSyncExternalStore(subscribeReduced, getReduced, getReducedServer);
  const canvasOk = useSyncExternalStore(noopSubscribe, supports2D, getSupportServer);
  const [imageFailed, setImageFailed] = useState(false);
  // Which mode's canvas has drawn its first frame (drives the crossfade).
  const [drawn, setDrawn] = useState<"live" | "still" | null>(null);

  const mode: "static" | "live" | "still" =
    !canvasOk || reduced === null ? "static" : reduced ? (imageFailed ? "still" : "static") : "live";
  const canvasShown = mode !== "static" && drawn === mode;

  useEffect(() => {
    pausedRef.current = paused;
    engineRef.current?.setHold(HOLD_PAUSED, paused);
  }, [paused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrapper = wrapperRef.current;
    if (mode === "static" || !canvas || !wrapper) return;

    const count =
      particleCount ?? (window.matchMedia(MOBILE_QUERY).matches ? MOBILE_PARTICLES : DESKTOP_PARTICLES);
    let engine: DissolveEngine;
    try {
      engine = createDissolveEngine(canvas, {
        particleCount: count,
        tabletSrc: TABLET_SRC,
        fontFamily: getComputedStyle(wrapper).fontFamily,
        onFirstFrame: () => setDrawn(mode),
      });
    } catch {
      return; // no usable 2-D context after all: the static image stays
    }
    engineRef.current = engine;

    if (mode === "still") {
      engine.still();
    } else {
      engine.setHold(HOLD_PAUSED, pausedRef.current);
      engine.setHold(HOLD_HIDDEN, document.hidden);
      engine.setHold(HOLD_OFFSCREEN, true); // until the observer reports
    }

    const rect = wrapper.getBoundingClientRect();
    engine.resize(rect.width, rect.height);
    const ro = new ResizeObserver((entries) => {
      const box = entries[entries.length - 1].contentRect;
      engine.resize(box.width, box.height);
    });
    ro.observe(wrapper);

    let io: IntersectionObserver | null = null;
    const onVisibility = () => engine.setHold(HOLD_HIDDEN, document.hidden);
    if (mode === "live") {
      io = new IntersectionObserver(
        (entries) => engine.setHold(HOLD_OFFSCREEN, !entries[entries.length - 1].isIntersecting),
        { rootMargin: "80px 0px" },
      );
      io.observe(wrapper);
      document.addEventListener("visibilitychange", onVisibility);
    }

    return () => {
      ro.disconnect();
      io?.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      engine.destroy();
      engineRef.current = null;
      setDrawn(null);
    };
  }, [mode, particleCount]);

  const style: CSSProperties = { width: toCss(width), height: toCss(height) };
  const sizeClasses = [
    width === undefined ? "w-full md:w-[560px]" : "",
    height === undefined ? "h-[420px] md:h-[640px]" : "",
  ].join(" ");
  const sizes = typeof width === "number" ? `${width}px` : width === undefined ? "(max-width: 767px) 100vw, 560px" : "100vw";

  return (
    <div
      ref={wrapperRef}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={`relative isolate max-w-full shrink-0 overflow-hidden ${sizeClasses} ${className ?? ""}`}
      style={style}
    >
      <Image
        src={fallbackSrc}
        alt=""
        width={FALLBACK_W}
        height={FALLBACK_H}
        sizes={sizes}
        loading="eager"
        fetchPriority="high"
        draggable={false}
        onError={() => setImageFailed(true)}
        className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover transition-opacity duration-700 ease-out"
        style={{ opacity: canvasShown || imageFailed ? 0 : 1 }}
      />
      {mode !== "static" && (
        <canvas
          ref={canvasRef}
          data-dissolving-tablet=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full transition-opacity duration-700 ease-out"
          style={{ opacity: canvasShown ? 1 : 0 }}
        />
      )}
    </div>
  );
}
