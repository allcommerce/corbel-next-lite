import { cn } from "cn";
import Image from "next/image";
import type { CSSProperties } from "react";

import { ImagePlaceholder } from "@/components/ui/image-placeholder";
import { Link } from "@/components/ui/link";
import type { CollageTile, EditorialCollageSection } from "@/lib/sections/types";

import { SectionFrame } from "./section-frame";
import { HOVER_TRANSITION, MEDIA_RADIUS } from "./section-styles";

type ImageTile = Extract<CollageTile, { kind: "image" }>;

/** The photo in its own rounded frame with the title set below it, as Liquid's caption-below collage. */
function TileContent({ tile }: { tile: ImageTile }) {
  const isLarge = tile.span === "large";
  const ratio = tile.image && tile.image.height > 0 ? tile.image.width / tile.image.height : 4 / 5;

  return (
    <>
      <div
        className={cn(
          "relative min-h-50 overflow-hidden bg-muted min-[641px]:min-h-75 min-[1025px]:min-h-0",
          MEDIA_RADIUS,
          isLarge
            ? "aspect-(--tile-ratio) min-[1025px]:aspect-auto min-[1025px]:flex-1"
            : "aspect-(--tile-ratio)",
          isLarge && "max-[641px]:min-h-60",
        )}
        style={{ "--tile-ratio": ratio } as CSSProperties}
      >
        {tile.image ? (
          <Image
            alt={tile.href ? "" : tile.image.altText}
            className={cn("object-cover group-hover:scale-[1.03]", HOVER_TRANSITION)}
            fill
            loading="lazy"
            sizes="100vw"
            src={tile.image.url}
          />
        ) : (
          <ImagePlaceholder className="size-full bg-muted" />
        )}
      </div>
      {tile.title && (
        <h3 className="pt-3 font-heading text-2xl leading-[1.15] font-normal decoration-1 underline-offset-4 group-hover:underline">
          {tile.title}
        </h3>
      )}
    </>
  );
}

export function EditorialCollage({ section }: { section: EditorialCollageSection }) {
  return (
    <SectionFrame frame={section}>
      <ul className="grid grid-cols-1 gap-y-8 min-[1025px]:min-h-150 min-[1025px]:grid-cols-[1.4fr_1fr] min-[1025px]:gap-x-5">
        {section.tiles.map((tile) => {
          if (tile.kind === "quote") {
            return (
              <li
                key={tile.id}
                className={cn(
                  "flex items-center justify-center bg-background px-5 py-6 text-center text-foreground min-[641px]:px-8 min-[641px]:py-12 min-[1025px]:p-10",
                  MEDIA_RADIUS,
                )}
                data-scheme="scheme-3"
              >
                <blockquote className="grid max-w-95 gap-6">
                  <p className="font-heading text-base leading-[1.4] italic min-[641px]:text-[clamp(1.25rem,2vw,2rem)]">
                    “{tile.quote}”
                  </p>
                  {tile.attribution && (
                    <footer className="text-xs font-medium tracking-[0.08em] text-brand uppercase">
                      <cite className="not-italic">{tile.attribution}</cite>
                    </footer>
                  )}
                </blockquote>
              </li>
            );
          }
          const className = "group flex h-full flex-col";
          return (
            <li key={tile.id} className={cn(tile.span === "large" && "min-[1025px]:row-span-2")}>
              {tile.href ? (
                <Link aria-label={tile.title || undefined} className={className} href={tile.href}>
                  <TileContent tile={tile} />
                </Link>
              ) : (
                <div className={className}>
                  <TileContent tile={tile} />
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </SectionFrame>
  );
}
