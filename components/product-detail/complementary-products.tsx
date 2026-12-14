import { type ReactNode, useId } from "react";

import { ProductCard } from "@/components/product-card/product-card";
import { Link } from "@/components/ui/link";
import { getRouteCommerceLocale } from "@/lib/params/server";
import { getProductRecommendations } from "@/lib/product/server";

import {
  COMPLEMENTARY_GRID_CLASS,
  COMPLEMENTARY_HEADING_CLASS,
  COMPLEMENTARY_SECTION_CLASS,
} from "./product-section-classes";

/** Liquid's complementary block: the section heading and a view-all link over product cards. */
export async function ComplementaryProducts({
  excludeHandles = [],
  handle,
  limit,
  productId,
  title,
}: {
  excludeHandles?: string[];
  handle: string;
  limit: number;
  productId: string;
  title: string;
}) {
  const complementary = (
    await getProductRecommendations({
      handle,
      intent: "COMPLEMENTARY",
      locale: await getRouteCommerceLocale(),
      productId,
    })
  ).filter((product) => !excludeHandles.includes(product.handle));
  if (complementary.length === 0) return null;
  return (
    <ComplementarySection title={title}>
      {complementary.slice(0, limit).map((product) => (
        <ProductCard key={product.id} outOfStockText="Sold out" product={product} />
      ))}
    </ComplementarySection>
  );
}

interface ComplementarySectionProps {
  children: ReactNode;
  title: string;
}

function ComplementarySection({ children, title }: ComplementarySectionProps) {
  const headingId = useId();
  return (
    <section
      aria-labelledby={headingId}
      className={COMPLEMENTARY_SECTION_CLASS}
      data-slot="complementary-products"
    >
      <div className="flex items-baseline justify-between gap-4">
        <h2 className={COMPLEMENTARY_HEADING_CLASS} id={headingId}>
          {title}
        </h2>
        <Link
          className="group inline-flex shrink-0 items-center gap-2 text-sm font-medium tracking-[0.06em] text-foreground uppercase transition-colors hover:text-brand"
          href="/collections"
        >
          View all<span className="sr-only"> products</span>
          <span
            aria-hidden="true"
            className="transition-transform group-hover:translate-x-[3px] motion-reduce:transition-none rtl:-scale-x-100 rtl:group-hover:-translate-x-[3px]"
          >
            →
          </span>
        </Link>
      </div>
      <div className={COMPLEMENTARY_GRID_CLASS}>{children}</div>
    </section>
  );
}
