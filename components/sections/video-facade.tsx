"use client";

import { Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";

/** YouTube / Vimeo embed URL for a watch URL, or null when the host is not supported. */
export function toEmbedUrl(url: string): string | null {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  const host = parsed.hostname.replace(/^www\./, "");

  if (host === "youtube.com" || host === "m.youtube.com") {
    const id = parsed.searchParams.get("v");
    return id
      ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1`
      : null;
  }
  if (host === "youtu.be") {
    const id = parsed.pathname.slice(1);
    return id
      ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1`
      : null;
  }
  if (host === "vimeo.com") {
    const id = parsed.pathname.split("/").find((part) => /^\d+$/.test(part));
    return id ? `https://player.vimeo.com/video/${id}?autoplay=1` : null;
  }
  return null;
}

/** Loads the third-party player only after the shopper asks for it. */
export function VideoFacade({
  playLabel,
  title,
  url,
}: {
  playLabel: string;
  title: string;
  url: string;
}) {
  const [isPlaying, setIsPlaying] = useState(false);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const embedUrl = toEmbedUrl(url);

  // Inside a hero carousel, leaving the slide unmounts the player: a hidden iframe would keep playing audio.
  useEffect(() => {
    const slide = frameRef.current?.closest<HTMLElement>('[aria-roledescription="slide"]');
    if (!isPlaying || !slide) return;
    const observer = new MutationObserver(() => {
      if (slide.dataset.active === undefined) setIsPlaying(false);
    });
    observer.observe(slide, { attributeFilter: ["data-active"] });
    return () => observer.disconnect();
  }, [isPlaying]);

  if (isPlaying && embedUrl) {
    return (
      <iframe
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        className="absolute inset-0 z-30 size-full"
        ref={frameRef}
        // oxlint-disable-next-line react/iframe-missing-sandbox -- cross-origin players need scripts and their own origin; the escape risk applies only to same-origin documents.
        sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"
        src={embedUrl}
        title={title}
      />
    );
  }

  const button = (
    <span className="flex size-16 items-center justify-center rounded-full bg-white/90 text-black shadow-lg transition-transform group-hover:scale-105">
      <Play aria-hidden className="size-6 translate-x-0.5" />
    </span>
  );

  return embedUrl ? (
    <button
      aria-label={playLabel}
      className="group absolute inset-0 z-10 flex items-center justify-center"
      onClick={() => setIsPlaying(true)}
      type="button"
    >
      {button}
    </button>
  ) : (
    <a
      aria-label={playLabel}
      className="group absolute inset-0 z-10 flex items-center justify-center"
      href={url}
      rel="noopener noreferrer"
      target="_blank"
    >
      {button}
    </a>
  );
}
