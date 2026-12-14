"use client";

import { getImageProps } from "next/image";
import { useEffect, useRef } from "react";

import { externalVideoSrc } from "@/lib/media";
import type { Image as ImageType, ProductMedia } from "@/lib/media/types";

// Liquid's media_tag poster is the preview at 1100px; next/image serves the storefront's one shared width.
export function posterSrc(image: ImageType | null): string | undefined {
  if (!image) return undefined;
  return getImageProps({ alt: "", fill: true, sizes: "100vw", src: image.url }).props.src;
}

interface PlayerProps<T extends ProductMedia["type"]> {
  active: boolean;
  alt: string;
  className: string;
  item: Extract<ProductMedia, { type: T }>;
}

// Each element is keyed by its media: a <video> ignores new <source> children, and a new iframe src adds history.
export function VideoPlayer({ active, alt, className, item }: PlayerProps<"video">) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (!active) ref.current?.pause();
  }, [active]);
  return (
    <video
      aria-label={alt}
      className={className}
      controls
      key={item.id}
      playsInline
      poster={posterSrc(item.previewImage)}
      preload="metadata"
      ref={ref}
      style={{ aspectRatio: item.aspectRatio }}
    >
      {item.sources.map((source) => (
        <source key={source.url} src={source.url} type={source.mimeType} />
      ))}
    </video>
  );
}

// The players' own postMessage commands; YouTube answers only with enablejsapi=1 in the embed URL.
const PAUSE_MESSAGE = {
  VIMEO: '{"method":"pause"}',
  YOUTUBE: '{"event":"command","func":"pauseVideo","args":""}',
} as const;

export function EmbedPlayer({ active, alt, className, item }: PlayerProps<"external_video">) {
  const ref = useRef<HTMLIFrameElement>(null);
  const src = externalVideoSrc(item);
  useEffect(() => {
    if (!active)
      ref.current?.contentWindow?.postMessage(PAUSE_MESSAGE[item.host], new URL(src).origin);
  }, [active, item.host, src]);
  return (
    <iframe
      allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
      allowFullScreen
      className={className}
      key={item.id}
      loading="lazy"
      ref={ref}
      // oxlint-disable-next-line react/iframe-missing-sandbox -- cross-origin players need scripts and their own origin; the escape risk applies only to same-origin documents.
      sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"
      src={src}
      style={{ aspectRatio: item.aspectRatio }}
      title={alt}
    />
  );
}
