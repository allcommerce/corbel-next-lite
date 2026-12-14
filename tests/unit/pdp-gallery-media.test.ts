import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { VideoPlayer } from "@/components/media/media-players";
import { ProductMedia } from "@/components/product-detail/product-media";
import type { ProductMedia as ProductMediaType } from "@/lib/media/types";
import { getSharedMedia } from "@/lib/product";
import type { ProductOption } from "@/lib/product/types";
import { transformProductMedia } from "@/lib/shopify/transforms/product";
import type { ShopifyMediaNode } from "@/lib/shopify/transforms/product/types";

const read = (file: string) => readFileSync(join(process.cwd(), file), "utf8");
const preview = {
  altText: "",
  height: 900,
  url: "https://cdn.shopify.com/preview.jpg",
  width: 1600,
};

const IMAGE: ProductMediaType = {
  alt: "Sofa front",
  id: "gid://shopify/MediaImage/1",
  image: {
    altText: "Sofa front",
    height: 1000,
    url: "https://cdn.shopify.com/sofa.jpg",
    width: 800,
  },
  type: "image",
};
const VIDEO: ProductMediaType = {
  alt: "Sofa video",
  aspectRatio: 16 / 9,
  id: "gid://shopify/Video/2",
  previewImage: preview,
  sources: [
    { mimeType: "video/mp4", url: "https://cdn.shopify.com/sofa.mp4" },
    { mimeType: "application/x-mpegURL", url: "https://cdn.shopify.com/sofa.m3u8" },
  ],
  type: "video",
};
const YOUTUBE: ProductMediaType = {
  alt: "Sofa on YouTube",
  aspectRatio: 16 / 9,
  embedUrl: "https://www.youtube.com/embed/abc123",
  host: "YOUTUBE",
  id: "gid://shopify/ExternalVideo/3",
  previewImage: preview,
  type: "external_video",
};
const MODEL: ProductMediaType = {
  alt: "Sofa in 3D",
  aspectRatio: 1,
  id: "gid://shopify/Model3d/4",
  previewImage: preview,
  sources: [{ mimeType: "model/gltf-binary", url: "https://cdn.shopify.com/sofa.glb" }],
  type: "model",
};
const MEDIA = [IMAGE, VIDEO, YOUTUBE, MODEL];

function render() {
  return renderToStaticMarkup(createElement(ProductMedia, { media: MEDIA, title: "Velvet sofa" }));
}

// The phone carousel is the first block of the markup, the desktop gallery the second.
function halves(html: string) {
  const split = html.indexOf('class="hidden min-[750px]:block"');
  return { desktop: html.slice(split), mobile: html.slice(0, split) };
}

const tileTypes = (html: string) =>
  [...html.matchAll(/<div[^>]*data-slot="media-tile"[^>]*>/g)].map(
    (m) => /data-media-type="([a-z_]+)"/.exec(m[0])?.[1],
  );

describe("PDP gallery media order", () => {
  it("keeps the merchant's order in the desktop gallery and the phone carousel", () => {
    const { desktop, mobile } = halves(render());
    expect(tileTypes(mobile)).toEqual(["image", "video", "external_video", "model"]);
    expect(tileTypes(desktop)).toEqual(["image", "video", "external_video", "model"]);
  });

  it("keeps a colour-partitioned product's video, embed and model where the merchant put them", () => {
    const red = {
      ...IMAGE,
      id: "r",
      image: { ...IMAGE.image, url: "https://cdn.shopify.com/red.jpg" },
    };
    const blue = {
      ...IMAGE,
      id: "b",
      image: { ...IMAGE.image, url: "https://cdn.shopify.com/blue.jpg" },
    };
    const options = [
      {
        id: "o",
        name: "Color",
        values: [
          { id: "1", image: red.image.url, name: "Red" },
          { id: "2", image: blue.image.url, name: "Blue" },
        ],
      },
    ] as unknown as ProductOption[];
    expect(getSharedMedia([red, YOUTUBE, IMAGE, blue, MODEL], options)).toEqual([
      YOUTUBE,
      IMAGE,
      MODEL,
    ]);
  });
});

describe("PDP gallery carousel dots", () => {
  it("dots say Liquid's go_to_slide", () => {
    const { mobile } = halves(render());
    expect(mobile.match(/aria-label="Go to slide \d"/g)).toHaveLength(4);
  });
});

describe("PDP gallery embeds and models load only once seen", () => {
  it("server-renders an external video as its poster, with no iframe yet", () => {
    const html = render();
    expect(html).not.toContain("<iframe");
    expect(html).not.toContain("youtube.com/embed");
    const { desktop } = halves(render());
    const tile = desktop.slice(desktop.indexOf('data-media-type="external_video"'));
    expect(tile.slice(0, tile.indexOf('data-media-type="model"'))).toContain("preview.jpg");
  });

  it("server-renders a model's poster and controls, zoom disabled until it loads, and no <model-viewer>", () => {
    const { desktop, mobile } = halves(render());
    for (const html of [desktop, mobile]) {
      expect(html).not.toContain("<model-viewer");
      expect(html).toContain('aria-label="View fullscreen"');
      expect(html.match(/aria-label="Zoom (in|out)"[^>]*disabled/g)).toHaveLength(2);
    }
  });

  it("mounts an embed or model the first time its tile intersects the viewport", () => {
    const source = read("components/media/use-seen.ts");
    expect(source).toContain("new IntersectionObserver");
    expect(source).toContain("observer.disconnect()");
  });
});

// Every module the PDP can reach statically: only a dynamic import() may name model-viewer or three.
describe("PDP initial module graph", () => {
  function files(dir: string): string[] {
    return readdirSync(dir).flatMap((name) => {
      const path = join(dir, name);
      return statSync(path).isDirectory() ? files(path) : /\.tsx?$/.test(name) ? [path] : [];
    });
  }

  it("never imports @google/model-viewer or three statically", () => {
    for (const file of [...files("components"), ...files("lib"), ...files("app")]) {
      const source = readFileSync(file, "utf8");
      expect(source, file).not.toMatch(/(from|import)\s+["'](@google\/model-viewer|three)["']/);
    }
  });

  it("on the page, the fullscreen model sits above the header and bottom bars, locks the page and traps focus", () => {
    const source = read("components/media/model-slide.tsx");
    expect(source).toContain("data-[fullscreen=true]:z-50");
    expect(source).toMatch(/event\.key !== "Tab"/);
  });
});

// extractMediaFromProduct took the widest MP4 before the gallery moved to product.media.
describe("PDP video rendition", () => {
  const node = {
    __typename: "Video",
    alt: "Clip",
    id: "gid://shopify/Video/7",
    previewImage: null,
    sources: [
      {
        height: 1080,
        mimeType: "application/x-mpegURL",
        url: "https://cdn.shopify.com/clip.m3u8",
        width: 0,
      },
      {
        height: 360,
        mimeType: "video/mp4",
        url: "https://cdn.shopify.com/clip-360.mp4",
        width: 640,
      },
      {
        height: 1080,
        mimeType: "video/mp4",
        url: "https://cdn.shopify.com/clip-1080.mp4",
        width: 1920,
      },
      {
        height: 720,
        mimeType: "video/mp4",
        url: "https://cdn.shopify.com/clip-720.mp4",
        width: 1280,
      },
    ],
  } as unknown as ShopifyMediaNode;

  it("keeps each source's size and lists the widest MP4 first, HLS last", () => {
    const media = transformProductMedia(node);
    expect(media?.type === "video" && media.sources.map((source) => source.url)).toEqual([
      "https://cdn.shopify.com/clip-1080.mp4",
      "https://cdn.shopify.com/clip-720.mp4",
      "https://cdn.shopify.com/clip-360.mp4",
      "https://cdn.shopify.com/clip.m3u8",
    ]);
    expect(media?.type === "video" && media.sources[0]).toMatchObject({
      height: 1080,
      width: 1920,
    });
  });

  it("puts the widest MP4 first in the player the gallery uses", () => {
    const media = transformProductMedia(node);
    if (media?.type !== "video") throw new Error("expected a video");
    const html = renderToStaticMarkup(
      createElement(VideoPlayer, { active: true, alt: "Clip", className: "", item: media }),
    );
    const first = /<source src="([^"]+)"/.exec(html)?.[1];
    expect(first).toBe("https://cdn.shopify.com/clip-1080.mp4");
  });
});

describe("model fullscreen listeners", () => {
  const source = read("components/media/model-slide.tsx");
  // An effect's body is indented past its closing line, so the first "\n  }" ends it.
  const effect = (marker: string) => {
    const start = source.lastIndexOf("useEffect(", source.indexOf(marker));
    return source.slice(start, source.indexOf(");", source.indexOf("\n  }", start)) + 2);
  };

  it("adds the Escape listener once per open, not on every render", () => {
    const escape = effect('event.key !== "Escape"');
    expect(escape).toMatch(/\}, \[fullscreen\]\);$/);
    expect(escape).not.toContain("toggleFullscreen(");
  });
});

// Base UI's dialogs and drawers count their holders in one ScrollLocker; a second save/restore of <html> overflow
// restored a stale "hidden" (or cleared their overflowY) when two locks overlapped.
describe("model fullscreen focus trap", () => {
  const source = read("components/media/model-slide.tsx");

  it("counts <model-viewer> itself among the overlay's tab stops and indexes the last one", () => {
    const focusable = /const FOCUSABLE =\s*([^;]+);/.exec(source)?.[1] ?? "";
    expect(focusable).toContain("model-viewer");
    expect(source).toContain("focusable[focusable.length - 1]");
    expect(source).not.toContain(".at(-1)");
  });
});

describe("model fullscreen scroll lock", () => {
  const source = read("components/media/model-slide.tsx");

  it("takes the page lock Base UI's dialogs share instead of writing <html> overflow", () => {
    expect(source).toContain('import { useScrollLock } from "@base-ui/utils/useScrollLock";');
    expect(source).toMatch(/useScrollLock\(fullscreen && page, /);
    expect(source).not.toMatch(/documentElement\.style\.overflow/);
  });

  it("depends on the same @base-ui/utils as @base-ui/react, so both use one lock counter", () => {
    const ours = JSON.parse(read("package.json")).dependencies["@base-ui/utils"];
    const theirs = JSON.parse(read("node_modules/@base-ui/react/package.json")).dependencies[
      "@base-ui/utils"
    ];
    expect(ours).toBe(theirs);
  });
});

// snippets/product-gallery-media.liquid `when 'video'`: media_tag with controls, preload metadata and the poster; no autoplay or loop.
describe("PDP Shopify video tile", () => {
  const tile = (html: string) => {
    const start = html.indexOf('data-media-type="video"');
    return html.slice(start, html.indexOf('data-slot="media-tile"', html.indexOf(">", start)));
  };

  it("never autoplays, mutes or loops, and shows the poster until the tile is seen", () => {
    const { desktop, mobile } = halves(render());
    for (const html of [desktop, mobile]) {
      const video = tile(html);
      expect(video).not.toMatch(/\b(autoplay|autoPlay|muted|loop)\b/);
      expect(video).not.toContain("<video");
      expect(video).toContain("preview.jpg");
    }
  });

  it("plays through the Liquid player, not the autoplaying one", () => {
    const source = read("components/product-detail/product-media.tsx");
    expect(source).toMatch(
      /import \{[^}]*\bVideoPlayer\b[^}]*\} from "@\/components\/media\/media-players"/,
    );
    expect(source).not.toContain("AutoPlayVideo");
  });
});

// Swapping <source> children never reloads a <video>, and a new iframe src adds to the tab's history.
describe("switching between two clips", () => {
  it("gives each player element its media's key, whoever renders it", () => {
    const source = read("components/media/media-players.tsx");
    expect(source).toMatch(/<video\s[^>]*key=\{item\.id\}/);
    expect(source).toMatch(/<iframe\s[^>]*key=\{item\.id\}/);
  });
});

// Both responsive copies stay mounted: the one under display:none must not keep playing after a resize.
describe("the hidden gallery copy", () => {
  it("tracks whether a tile is laid out at all, by its size", () => {
    const source = read("components/media/use-displayed.ts");
    expect(source).toContain("new ResizeObserver");
    expect(source).toMatch(/width > 0 \|\| .*height > 0/);
  });

  it("deactivates every video, embed and model tile that is not laid out", () => {
    const source = read("components/product-detail/product-media.tsx");
    for (const name of ["MediaVideo", "MediaEmbed", "MediaModel"]) {
      const body = source.slice(source.indexOf(`function ${name}(`));
      const fn = body.slice(0, body.indexOf("\n}\n"));
      expect(fn, name).toContain("useDisplayed(ref)");
      expect(fn, name).toMatch(/active=\{active && displayed\}/);
    }
  });
});
