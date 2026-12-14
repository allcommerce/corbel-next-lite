"use client";

import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { ChevronLeftIcon, ChevronRightIcon, XIcon } from "lucide-react";
import Image from "next/image";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

import { lightboxSlides, stepSlide, uniqueImages } from "@/lib/media";
import type { Image as ImageType } from "@/lib/media/types";

interface LightboxContextValue {
  open: (image: ImageType) => void;
  register: (image: ImageType) => void;
}

const LightboxContext = createContext<LightboxContextValue | null>(null);

const TRIGGER_ATTRIBUTE = "data-lightbox-image";

// Horizontal travel, in px, that turns a touch into a swipe rather than a tap.
const SWIPE_DISTANCE = 50;

const CONTROL_CLASS =
  "pointer-events-auto absolute z-10 flex size-11 cursor-pointer items-center justify-center rounded-full bg-black/50 text-white transition-opacity hover:opacity-80 focus-visible:outline-white";

interface LightboxProps {
  children: ReactNode;
  /** The gallery to page through; without it, every zoomable image on the page, in page order. */
  images?: ImageType[];
  label: string;
}

export function Lightbox({ children, images, label }: LightboxProps) {
  const [slides, setSlides] = useState<{ images: ImageType[]; index: number } | null>(null);
  const touchStartX = useRef<number | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  // Entries outlive their triggers: only triggers still on the page are looked up, and two may share a URL.
  const registry = useRef(new Map<string, ImageType>());
  const register = useCallback((image: ImageType) => {
    registry.current.set(image.url, image);
  }, []);
  const pageImages = () =>
    uniqueImages(
      [...(rootRef.current?.querySelectorAll<HTMLElement>(`[${TRIGGER_ATTRIBUTE}]`) ?? [])].flatMap(
        (trigger) => {
          const image = registry.current.get(trigger.getAttribute(TRIGGER_ATTRIBUTE) ?? "");
          return image ? [image] : [];
        },
      ),
    );
  const contextValue: LightboxContextValue = {
    open: (image) => setSlides(lightboxSlides(images ?? pageImages(), image)),
    register,
  };
  const close = () => setSlides(null);
  const step = (delta: number) =>
    setSlides(
      (current) =>
        current && { ...current, index: stepSlide(current.index, delta, current.images.length) },
    );
  const activeImage = slides?.images[slides.index];
  const count = slides?.images.length ?? 0;
  const position = (slides?.index ?? 0) + 1;

  return (
    <LightboxContext.Provider value={contextValue}>
      <div className="contents" ref={rootRef}>
        {children}
      </div>

      <DialogPrimitive.Root open={slides !== null} onOpenChange={(open) => !open && close()}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Backdrop className="fixed inset-0 z-60 bg-black/30 backdrop-blur-sm data-open:animate-in data-closed:animate-out data-closed:fade-out-0 data-open:fade-in-0" />
          <DialogPrimitive.Popup
            className="fixed inset-0 z-60 flex items-center justify-center p-10 outline-none data-open:animate-in data-closed:animate-out data-closed:fade-out-0 data-open:fade-in-0"
            aria-describedby={undefined}
            onClick={(e) => {
              if (e.target === e.currentTarget) close();
            }}
            onKeyDown={(e) => {
              if (count < 2) return;
              if (e.key === "ArrowLeft") step(-1);
              else if (e.key === "ArrowRight") step(1);
            }}
            onTouchEnd={(e) => {
              const startX = touchStartX.current;
              touchStartX.current = null;
              const endX = e.changedTouches[0]?.clientX;
              if (count < 2 || startX === null || endX === undefined) return;
              const distance = endX - startX;
              if (Math.abs(distance) >= SWIPE_DISTANCE) step(distance < 0 ? 1 : -1);
            }}
            // A cancelled gesture (system swipe, incoming call) must not count as a swipe on the next touchend.
            onTouchCancel={() => {
              touchStartX.current = null;
            }}
            onTouchStart={(e) => {
              touchStartX.current = e.touches.length === 1 ? (e.touches[0]?.clientX ?? null) : null;
            }}
          >
            <DialogPrimitive.Title className="sr-only">{`${label} enlarged`}</DialogPrimitive.Title>

            <DialogPrimitive.Close className={`${CONTROL_CLASS} end-4 top-4`}>
              <XIcon className="size-5" />
              <span className="sr-only">Close</span>
            </DialogPrimitive.Close>

            {count > 1 ? (
              <>
                <button
                  className={`${CONTROL_CLASS} start-4 top-1/2 -translate-y-1/2`}
                  onClick={() => step(-1)}
                  type="button"
                >
                  <ChevronLeftIcon aria-hidden="true" className="size-5 rtl:rotate-180" />
                  <span className="sr-only">Previous image</span>
                </button>
                <button
                  className={`${CONTROL_CLASS} end-4 top-1/2 -translate-y-1/2`}
                  onClick={() => step(1)}
                  type="button"
                >
                  <ChevronRightIcon aria-hidden="true" className="size-5 rtl:rotate-180" />
                  <span className="sr-only">Next image</span>
                </button>
                <p
                  aria-live="polite"
                  className="pointer-events-none absolute bottom-4 left-1/2 z-10 -translate-x-1/2 rounded-full bg-black/50 px-3 py-1 text-sm text-white tabular-nums"
                >
                  <span aria-hidden="true">{`${position} / ${count}`}</span>
                  <span className="sr-only">{`Image ${position} of ${count}`}</span>
                </p>
              </>
            ) : null}

            {activeImage && (
              <div
                className="pointer-events-none relative h-full max-w-full bg-background"
                key={activeImage.url}
                style={{ aspectRatio: `${activeImage.width} / ${activeImage.height}` }}
              >
                <Image
                  src={activeImage.url}
                  alt={activeImage.altText || `${label} image ${position}`}
                  fill
                  className="object-contain"
                  sizes="100vw"
                  fetchPriority="high"
                  loading="eager"
                />
              </div>
            )}
          </DialogPrimitive.Popup>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </LightboxContext.Provider>
  );
}

export function LightboxTrigger({ image, children }: { image: ImageType; children: ReactNode }) {
  const lightbox = useContext(LightboxContext);
  const register = lightbox?.register;
  useEffect(() => {
    register?.(image);
  }, [image, register]);
  return (
    <button
      {...{ [TRIGGER_ATTRIBUTE]: image.url }}
      type="button"
      onClick={() => lightbox?.open(image)}
      className="relative h-full w-full cursor-zoom-in"
    >
      {children}
    </button>
  );
}
