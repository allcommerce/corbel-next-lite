import type { Image, MediaSource, ProductMedia } from "@/lib/media/types";

/** The lightbox slides for a clicked image: the gallery opened at it, or led by it when the gallery lacks it. */
export function lightboxSlides(
  gallery: Image[],
  clicked: Image,
): { images: Image[]; index: number } {
  const index = gallery.findIndex((image) => image.url === clicked.url);
  return index === -1 ? { images: [clicked, ...gallery], index: 0 } : { images: gallery, index };
}

/** The slide `delta` steps from `index`, wrapping around both ends. */
export function stepSlide(index: number, delta: number, length: number): number {
  return length > 0 ? (((index + delta) % length) + length) % length : 0;
}

/** The images in order, each URL kept once. */
export function uniqueImages(images: Image[]): Image[] {
  const seen = new Set<string>();
  return images.filter((image) => {
    if (seen.has(image.url)) return false;
    seen.add(image.url);
    return true;
  });
}

/**
 * MP4 first, widest first: Shopify lists HLS first, browsers take the first playable <source>, and only Safari
 * reliably plays HLS.
 */
export function playableSources<T extends MediaSource>(sources: T[]): T[] {
  const isMp4 = (source: T) => source.mimeType === "video/mp4";
  return [...sources].sort(
    (a, b) =>
      Number(isMp4(b)) - Number(isMp4(a)) || (isMp4(a) ? (b.width ?? 0) - (a.width ?? 0) : 0),
  );
}

/** What a gallery tracks a media entry by: an image's URL, so a variant's image selects it, else the media id. */
export function mediaKey(media: ProductMedia): string {
  return media.type === "image" ? media.image.url : media.id;
}

/** The picture a thumbnail shows: the image itself, else the media's preview image. */
export function mediaThumbnail(media: ProductMedia): Image | null {
  return media.type === "image" ? media.image : media.previewImage;
}

/** Liquid's product-gallery-thumbnails labels, by media type and 1-based position. */
export function mediaThumbnailLabel(media: ProductMedia, number: number): string {
  if (media.type === "video" || media.type === "external_video") return `Play video ${number}`;
  if (media.type === "model") return `View 3D model ${number}`;
  return `View image ${number}`;
}

// The player parameters Shopify's media_tag puts on an external video embed.
const EMBED_PARAMS: Record<Extract<ProductMedia, { type: "external_video" }>["host"], string> = {
  VIMEO: "byline=0&controls=1&playsinline=1&title=0",
  YOUTUBE: "controls=1&enablejsapi=1&modestbranding=1&playsinline=1&rel=0",
};

/** The embed URL with the player parameters of Shopify's media_tag; YouTube's `enablejsapi` lets the gallery pause it. */
export function externalVideoSrc(media: Extract<ProductMedia, { type: "external_video" }>): string {
  const url = new URL(media.embedUrl);
  for (const [key, value] of new URLSearchParams(EMBED_PARAMS[media.host])) {
    if (!url.searchParams.has(key)) url.searchParams.set(key, value);
  }
  return url.toString();
}

/** The glTF binary a 3D model loads in <model-viewer>, or null when Shopify lists none. */
export function modelSource(media: Extract<ProductMedia, { type: "model" }>): string | null {
  return media.sources.find((source) => source.mimeType === "model/gltf-binary")?.url ?? null;
}

/** product-model.js: the +/- buttons dolly 1.25x per press, between 0.3x and 5x the model's own framing distance. */
export const MODEL_ZOOM = { max: 5, min: 0.3, step: 1.25 } as const;

/** The camera distance after one zoom press (`direction` 1 in, -1 out) from `goal`, kept within the model's limits. */
export function modelZoomGoal(base: number, goal: number, direction: 1 | -1): number {
  return clampModelZoom(base, direction > 0 ? goal / MODEL_ZOOM.step : goal * MODEL_ZOOM.step);
}

/** A camera distance held between 0.3x and 5x the model's framing distance. */
export function clampModelZoom(base: number, distance: number): number {
  return Math.min(base * MODEL_ZOOM.max, Math.max(base * MODEL_ZOOM.min, distance));
}
