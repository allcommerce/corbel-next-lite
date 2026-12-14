"use client";

import { cn } from "cn";
import { X } from "lucide-react";
import { type CSSProperties, type ReactNode, useEffect, useId, useRef, useState } from "react";

import { hotspotCardOpensStart } from "@/lib/sections";

export interface HotspotMarker {
  card: ReactNode;
  id: string;
  label: string;
  x: number;
  /** Horizontal position inside the phone crop (below 750px), when the image is cropped there. */
  xCrop?: number;
  y: number;
}

interface HotspotImageProps {
  closeLabel: string;
  image: ReactNode;
  markers: HotspotMarker[];
}

/** Markers over an image; one product card is open at a time, Escape or an outside click closes it. */
export function HotspotImage({ closeLabel, image, markers }: HotspotImageProps) {
  const [openId, setOpenId] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const cardId = useId();
  const open = markers.find((marker) => marker.id === openId);

  useEffect(() => {
    if (!openId) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      rootRef.current?.querySelector<HTMLButtonElement>(`[data-marker="${openId}"]`)?.focus();
      setOpenId(null);
    };
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpenId(null);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [openId]);

  return (
    <div ref={rootRef} className="relative">
      {image}
      {markers.map((marker, index) => {
        const isOpen = marker.id === openId;
        return (
          <button
            key={marker.id}
            aria-controls={isOpen ? cardId : undefined}
            aria-expanded={isOpen}
            aria-label={`${index + 1}. ${marker.label}`}
            className={cn(
              // Liquid's marker: a 44px target around a white 32px bubble (28px to 1024px) with a dark centre dot and a soft pulse.
              "absolute left-(--x) z-10 grid size-11 max-[750px]:left-[clamp(1.375rem,var(--x-crop,var(--x)),100%-1.375rem)] -translate-1/2 cursor-pointer place-items-center rounded-full before:absolute before:size-7 before:rounded-full before:border-2 before:border-black/60 before:bg-white/90 before:transition-transform after:pointer-events-none after:absolute after:size-7 after:rounded-full after:bg-white/40 hover:before:scale-110 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-white min-[1025px]:before:size-8 min-[1025px]:after:size-8 motion-safe:after:animate-ping motion-reduce:before:transition-none",
              isOpen && "before:scale-110",
            )}
            data-marker={marker.id}
            onClick={() => setOpenId(isOpen ? null : marker.id)}
            style={
              {
                "--x": `${marker.x}%`,
                "--x-crop": marker.xCrop === undefined ? undefined : `${marker.xCrop}%`,
                top: `${marker.y}%`,
              } as CSSProperties
            }
            type="button"
          >
            <span
              aria-hidden
              className="relative z-10 size-1.5 rounded-full bg-black/90 min-[1025px]:size-2"
            />
          </button>
        );
      })}
      {open && (
        <div
          className={cn(
            // Phones dock the card along the bottom; from sm it follows the marker through custom properties.
            "absolute inset-x-3 bottom-3 z-20 sm:inset-x-auto sm:bottom-auto sm:top-(--hotspot-y) sm:left-(--hotspot-x) sm:w-72 sm:max-[750px]:left-(--hotspot-x-crop,var(--hotspot-x))",
            open.y > 50 ? "sm:-translate-y-[calc(100%+1.5rem)]" : "sm:translate-y-6",
            hotspotCardOpensStart(open.xCrop ?? open.x)
              ? "sm:-translate-x-[calc(100%-1.125rem)]"
              : "sm:-translate-x-[1.125rem]",
            hotspotCardOpensStart(open.x)
              ? "min-[750px]:-translate-x-[calc(100%-1.125rem)]"
              : "min-[750px]:-translate-x-[1.125rem]",
          )}
          id={cardId}
          role="dialog"
          aria-label={open.label}
          style={
            {
              "--hotspot-x": `${open.x}%`,
              "--hotspot-x-crop": open.xCrop === undefined ? undefined : `${open.xCrop}%`,
              "--hotspot-y": `${open.y}%`,
            } as CSSProperties
          }
        >
          <div className="relative bg-surface p-3 text-foreground shadow-xl">
            <button
              aria-label={closeLabel}
              className="absolute top-2 right-2 z-10 flex size-7 cursor-pointer items-center justify-center rounded-full bg-surface/90 hover:bg-muted"
              onClick={() => setOpenId(null)}
              type="button"
            >
              <X aria-hidden className="size-4" />
            </button>
            {open.card}
          </div>
        </div>
      )}
    </div>
  );
}
