export interface Image {
  altText: string;
  height: number;
  url: string;
  width: number;
}

export interface Video {
  height: number;
  previewImage: Image | null;
  url: string;
  width: number;
}

export interface MediaSource {
  /** Pixels; Shopify sizes a video's renditions, not a model's files. */
  height?: number;
  mimeType: string;
  url: string;
  width?: number;
}

/** One entry of a product's media, in the merchant's order; `aspectRatio` is width over height. */
export type ProductMedia =
  | { alt: string; id: string; image: Image; type: "image" }
  | {
      alt: string;
      aspectRatio: number;
      embedUrl: string;
      host: "VIMEO" | "YOUTUBE";
      id: string;
      previewImage: Image | null;
      type: "external_video";
    }
  | {
      alt: string;
      aspectRatio: number;
      id: string;
      previewImage: Image | null;
      sources: MediaSource[];
      type: "model";
    }
  | {
      alt: string;
      aspectRatio: number;
      id: string;
      previewImage: Image | null;
      sources: MediaSource[];
      type: "video";
    };
