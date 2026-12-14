import { cn } from "cn";
import Image from "next/image";
import type { CSSProperties } from "react";

import { Price } from "@/components/product/price";
import { ImagePlaceholder } from "@/components/ui/image-placeholder";
import { Link } from "@/components/ui/link";
import { getHotspotCrop } from "@/lib/sections";
import type { HotspotProduct, HotspotSection } from "@/lib/sections/types";

import { HotspotImage } from "./hotspot-image";
import { SectionFrame } from "./section-frame";
import { MEDIA_RADIUS } from "./section-styles";

function ProductCard({ product }: { product: HotspotProduct }) {
  return (
    <Link className="group flex items-center gap-3 pe-6" href={`/products/${product.handle}`}>
      <div className="relative aspect-square w-20 shrink-0 overflow-hidden bg-muted">
        {product.image ? (
          <Image alt="" className="object-cover" fill sizes="100vw" src={product.image.url} />
        ) : (
          <ImagePlaceholder className="size-full bg-muted" />
        )}
      </div>
      <div className="grid gap-1">
        <span className="text-sm font-medium group-hover:underline group-hover:underline-offset-4">
          {product.title}
        </span>
        {product.price && (
          <Price
            amount={product.price.amount}
            className="font-sans text-sm text-muted-foreground"
            currencyCode={product.price.currencyCode}
          />
        )}
        <span className="text-xs font-medium tracking-[0.06em] uppercase">View product</span>
      </div>
    </Link>
  );
}

export function Hotspot({ section }: { section: HotspotSection }) {
  const { height, width } = section.image;
  const imageRatio = width > 0 && height > 0 ? width / height : 16 / 9;
  // Phones show the slice of the photo that holds the markers, as Liquid does, rather than shrinking all of it.
  const crop = getHotspotCrop(
    imageRatio,
    section.hotspots.map((hotspot) => hotspot.x),
  );

  return (
    <SectionFrame frame={section}>
      <HotspotImage
        closeLabel="Close product"
        image={
          <div
            className={cn(
              "relative aspect-(--image-ratio) overflow-hidden bg-muted",
              MEDIA_RADIUS,
              crop && "max-[750px]:aspect-(--crop-ratio)",
            )}
            style={
              {
                "--crop-ratio": crop?.ratio,
                "--crop-x": crop ? `${crop.objectX}%` : undefined,
                "--image-ratio": imageRatio,
              } as CSSProperties
            }
          >
            <Image
              alt={section.image.altText}
              className={cn("object-cover", crop && "max-[750px]:object-[var(--crop-x)_50%]")}
              fill
              loading="lazy"
              sizes="100vw"
              src={section.image.url}
            />
          </div>
        }
        markers={section.hotspots.map((hotspot, index) => ({
          card: <ProductCard product={hotspot.product} />,
          id: hotspot.id,
          label: hotspot.product.title,
          x: hotspot.x,
          xCrop: crop?.xs[index],
          y: hotspot.y,
        }))}
      />
    </SectionFrame>
  );
}
