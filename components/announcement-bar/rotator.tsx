"use client";

import { cn } from "cn";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState, useSyncExternalStore } from "react";

import { Container } from "@/components/ui/container";
import { Link } from "@/components/ui/link";
import { PauseGlyph, PlayGlyph } from "@/components/ui/media-glyphs";
import {
  type AnnouncementControl,
  activeMessageIndex,
  announcementControlSlots,
} from "@/lib/sections";
import type { AnnouncementMessage } from "@/lib/sections/types";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

// 44px wide and the bar's full height, as the Liquid bar's controls; 44px tall where phones need the target.
const CONTROL =
  "flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xs opacity-65 transition-opacity hover:opacity-100 focus-visible:opacity-100 -outline-offset-2 outline-current focus-visible:outline-2 focus-visible:outline-solid motion-reduce:transition-none sm:h-9";

const FOCUSABLE =
  'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])';

// The bar is about to hide: focus moves to the first control after it, as the Liquid bar does.
function focusAfter(bar: HTMLElement) {
  for (const element of document.querySelectorAll<HTMLElement>(FOCUSABLE)) {
    const follows = bar.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING;
    if (
      follows &&
      !bar.contains(element) &&
      (element.checkVisibility?.() ?? element.getClientRects().length > 0)
    ) {
      element.focus();
      return;
    }
  }
}

function subscribeReducedMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

interface AnnouncementRotatorProps {
  labels: {
    dismiss: string;
    next: string;
    pause: string;
    play: string;
    previous: string;
    region: string;
  };
  messages: AnnouncementMessage[];
  rotateSeconds: number;
  scheme: string;
}

/** The bar itself: rotating messages between the Liquid bar's edge controls; dismissing hides it until the next page load. */
export function AnnouncementRotator({
  labels,
  messages,
  rotateSeconds,
  scheme,
}: AnnouncementRotatorProps) {
  const barRef = useRef<HTMLElement>(null);
  const [isDismissed, setIsDismissed] = useState(false);
  const [index, setIndex] = useState(0);
  const activeIndex = activeMessageIndex(index, messages.length);
  const [isHeld, setIsHeld] = useState(false);
  const [userPlaying, setUserPlaying] = useState<boolean | null>(null);
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia(REDUCED_MOTION_QUERY).matches,
    () => false,
  );
  const canRotate = messages.length > 1;
  const isPlaying = userPlaying ?? !reducedMotion;
  const step = (offset: number) =>
    setIndex((current) => (current + offset + messages.length) % messages.length);

  useEffect(() => {
    if (isDismissed || !canRotate || !isPlaying || isHeld) return;
    const timer = window.setTimeout(
      () => setIndex((current) => (current + 1) % messages.length),
      rotateSeconds * 1000,
    );
    return () => window.clearTimeout(timer);
    // oxlint-disable-next-line react/exhaustive-effect-dependencies -- index restarts the countdown after a manual step.
  }, [canRotate, index, isDismissed, isHeld, isPlaying, messages.length, rotateSeconds]);

  const slots = announcementControlSlots(messages.length);
  const control = (name: AnnouncementControl): ReactNode => {
    switch (name) {
      case "close":
        return (
          <button
            aria-label={labels.dismiss}
            className={CONTROL}
            key={name}
            onClick={() => {
              if (barRef.current) focusAfter(barRef.current);
              setIsDismissed(true);
            }}
            type="button"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        );
      case "next":
      case "previous":
        return (
          <button
            aria-label={name === "next" ? labels.next : labels.previous}
            // Auto-rotation cycles phones through the messages, so the arrows leave room for the text there.
            className={cn(CONTROL, isPlaying && "max-sm:hidden")}
            key={name}
            onClick={() => step(name === "next" ? 1 : -1)}
            type="button"
          >
            {name === "next" ? (
              <ChevronRight aria-hidden="true" className="size-4 rtl:-scale-x-100" />
            ) : (
              <ChevronLeft aria-hidden="true" className="size-4 rtl:-scale-x-100" />
            )}
          </button>
        );
      case "pause":
        return (
          <button
            aria-label={isPlaying ? labels.pause : labels.play}
            className={CONTROL}
            key={name}
            onClick={() => setUserPlaying(!isPlaying)}
            type="button"
          >
            {isPlaying ? <PauseGlyph className="size-4" /> : <PlayGlyph className="size-4" />}
          </button>
        );
      case "spacer":
        return <span aria-hidden="true" className="w-11 shrink-0" key={name} />;
    }
  };

  return (
    <aside
      aria-label={labels.region}
      // Ring follows the text colour, which contrasts with the bar on every scheme; the header's rule divides the two, as in Liquid.
      className="bg-surface text-foreground [--ring:currentColor]"
      data-scheme={scheme}
      data-slot="announcement-bar"
      hidden={isDismissed}
      ref={barRef}
    >
      <Container className="flex min-h-9 items-center gap-2 text-center text-xs leading-[1.3] tracking-[0.04em] sm:gap-1">
        {slots.start.map(control)}
        <div
          aria-live={isPlaying ? "off" : "polite"}
          className="grid min-w-0 flex-1"
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setIsHeld(false);
          }}
          onFocus={() => setIsHeld(true)}
          onMouseEnter={() => setIsHeld(true)}
          onMouseLeave={() => setIsHeld(false)}
        >
          {messages.map((message, position) => {
            const isActive = position === activeIndex;
            return (
              <p
                aria-hidden={!isActive}
                className="col-start-1 row-start-1 line-clamp-2 self-center text-balance opacity-0 transition-opacity duration-500 data-[active=true]:opacity-100 data-[active=false]:pointer-events-none motion-reduce:transition-none"
                data-active={isActive}
                key={`${position}-${message.text}`}
              >
                {message.href ? (
                  <Link
                    className="underline underline-offset-2 hover:no-underline"
                    href={message.href}
                    tabIndex={isActive ? 0 : -1}
                  >
                    {message.text}
                  </Link>
                ) : (
                  message.text
                )}
              </p>
            );
          })}
        </div>
        {slots.end.map(control)}
      </Container>
    </aside>
  );
}
