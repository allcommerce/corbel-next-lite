import { cn } from "cn";
import Image from "next/image";

import { ImagePlaceholder } from "@/components/ui/image-placeholder";
import { Link } from "@/components/ui/link";
import type { CollectionWithThumbnail } from "@/lib/collections/types";
import { productCountLabel } from "@/lib/sections";

export interface CollectionCardProps {
  className?: string;
  collection: CollectionWithThumbnail;
  loading?: "eager" | "lazy";
  /** `below` keeps the title and count under the image at every width, as Liquid's sub-collection tiles. */
  textPosition?: "below" | "overlay";
}

/**
 * Liquid's list-collections card (overlay-bottom): a 4:3 image with the title and count on a panel that fades into it
 * from 750px; below 750px the text sits under the image.
 */
export function CollectionCard({
  className,
  collection,
  loading = "lazy",
  textPosition = "overlay",
}: CollectionCardProps) {
  const { handle, productsCount, thumbnail, title } = collection;
  const overlay = textPosition === "overlay";

  return (
    <Link
      className={cn(
        "group/collection relative flex flex-col overflow-hidden rounded-media bg-surface transition-shadow duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:shadow-[0_8px_24px_rgb(0_0_0/0.08)] motion-reduce:transition-none",
        className,
      )}
      data-slot="collection-card"
      href={`/collections/${handle}`}
    >
      <div
        data-slot="collection-card-image"
        className="relative aspect-4/3 overflow-hidden bg-muted"
      >
        {thumbnail ? (
          <Image
            alt=""
            className="object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none min-[750px]:group-hover/collection:scale-[1.04] motion-reduce:min-[750px]:group-hover/collection:scale-100"
            fill
            loading={loading}
            sizes="100vw"
            src={thumbnail.url}
          />
        ) : (
          <ImagePlaceholder className="size-full" />
        )}
        {overlay ? (
          <span
            aria-hidden="true"
            className="absolute inset-0 hidden bg-linear-to-t from-background/40 to-transparent to-60% min-[750px]:block"
          />
        ) : null}
      </div>
      <div
        data-slot="collection-card-content"
        className={cn(
          "grid gap-1 px-2 pt-4 pb-2",
          overlay &&
            "min-[750px]:absolute min-[750px]:inset-x-0 min-[750px]:bottom-0 min-[750px]:bg-[linear-gradient(to_top,color-mix(in_srgb,var(--background)_92%,transparent)_0%,color-mix(in_srgb,var(--background)_70%,transparent)_calc(100%-2rem),transparent_100%)] min-[750px]:p-5 min-[750px]:pt-13",
        )}
      >
        <h2
          data-slot="collection-card-title"
          className={cn(
            "line-clamp-3 font-(family-name:--font-corbel-heading) text-xl leading-[1.2] font-medium tracking-[-0.01em] wrap-anywhere text-foreground",
            overlay && "min-[750px]:text-2xl",
          )}
        >
          {title}
        </h2>
        {productsCount !== null ? (
          <p
            data-slot="collection-card-count"
            className={cn(
              "line-clamp-1 text-xs leading-[1.6] tracking-[0.04em] text-muted-foreground",
              overlay &&
                "min-[750px]:tracking-[0.08em] min-[750px]:text-foreground min-[750px]:uppercase",
            )}
          >
            {productCountLabel(productsCount)}
          </p>
        ) : null}
      </div>
    </Link>
  );
}
