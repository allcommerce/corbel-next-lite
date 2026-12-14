import { cn } from "cn";
import { useId } from "react";

import { PRODUCT_SUBHEADING } from "./product-section-classes";

interface ProductDescriptionSectionProps {
  descriptionHtml: string;
}

// Liquid's description block: rich text at its 72ch measure, 790px in Shopify's DM Sans build. next/font's build sets text
// 0.08% wider, so 72ch here rewrapped two-line paragraphs onto three; 49.5em (792px) holds Liquid's lines. 16px over
// 1.7 with pretty wrapping, paragraphs 16px apart, list items 8px (the last one too: Liquid resets only the list's own margin).
const BODY_CLASS =
  "max-w-[49.5em] text-base leading-[1.7] text-pretty text-muted-foreground [&_li]:mb-2 [&_ol]:list-decimal [&_ol]:ps-6 [&_p]:mb-4 [&_ul]:list-disc [&_ul]:ps-6 [&>*:last-child]:mb-0 [&_a]:text-foreground [&_a]:underline [&_strong]:font-medium [&_strong]:text-foreground";

/** "About this piece": the product description as its own full-width section, 88px under the media as Liquid's block. */
export function ProductDescriptionSection({ descriptionHtml }: ProductDescriptionSectionProps) {
  const headingId = useId();
  if (!descriptionHtml) return null;
  return (
    <section
      aria-labelledby={headingId}
      className="grid gap-6 pt-12 pb-16"
      data-slot="product-description"
    >
      <h2 className={cn(PRODUCT_SUBHEADING, "text-foreground")} id={headingId}>
        About this piece
      </h2>
      <div
        className={BODY_CLASS}
        // oxlint-disable-next-line react/no-danger -- Product descriptions pass through sanitizeShopifyHtml when fetched.
        dangerouslySetInnerHTML={{ __html: descriptionHtml }}
      />
    </section>
  );
}
