import { cn } from "cn";
import Image from "next/image";

import { ImagePlaceholder } from "@/components/ui/image-placeholder";
import { Link } from "@/components/ui/link";
import { productCountLabel } from "@/lib/sections";
import type { CollectionGridSection, CollectionTile } from "@/lib/sections/types";

import { CollectionScroller } from "./collection-grid-client";
import { SectionFrame } from "./section-frame";
import { HOVER_ZOOM, MEDIA_RADIUS } from "./section-styles";

// Liquid's bento: 1.4fr / 1fr with 290px rows above 1024px, three portrait tiles to 1024px, a 280px-card scroller to 768px.
const BENTO_LIST =
  "flex snap-x snap-mandatory gap-3 overflow-x-auto pb-3 [scrollbar-width:none] min-[641px]:gap-4 min-[641px]:pb-4 min-[769px]:grid min-[769px]:grid-cols-3 min-[769px]:gap-5 min-[769px]:overflow-visible min-[769px]:pb-0 min-[1025px]:grid-cols-[1.4fr_1fr] min-[1025px]:auto-rows-[290px] [&::-webkit-scrollbar]:hidden";
const BENTO_ITEM =
  "shrink-0 basis-[75vw] snap-center min-[641px]:basis-[280px] min-[641px]:snap-start min-[769px]:basis-auto";
const BENTO_TILE = "aspect-4/3 min-[641px]:aspect-3/4 min-[1025px]:aspect-auto min-[1025px]:h-full";

const GRID_LIST =
  "grid grid-cols-1 gap-4 min-[641px]:grid-cols-2 min-[641px]:gap-5 min-[1025px]:grid-cols-3";
const GRID_TILE = "aspect-4/3 min-[641px]:aspect-3/4";

function Tile({ collection }: { collection: CollectionTile }) {
  return (
    <Link
      className={cn("group relative block size-full overflow-hidden bg-muted", MEDIA_RADIUS)}
      href={`/collections/${collection.handle}`}
    >
      {collection.image ? (
        <Image
          alt=""
          className={cn("object-cover", HOVER_ZOOM)}
          fill
          loading="lazy"
          sizes="100vw"
          src={collection.image.url}
        />
      ) : (
        <ImagePlaceholder className="size-full bg-muted" />
      )}
      {/* Liquid's text scrim: black at 55% behind the copy, fading out 64px above it. */}
      <span className="absolute inset-x-0 bottom-0 grid gap-2 bg-[linear-gradient(to_bottom,transparent,rgb(0_0_0/0.55)_6rem)] p-8 pt-24 text-white">
        <span className="line-clamp-2 font-heading text-2xl leading-[1.2] font-normal">
          {collection.title}
        </span>
        {/* Liquid's count is an inline span in a body-text line, so the 16px strut sets the line height, not the 12px text. */}
        {collection.productsCount !== null && (
          <span className="block">
            <span className="text-xs leading-(--body-line-height) tracking-[0.04em]">
              {productCountLabel(collection.productsCount)}
            </span>
          </span>
        )}
      </span>
    </Link>
  );
}

export function CollectionGrid({ section }: { section: CollectionGridSection }) {
  const isBento = section.layout === "bento" && section.collections.length >= 3;
  const items = section.collections.map((collection, index) => (
    <li
      key={collection.handle}
      className={cn(
        isBento ? BENTO_ITEM : undefined,
        isBento && index === 0 && "min-[1025px]:row-span-2",
        isBento && index > 2 && "min-[1025px]:col-span-full",
        isBento ? BENTO_TILE : GRID_TILE,
      )}
    >
      <Tile collection={collection} />
    </li>
  ));

  return (
    <SectionFrame frame={section}>
      {isBento ? (
        <CollectionScroller
          className={BENTO_LIST}
          label={section.heading || "Collections"}
          count={section.collections.length}
          nextLabel="Next collections"
          previousLabel="Previous collections"
        >
          {items}
        </CollectionScroller>
      ) : (
        <ul className={GRID_LIST}>{items}</ul>
      )}
    </SectionFrame>
  );
}
