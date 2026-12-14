"use client";

import { cn } from "cn";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  type KeyboardEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

import { PauseGlyph, PlayGlyph } from "@/components/ui/media-glyphs";

// Liquid's slide controls sit on photography, so they keep one dark disc and white glyph in both colour modes.
const ARROW_CLASS =
  "absolute z-20 grid size-11 cursor-pointer place-items-center rounded-full border border-white/25 bg-black/45 text-white backdrop-blur-[4px] transition-[background-color,border-color,scale] duration-150 hover:scale-[1.08] hover:border-white/45 hover:bg-black/60 hover:shadow-[0_4px_16px_rgba(0,0,0,0.18)] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-white min-[750px]:top-1/2 min-[750px]:size-12 min-[750px]:-translate-y-1/2 motion-reduce:transition-none";

export interface HeroCarouselLabels {
  carousel: string;
  next: string;
  pause: string;
  play: string;
  previous: string;
  /** "{current} of {total}" with both placeholders. */
  slideOf: string;
  /** "Go to slide {n}". */
  goTo: string;
}

interface HeroCarouselProps {
  autoplay: boolean;
  autoplayInterval: number;
  className?: string;
  labels: HeroCarouselLabels;
  pauseOnHover: boolean;
  showArrows: boolean;
  showPagination: boolean;
  slides: ReactNode[];
  transition: "fade" | "slide";
}

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia(REDUCED_MOTION_QUERY).matches,
    // The server cannot know; assume motion and let the client correct it before autoplay starts.
    () => false,
  );
}

export function HeroCarousel({
  autoplay,
  autoplayInterval,
  className,
  labels,
  pauseOnHover,
  showArrows,
  showPagination,
  slides,
  transition,
}: HeroCarouselProps) {
  const count = slides.length;
  const [active, setActive] = useState(0);
  // The shopper's explicit pause wins over hover and focus, which pause only while they last.
  const [userPaused, setUserPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const reducedMotion = usePrefersReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);

  const isMulti = count > 1;
  // Liquid hides the arrows on phones, which leaves a fade carousel without dots unreachable; they move to the bottom corners instead.
  const arrowPlacement = showPagination ? "max-[750px]:hidden" : "bottom-2 min-[750px]:bottom-auto";
  const canAutoplay = autoplay && isMulti && !reducedMotion;
  const isRunning = canAutoplay && !userPaused && !focused && !(pauseOnHover && hovered);

  // Later slides stay display:none until the page has loaded, so their media never competes with the LCP image.
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    let idle = 0;
    const arm = () => {
      idle = window.requestIdleCallback
        ? window.requestIdleCallback(() => setArmed(true), { timeout: 2000 })
        : window.setTimeout(() => setArmed(true), 200);
    };
    if (document.readyState === "complete") arm();
    else window.addEventListener("load", arm, { once: true });
    return () => {
      window.removeEventListener("load", arm);
      if (window.cancelIdleCallback) window.cancelIdleCallback(idle);
      else window.clearTimeout(idle);
    };
  }, []);

  const goTo = useCallback(
    (index: number) => {
      setArmed(true);
      setActive(((index % count) + count) % count);
    },
    [count],
  );

  useEffect(() => {
    if (!isRunning) return;
    const timer = window.setTimeout(() => goTo(active + 1), autoplayInterval * 1000);
    return () => window.clearTimeout(timer);
  }, [active, autoplayInterval, goTo, isRunning]);

  const onKeyDown = (event: KeyboardEvent) => {
    if (!isMulti) return;
    if (event.key === "ArrowRight") goTo(active + 1);
    else if (event.key === "ArrowLeft") goTo(active - 1);
    else return;
    event.preventDefault();
    // The old slide turns inert and would drop focus to <body>, which reads as leaving and resumes autoplay.
    if (event.target !== rootRef.current && !(event.target as HTMLElement).closest("button")) {
      rootRef.current?.focus();
    }
  };

  return (
    <div
      ref={rootRef}
      aria-label={labels.carousel}
      aria-roledescription="carousel"
      className={cn(
        "relative isolate overflow-hidden focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white",
        className,
      )}
      data-slot="hero-carousel"
      tabIndex={-1}
      onBlur={(event) => {
        if (!rootRef.current?.contains(event.relatedTarget as Node | null)) setFocused(false);
      }}
      onFocus={() => setFocused(true)}
      onKeyDown={onKeyDown}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      role="region"
    >
      <div
        aria-live={isRunning ? "off" : "polite"}
        className={cn(
          "grid size-full",
          transition === "slide" && "motion-safe:transition-transform motion-safe:duration-700",
        )}
        style={
          transition === "slide"
            ? { gridTemplateColumns: `repeat(${count}, 100%)`, translate: `${-active * 100}% 0` }
            : undefined
        }
      >
        {slides.map((slide, index) => {
          const isActive = index === active;
          return (
            <div
              key={index}
              aria-hidden={!isActive}
              aria-label={labels.slideOf
                .replace("{current}", String(index + 1))
                .replace("{total}", String(count))}
              aria-roledescription="slide"
              className={cn(
                "group/slide relative size-full data-[armed=false]:hidden",
                transition === "fade" &&
                  "col-start-1 row-start-1 motion-safe:transition-opacity motion-safe:duration-700",
                transition === "fade" && (isActive ? "z-10 opacity-100" : "z-0 opacity-0"),
              )}
              data-active={isActive || undefined}
              data-armed={armed || index === 0}
              inert={!isActive}
              role="group"
            >
              {slide}
            </div>
          );
        })}
      </div>

      {isMulti && showArrows && (
        <>
          <button
            aria-label={labels.previous}
            className={cn(ARROW_CLASS, arrowPlacement, "start-6")}
            onClick={() => goTo(active - 1)}
            type="button"
          >
            <ChevronLeft aria-hidden className="size-5 rtl:-scale-x-100" />
          </button>
          <button
            aria-label={labels.next}
            className={cn(ARROW_CLASS, arrowPlacement, "end-6")}
            onClick={() => goTo(active + 1)}
            type="button"
          >
            <ChevronRight aria-hidden className="size-5 rtl:-scale-x-100" />
          </button>
        </>
      )}

      {isMulti && (canAutoplay || showPagination) && (
        <div className="absolute bottom-2 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2">
          {canAutoplay && (
            <button
              aria-label={userPaused ? labels.play : labels.pause}
              className="relative -my-1.5 grid size-11 cursor-pointer place-items-center text-white before:absolute before:size-8 before:rounded-full before:bg-black/45 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white"
              onClick={() => setUserPaused((paused) => !paused)}
              type="button"
            >
              {userPaused ? (
                <PlayGlyph className="relative size-3.5" />
              ) : (
                <PauseGlyph className="relative size-3.5" />
              )}
            </button>
          )}
          {showPagination && (
            <div className="flex items-center gap-1 rounded-full bg-black/45 px-3 py-1 backdrop-blur-[8px]">
              {slides.map((_, index) => (
                <button
                  key={index}
                  aria-current={index === active ? "true" : undefined}
                  aria-label={labels.goTo.replace("{n}", String(index + 1))}
                  className="group grid h-6 w-6 cursor-pointer place-items-center transition-[width] duration-350 aria-current:w-9 focus-visible:rounded-full focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white motion-reduce:transition-none"
                  onClick={() => goTo(index)}
                  type="button"
                >
                  <span className="block h-2 w-2 rounded-full bg-white/90 transition-[width,background-color] duration-350 group-hover:bg-white group-aria-current:w-5 group-aria-current:bg-white motion-reduce:transition-none" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
