"use client";

import { useScrollLock } from "@base-ui/utils/useScrollLock";
import { cn } from "cn";
import Image from "next/image";
import { type ReactNode, type Ref, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { CloseIcon } from "@/components/media/media-icons";
import { posterSrc } from "@/components/media/media-players";
import { clampModelZoom, modelSource, modelZoomGoal } from "@/lib/media";
import type { ProductMedia } from "@/lib/media/types";

// Unlike a native Fullscreen API viewer, a fixed overlay keeps the model's WebGL drawing.
const DIALOG_MODEL_TILE_CLASS =
  "relative size-full overflow-clip data-[fullscreen=true]:fixed data-[fullscreen=true]:inset-0 data-[fullscreen=true]:z-20 data-[fullscreen=true]:bg-background";
// On the page the overlay has to clear the sticky header (z-30) and the floating action bar (z-40).
const PAGE_MODEL_TILE_CLASS =
  "relative size-full overflow-clip data-[fullscreen=true]:fixed data-[fullscreen=true]:inset-0 data-[fullscreen=true]:z-50 data-[fullscreen=true]:bg-background";
const MODEL_BUTTON_CLASS =
  "inline-flex size-11 cursor-pointer touch-manipulation items-center justify-center rounded-full bg-surface/90 p-0 text-foreground shadow-[0_2px_8px_color-mix(in_srgb,var(--foreground)_18%,transparent)] transition-[background-color,scale] hover:bg-surface active:scale-94 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ring disabled:cursor-not-allowed contrast-more:in-data-[fullscreen=true]:border contrast-more:in-data-[fullscreen=true]:border-foreground contrast-more:in-data-[fullscreen=true]:bg-surface in-data-[fullscreen=true]:size-12 motion-reduce:transition-none [&>svg]:size-[55%]";
const FOCUSABLE = 'button:not(:disabled), model-viewer, [tabindex]:not([tabindex="-1"])';

interface ModelViewerElement extends HTMLElement {
  cameraOrbit: string;
  getCameraOrbit: () => { phi: number; radius: number; theta: number };
  loaded: boolean;
  pause?: () => void;
}

interface ModelSlideProps {
  active: boolean;
  alt: string;
  item: Extract<ProductMedia, { type: "model" }>;
  /** Seen at least once: until then nothing loads, neither the model nor model-viewer's script. */
  mounted: boolean;
  /**
   * On the product page rather than in a dialog: the overlay locks the page, traps focus and clears the page's fixed
   * bars, and the tile shows the model's preview until it mounts.
   */
  page?: boolean;
  slot: string;
}

/** Liquid's model tile: <model-viewer> driven by product-model.js's zoom and fixed fullscreen controls. */
export function ModelSlide({ active, alt, item, mounted, page = false, slot }: ModelSlideProps) {
  const tileRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<ModelViewerElement | null>(null);
  const zoomRef = useRef<{ base: number; goal: number } | null>(null);
  const fullscreenRef = useRef<HTMLButtonElement>(null);
  const exitRef = useRef<HTMLButtonElement>(null);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [fullscreenRequested, setFullscreen] = useState(false);
  const fullscreen = fullscreenRequested && active;
  const src = modelSource(item);
  const poster = posterSrc(item.previewImage);

  useEffect(() => {
    const host = hostRef.current;
    if (!mounted || !host || !src) return;
    const viewer = document.createElement("model-viewer") as ModelViewerElement;
    viewer.className = "block size-full bg-foreground/6";
    viewer.setAttribute("alt", alt);
    viewer.setAttribute("camera-controls", "");
    viewer.setAttribute("interaction-prompt", "none");
    if (poster) viewer.setAttribute("poster", poster);
    viewer.setAttribute("reveal", "auto");
    viewer.setAttribute("src", src);
    viewer.setAttribute("touch-action", "none");
    const onLoad = () => {
      const base = Math.abs(viewer.getCameraOrbit().radius);
      zoomRef.current = { base, goal: base };
      viewer.setAttribute("min-camera-orbit", `auto auto ${clampModelZoom(base, 0)}m`);
      viewer.setAttribute("max-camera-orbit", `auto auto ${clampModelZoom(base, Infinity)}m`);
      setLoaded(true);
    };
    // A drag or pinch moves the camera too, so the next press steps from where the shopper left it.
    const onCameraChange = (event: Event) => {
      const state = zoomRef.current;
      if (
        !state ||
        (event as CustomEvent<{ source?: string }>).detail?.source !== "user-interaction"
      )
        return;
      state.goal = clampModelZoom(state.base, Math.abs(viewer.getCameraOrbit().radius));
    };
    viewer.addEventListener("load", onLoad);
    viewer.addEventListener("camera-change", onCameraChange);
    host.append(viewer);
    viewerRef.current = viewer;
    let cancelled = false;
    import("@google/model-viewer").catch(() => {
      if (!cancelled) setFailed(true);
    });
    return () => {
      cancelled = true;
      viewer.removeEventListener("load", onLoad);
      viewer.removeEventListener("camera-change", onCameraChange);
      viewer.remove();
      viewerRef.current = null;
      zoomRef.current = null;
      setLoaded(false);
      setFailed(false);
    };
  }, [alt, mounted, poster, src]);

  useEffect(() => {
    if (!active) viewerRef.current?.pause?.();
  }, [active]);

  // The page overlay renders in a portal and back, each time in a new host; the viewer moves with it, model loaded.
  useLayoutEffect(() => {
    const host = hostRef.current;
    const viewer = viewerRef.current;
    if (host && viewer && viewer.parentElement !== host) host.append(viewer);
    // oxlint-disable-next-line react/exhaustive-effect-dependencies -- the host changes whenever fullscreen does.
  }, [fullscreen]);

  // Escape leaves the overlay before the dialog sees it, as product-model.js does above the quick view.
  useEffect(() => {
    if (!fullscreen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopImmediatePropagation();
      setFullscreen(false);
      requestAnimationFrame(() => fullscreenRef.current?.focus({ preventScroll: true }));
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [fullscreen]);

  // product-model.js takes global.js's scroll lock and focus trap; a dialog already provides both. Base UI's lock
  // counts every holder, so the page stays locked until the last overlay or dialog lets go; null means this document.
  useScrollLock(fullscreen && page, null);

  useEffect(() => {
    const tile = tileRef.current;
    if (!fullscreen || !page || !tile) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Tab") return;
      const focusable = [...tile.querySelectorAll<HTMLElement>(FOCUSABLE)];
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) return;
      const inside = tile.contains(document.activeElement);
      if (event.shiftKey && (!inside || document.activeElement === first)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (!inside || document.activeElement === last)) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [fullscreen, page]);

  function zoom(direction: 1 | -1) {
    const viewer = viewerRef.current;
    const state = zoomRef.current;
    if (!viewer || !state) return;
    const orbit = viewer.getCameraOrbit();
    state.goal = modelZoomGoal(state.base, state.goal, direction);
    viewer.cameraOrbit = `${orbit.theta}rad ${orbit.phi}rad ${(orbit.radius < 0 ? -1 : 1) * state.goal}m`;
  }

  function toggleFullscreen(next: boolean) {
    setFullscreen(next);
    requestAnimationFrame(() =>
      (next ? exitRef.current : fullscreenRef.current)?.focus({ preventScroll: true }),
    );
  }

  const tile = (
    <div
      className={page ? PAGE_MODEL_TILE_CLASS : DIALOG_MODEL_TILE_CLASS}
      data-fullscreen={fullscreen}
      data-media-type="model"
      data-slot={slot}
      ref={tileRef}
    >
      {fullscreen ? (
        <button
          aria-label="Close"
          className={cn(
            MODEL_BUTTON_CLASS,
            "absolute end-[max(1rem,env(safe-area-inset-left),env(safe-area-inset-right))] top-[max(1rem,env(safe-area-inset-top))] z-3 [&>svg]:size-1/2",
          )}
          onClick={() => toggleFullscreen(false)}
          ref={exitRef}
          type="button"
        >
          <CloseIcon />
        </button>
      ) : null}
      <div className="size-full" ref={hostRef}>
        {(failed || (page && !mounted)) && item.previewImage ? (
          <Image
            alt={alt}
            className="object-contain"
            fill
            sizes="100vw"
            src={item.previewImage.url}
          />
        ) : null}
      </div>
      <div
        className="absolute end-3 bottom-3 z-2 flex gap-2 in-data-[fullscreen=true]:end-[max(1rem,env(safe-area-inset-left),env(safe-area-inset-right))] in-data-[fullscreen=true]:bottom-[max(5rem,calc(env(safe-area-inset-bottom)+1rem))]"
        role="group"
      >
        <ModelButton disabled={!loaded} label="Zoom in" onClick={() => zoom(1)}>
          <svg
            aria-hidden="true"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeWidth={2}
            viewBox="0 0 24 24"
          >
            <line x1="12" x2="12" y1="5" y2="19" />
            <line x1="5" x2="19" y1="12" y2="12" />
          </svg>
        </ModelButton>
        <ModelButton disabled={!loaded} label="Zoom out" onClick={() => zoom(-1)}>
          <svg
            aria-hidden="true"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeWidth={2}
            viewBox="0 0 24 24"
          >
            <line x1="5" x2="19" y1="12" y2="12" />
          </svg>
        </ModelButton>
        <ModelButton
          buttonRef={fullscreenRef}
          label={fullscreen ? "Exit fullscreen" : "View fullscreen"}
          onClick={() => toggleFullscreen(!fullscreen)}
        >
          <svg
            aria-hidden="true"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            viewBox="0 0 24 24"
          >
            <path
              d={
                fullscreen
                  ? "M8 3v3a2 2 0 0 1-2 2H3M21 8h-3a2 2 0 0 1-2-2V3M3 16h3a2 2 0 0 1 2 2v3M16 21v-3a2 2 0 0 1 2-2h3"
                  : "M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M8 21H5a2 2 0 0 1-2-2v-3M16 21h3a2 2 0 0 0 2-2v-3"
              }
            />
          </svg>
        </ModelButton>
      </div>
    </div>
  );
  // A transformed or contained ancestor (a carousel track, a sliding slide) would become the fixed overlay's
  // containing block; on the page the overlay escapes to the body. A dialog is already in the top layer.
  return fullscreen && page ? createPortal(tile, document.body) : tile;
}

interface ModelButtonProps {
  buttonRef?: Ref<HTMLButtonElement>;
  children: ReactNode;
  disabled?: boolean;
  label: string;
  onClick: () => void;
}

function ModelButton({ buttonRef, children, disabled, label, onClick }: ModelButtonProps) {
  return (
    <button
      aria-label={label}
      className={MODEL_BUTTON_CLASS}
      disabled={disabled}
      onClick={onClick}
      ref={buttonRef}
      type="button"
    >
      {children}
    </button>
  );
}
