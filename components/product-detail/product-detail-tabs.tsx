import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import type { ProductDetailTab } from "@/lib/product/types";

const LABELS: Record<string, string> = {
  care: "Care",
  dimensions: "Dimensions",
  materials: "Materials",
  shipping: "Shipping",
};

// Liquid's 16px plus; its upright bar turns and fades while the panel is open, leaving a single minus.
const PLUS_MINUS = (
  <span
    aria-hidden
    className="relative size-4 shrink-0 before:absolute before:top-[calc(50%-1px)] before:left-0 before:h-[1.5px] before:w-4 before:bg-foreground after:absolute after:top-0 after:left-[calc(50%-1px)] after:h-4 after:w-[1.5px] after:bg-foreground after:transition-[rotate,opacity] after:duration-300 group-data-[panel-open]/trigger:after:rotate-90 group-data-[panel-open]/trigger:after:opacity-0 motion-reduce:after:transition-none"
  />
);

interface ProductDetailTabsProps {
  tabs: ProductDetailTab[];
}

export function ProductDetailTabs({ tabs }: ProductDetailTabsProps) {
  const known = tabs.filter((tab) => LABELS[tab.key]);
  if (known.length === 0) return null;
  // The accordion's headers are h3; the visually hidden h2 keeps the product page outline in order.
  return (
    <section aria-labelledby="product-details-heading" data-slot="product-details">
      <h2 className="sr-only" id="product-details-heading">
        Product details
      </h2>
      <Accordion className="border-t border-border" defaultValue={[known[0].key]}>
        {known.map((tab) => (
          <AccordionItem
            className="border-b border-border last:border-b"
            key={tab.key}
            value={tab.key}
          >
            <AccordionTrigger
              className="group/trigger items-center rounded-none leading-[normal] hover:no-underline"
              indicator={PLUS_MINUS}
            >
              {LABELS[tab.key]}
            </AccordionTrigger>
            <AccordionContent className="pb-6 leading-[1.7] whitespace-pre-line text-muted-foreground">
              {tab.value}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
}
