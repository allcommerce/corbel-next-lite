"use client";

import { useEffect, useRef } from "react";

interface HeroVideoProps {
  sources: { mimeType: string; url: string }[];
}

/** A carousel video plays only on the active slide; a video outside a carousel (the page hero) always plays. */
export function shouldPlayHeroVideo(
  slide: Pick<HTMLElement, "dataset"> | null,
  reducedMotion: boolean,
): boolean {
  return !reducedMotion && (slide === null || slide.dataset.active !== undefined);
}

/** Plays only while its slide is the active one, so hidden slides never download video. */
// No poster attribute: browsers fetch it eagerly even on hidden slides; the slide renders it with next/image.
export function HeroVideo({ sources }: HeroVideoProps) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const slide = video.closest<HTMLElement>('[aria-roledescription="slide"]');

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      if (shouldPlayHeroVideo(slide, reducedMotion.matches)) {
        video.preload = "auto";
        void video.play().catch(() => {});
      } else {
        video.pause();
      }
    };

    sync();
    const observer = new MutationObserver(sync);
    if (slide) observer.observe(slide, { attributeFilter: ["data-active"] });
    reducedMotion.addEventListener("change", sync);
    return () => {
      observer.disconnect();
      reducedMotion.removeEventListener("change", sync);
    };
  }, []);

  return (
    <video
      ref={ref}
      aria-hidden
      className="absolute inset-0 size-full object-cover"
      loop
      muted
      playsInline
      preload="none"
    >
      {sources.map((source) => (
        <source key={source.url} src={source.url} type={source.mimeType} />
      ))}
    </video>
  );
}
