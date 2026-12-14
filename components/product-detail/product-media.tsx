"use client";

import { cn } from "cn";
import Image from "next/image";
import { type ReactNode, useEffect, useRef, useState } from "react";

import { EmbedPlayer, VideoPlayer } from "@/components/media/media-players";
import { ModelSlide } from "@/components/media/model-slide";
import { useDisplayed } from "@/components/media/use-displayed";
import { useSeen } from "@/components/media/use-seen";
import { ImagePlaceholder } from "@/components/ui/image-placeholder";
import { mediaKey as productMediaKey } from "@/lib/media";
import type { Image as ImageType, ProductMedia as ProductMediaType } from "@/lib/media/types";

import { Lightbox, LightboxTrigger } from "./lightbox";
import {
  CAROUSEL_SLIDE_CLASS,
  CAROUSEL_TRACK_CLASS,
  STACKED_GALLERY_CLASS,
} from "./product-media-classes";

type MediaItem = ProductMediaType | { type: "placeholder" };

function mediaKey(item: MediaItem) {
  return item.type === "placeholder" ? "placeholder" : productMediaKey(item);
}

// Shopify's embed draws its own black frame around the clip, so the preview before it sits on the same black.
const EMBED_TILE_CLASS = "relative size-full bg-black";
const EMBED_PLAYER_CLASS = "block size-full border-0";
// Liquid's product-gallery__media--video: the whole picture on the tile, never cropped.
const VIDEO_TILE_CLASS = "relative size-full bg-foreground/6";
const VIDEO_PLAYER_CLASS = "block size-full object-contain";

// `preload` alone does not set high fetch priority; other images stay lazy so the hidden carousel or grid never downloads.
const LCP_IMAGE_PROPS = { fetchPriority: "high", loading: "eager", preload: true } as const;

const LAZY_IMAGE_PROPS = { loading: "lazy" } as const;

function MediaImage({
  item,
  title,
  idx,
  priority,
  className,
}: {
  item: Extract<MediaItem, { type: "image" }>;
  title: string;
  idx: number;
  priority: boolean;
  className?: string;
}) {
  return (
    <Image
      src={item.image.url}
      alt={item.image.altText || `${title} image ${idx + 1}`}
      height={item.image.height}
      width={item.image.width}
      className={cn("absolute inset-0 size-full object-cover", className)}
      sizes="100vw"
      {...(priority ? LCP_IMAGE_PROPS : LAZY_IMAGE_PROPS)}
      draggable={false}
    />
  );
}

/** Liquid's video tile: a controls player with its poster; it loads once the tile is first in view. */
function MediaVideo({
  active,
  item,
  priority,
  ready,
  title,
}: {
  active: boolean;
  item: Extract<MediaItem, { type: "video" }>;
  priority: boolean;
  ready: boolean;
  title: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  // useSeen counts a visibility: hidden slide as in view, so the stage also waits for its first visit.
  const seen = useSeen(ref) && ready;
  const displayed = useDisplayed(ref);
  const alt = item.alt || title;
  return (
    <div className={VIDEO_TILE_CLASS} ref={ref}>
      {seen ? (
        <VideoPlayer
          active={active && displayed}
          alt={alt}
          className={VIDEO_PLAYER_CLASS}
          item={item}
        />
      ) : item.previewImage ? (
        <Image
          alt={alt}
          className="object-contain"
          fill
          sizes="100vw"
          src={item.previewImage.url}
          {...(priority ? LCP_IMAGE_PROPS : LAZY_IMAGE_PROPS)}
        />
      ) : null}
    </div>
  );
}

/** Liquid's external_video tile: the player loads once the tile is first in view, the copy hidden at this width never. */
function MediaEmbed({
  active,
  item,
  ready,
  title,
}: {
  active: boolean;
  item: Extract<MediaItem, { type: "external_video" }>;
  ready: boolean;
  title: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useSeen(ref) && ready;
  const displayed = useDisplayed(ref);
  const alt = item.alt || title;
  return (
    <div className={EMBED_TILE_CLASS} ref={ref}>
      {seen ? (
        <EmbedPlayer
          active={active && displayed}
          alt={alt}
          className={EMBED_PLAYER_CLASS}
          item={item}
        />
      ) : item.previewImage ? (
        <Image
          alt={alt}
          className="object-contain"
          fill
          loading="lazy"
          sizes="100vw"
          src={item.previewImage.url}
        />
      ) : null}
    </div>
  );
}

/** Liquid's model tile; a carousel's off-screen model hides its controls, as Liquid's inert slides do. */
function MediaModel({
  active,
  item,
  ready,
  title,
}: {
  active: boolean;
  item: Extract<MediaItem, { type: "model" }>;
  ready: boolean;
  title: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useSeen(ref) && ready;
  const displayed = useDisplayed(ref);
  return (
    <div
      className="size-full bg-foreground/6 data-[active=false]:[&_[role=group]]:invisible"
      data-active={active}
      ref={ref}
    >
      <ModelSlide
        active={active && displayed}
        alt={item.alt || title}
        item={item}
        mounted={seen}
        page
        slot="media-model"
      />
    </div>
  );
}

function TileMedia({
  active,
  idx,
  item,
  priority,
  ready = true,
  title,
}: {
  active: boolean;
  idx: number;
  item: MediaItem;
  priority: boolean;
  ready?: boolean;
  title: string;
}) {
  if (item.type === "video")
    return (
      <MediaVideo active={active} item={item} priority={priority} ready={ready} title={title} />
    );
  if (item.type === "external_video")
    return <MediaEmbed active={active} item={item} ready={ready} title={title} />;
  if (item.type === "model")
    return <MediaModel active={active} item={item} ready={ready} title={title} />;
  if (item.type === "placeholder") return <ImagePlaceholder className="size-full" />;
  return <MediaImage item={item} title={title} idx={idx} priority={priority} />;
}

function tileType(item: MediaItem) {
  return item.type === "placeholder" ? undefined : item.type;
}

// Slides are narrower than the strip, so one step is a slide plus the gap; React's streaming <template> can come first.
function slideStride(container: HTMLElement): number {
  const first = container.querySelector("[data-slot=media-tile]");
  if (!(first instanceof HTMLElement)) return 0;
  return first.offsetWidth + (Number.parseFloat(getComputedStyle(container).columnGap) || 0);
}

// Slides snap to the centre; the browser clamps the first and last offsets to the scroll range.
function slideOffset(container: HTMLElement, index: number): number {
  const first = container.querySelector("[data-slot=media-tile]");
  const width = first instanceof HTMLElement ? first.offsetWidth : 0;
  return index * slideStride(container) - (container.clientWidth - width) / 2;
}

function Carousel({
  mediaItems,
  title,
  hasColorSlot,
  children,
}: {
  mediaItems: MediaItem[];
  title: string;
  hasColorSlot: boolean;
  children?: ReactNode;
}) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  // The colour slot streams in as one tile (its fallback or its image); counting it up front keeps the centred dots still.
  const [itemCount, setItemCount] = useState(mediaItems.length + (hasColorSlot ? 1 : 0));
  const [container, setContainer] = useState<HTMLDivElement | null>(null);
  const scrollToImage = (index: number) => {
    if (!container) return;
    container.scrollTo({ left: slideOffset(container, index), behavior: "smooth" });
    setSelectedIndex(index);
  };
  useEffect(() => {
    if (!container) return;

    // Variant/video items arrive via slot children, so count the rendered DOM, not just mediaItems.
    const sync = () => {
      const stride = slideStride(container);
      if (stride === 0) return;
      const total = Math.max(1, container.children.length);
      setItemCount(total);
      setSelectedIndex(Math.min(Math.max(0, Math.round(container.scrollLeft / stride)), total - 1));
    };

    // New media set: snap back to the first slide before observers take over.
    container.scrollTo({ left: 0 });
    sync();

    container.addEventListener("scroll", sync, { passive: true });
    const resizeObserver = new ResizeObserver(sync);
    resizeObserver.observe(container);
    const mutationObserver = new MutationObserver(sync);
    mutationObserver.observe(container, { childList: true });

    return () => {
      container.removeEventListener("scroll", sync);
      resizeObserver.disconnect();
      mutationObserver.disconnect();
    };
  }, [container]);
  return (
    <div className="grid gap-3">
      <div
        aria-label={`${title} images`}
        ref={setContainer}
        role="region"
        tabIndex={0}
        className={cn(
          "relative snap-x snap-mandatory overflow-x-auto overscroll-x-contain scrollbar-hide",
          CAROUSEL_TRACK_CLASS,
        )}
        style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
      >
        {children}
        {mediaItems.map((item, idx) => {
          const priority = !hasColorSlot && idx === 0;
          return (
            <div
              key={mediaKey(item)}
              className={CAROUSEL_SLIDE_CLASS}
              data-media-type={tileType(item)}
              data-slot="media-tile"
            >
              <TileMedia
                active={idx + (hasColorSlot ? 1 : 0) === selectedIndex}
                idx={idx}
                item={item}
                priority={priority}
                title={title}
              />
            </div>
          );
        })}
      </div>

      {/* Dot indicators – reserve space but hide when there's only one image */}
      <div
        aria-label="Product media thumbnails"
        className={cn("flex justify-center", itemCount <= 1 && "invisible")}
        role="group"
      >
        {Array.from({ length: itemCount }, (_, idx) => (
          // The button is a 24px target; the visible dot is drawn inside it.
          <button
            type="button"
            key={idx}
            onClick={() => scrollToImage(idx)}
            aria-current={idx === selectedIndex ? "true" : undefined}
            className="group/dot flex size-6 cursor-pointer items-center justify-center"
            aria-label={`Go to slide ${idx + 1}`}
          >
            <span className="h-2 w-2 rounded-full border border-input transition-[width,background-color,border-color] duration-300 group-aria-current/dot:w-3 group-aria-current/dot:border-transparent group-aria-current/dot:bg-foreground motion-reduce:transition-none" />
          </button>
        ))}
      </div>
    </div>
  );
}

function GridItem({
  item,
  title,
  idx,
  priority,
}: {
  item: MediaItem;
  title: string;
  idx: number;
  priority: boolean;
}) {
  return (
    <div
      className="relative aspect-4/5 w-full overflow-hidden rounded-media"
      data-media-type={tileType(item)}
      data-slot="media-tile"
    >
      {item.type === "image" ? (
        <LightboxTrigger image={item.image}>
          <MediaImage item={item} title={title} idx={idx} priority={priority} />
        </LightboxTrigger>
      ) : (
        <TileMedia active idx={idx} item={item} priority={priority} title={title} />
      )}
    </div>
  );
}

function Grid({
  mediaItems,
  title,
  hasColorSlot,
  interactive = true,
  children,
}: {
  mediaItems: MediaItem[];
  title: string;
  hasColorSlot: boolean;
  interactive?: boolean;
  children?: ReactNode;
}) {
  const grid = (
    <div className={cn("grid grid-cols-2 gap-2", STACKED_GALLERY_CLASS)}>
      {children}
      {mediaItems.map((item, idx) => (
        <GridItem
          key={mediaKey(item)}
          item={item}
          title={title}
          idx={idx}
          priority={!hasColorSlot && idx === 0}
        />
      ))}
    </div>
  );

  return interactive ? <Lightbox label={title}>{grid}</Lightbox> : grid;
}

export function ColorImageGrid({ images, title }: { images: ImageType[]; title: string }) {
  return images.map((image, idx) => (
    <GridItem
      key={image.url}
      item={{ alt: image.altText, id: image.url, image, type: "image" }}
      title={title}
      idx={idx}
      priority={idx === 0}
    />
  ));
}

export function ColorImageCarouselItems({ images, title }: { images: ImageType[]; title: string }) {
  return images.map((image, idx) => (
    <div key={image.url} className={CAROUSEL_SLIDE_CLASS} data-slot="media-tile">
      <Image
        src={image.url}
        alt={image.altText || `${title} image ${idx + 1}`}
        height={image.height}
        width={image.width}
        className="absolute inset-0 size-full object-cover"
        sizes="100vw"
        {...(idx === 0 ? LCP_IMAGE_PROPS : LAZY_IMAGE_PROPS)}
        draggable={false}
      />
    </div>
  ));
}

export function ProductMedia({
  className,
  desktopSlot,
  media,
  mobileSlot,
  title,
}: {
  className?: string;
  desktopSlot?: ReactNode;
  /** Every entry in the merchant's order, as Liquid's gallery loops product.media. */
  media: ProductMediaType[];
  mobileSlot?: ReactNode;
  title: string;
}) {
  const hasColorSlot = !!mobileSlot || !!desktopSlot;
  const isEmpty = media.length === 0 && !hasColorSlot;
  const mediaItems: MediaItem[] = isEmpty ? [{ type: "placeholder" }] : media;

  return (
    <div className={className}>
      <div className="min-[750px]:hidden">
        <Carousel
          key={mediaItems.map(mediaKey).join(",")}
          mediaItems={mediaItems}
          title={title}
          hasColorSlot={hasColorSlot}
        >
          {mobileSlot}
        </Carousel>
      </div>
      <div className="hidden min-[750px]:block">
        <Grid
          mediaItems={mediaItems}
          title={title}
          hasColorSlot={hasColorSlot}
          interactive={!isEmpty}
        >
          {desktopSlot}
        </Grid>
      </div>
    </div>
  );
}
