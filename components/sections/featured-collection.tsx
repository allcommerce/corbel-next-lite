import { cn } from "cn";
import { Fragment, Suspense } from "react";

import { ProductCard, ProductCardSkeleton } from "@/components/product-card/product-card";
import { getCollectionResults } from "@/lib/collections/server";
import { getRouteCommerceLocale } from "@/lib/params/server";
import { getSearchIndexProducts } from "@/lib/product/server";
import type { FeaturedCollectionSection } from "@/lib/sections/types";

import { ProductRail } from "./product-rail";
import { SectionFrame } from "./section-frame";
import { TextLink } from "./text-link";

const COLUMNS: Record<number, string> = {
  2: "min-[1025px]:grid-cols-2",
  3: "min-[1025px]:grid-cols-3",
  4: "min-[1025px]:grid-cols-4",
  5: "min-[1025px]:grid-cols-5",
};

// Each slide shows two cards on phones, three on tablets, and the section's column count on desktop.
const SLIDE: Record<number, string> = {
  2: "min-[1025px]:basis-[calc((100%-1.25rem)/2)]",
  3: "min-[1025px]:basis-[calc((100%-2.5rem)/3)]",
  4: "min-[1025px]:basis-[calc((100%-3.75rem)/4)]",
  5: "min-[1025px]:basis-[calc((100%-5rem)/5)]",
};

function slideClass(columns: number) {
  return cn(
    "shrink-0 basis-[calc((100%-1.25rem)/2)] snap-start md:basis-[calc((100%-2.5rem)/3)]",
    SLIDE[columns] ?? SLIDE[4],
  );
}

function gridClass(columns: number) {
  return cn(
    "grid grid-cols-2 gap-x-3 gap-y-(--card-row-gap) [--card-row-gap:2.5rem] min-[641px]:gap-x-4 min-[1025px]:gap-x-5 min-[1025px]:[--card-row-gap:3rem]",
    COLUMNS[columns] ?? COLUMNS[4],
  );
}

async function FeaturedProducts({ section }: { section: FeaturedCollectionSection }) {
  const locale = await getRouteCommerceLocale();
  const products = section.collectionHandle
    ? (await getCollectionResults({ handle: section.collectionHandle, locale })).products
    : (await getSearchIndexProducts({ limit: section.productsCount, locale })).products;

  const shown = products.slice(0, section.productsCount);
  if (shown.length === 0) return null;

  const card = (product: (typeof shown)[number]) => (
    <ProductCard
      loading="lazy"
      outOfStockText="Sold out"
      product={product}
      showVendor={section.showVendor}
    />
  );

  if (section.layout === "carousel") {
    return (
      <ProductRail label={section.heading || "Products"}>
        {shown.map((product) => (
          <li className={slideClass(section.columnsDesktop)} key={product.id}>
            {card(product)}
          </li>
        ))}
      </ProductRail>
    );
  }

  return (
    <div className={gridClass(section.columnsDesktop)} data-card-rows>
      {shown.map((product) => (
        <Fragment key={product.id}>{card(product)}</Fragment>
      ))}
    </div>
  );
}

export function FeaturedCollection({ section }: { section: FeaturedCollectionSection }) {
  return (
    <SectionFrame frame={section}>
      <div className="grid gap-8 min-[641px]:gap-12">
        <Suspense
          fallback={
            <div className={gridClass(section.columnsDesktop)} data-card-rows>
              {Array.from({ length: section.productsCount }, (_, index) => (
                <ProductCardSkeleton key={index} showVendor={section.showVendor} />
              ))}
            </div>
          }
        >
          <FeaturedProducts section={section} />
        </Suspense>
        {section.viewAll && (
          <div className="flex justify-center">
            <TextLink link={section.viewAll} />
          </div>
        )}
      </div>
    </SectionFrame>
  );
}
