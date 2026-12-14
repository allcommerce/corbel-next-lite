"use client";

import { shopConfig } from "@/lib/config";
import { taxNote } from "@/lib/product";
import { useProduct } from "@/lib/product/client";

/** The selected variant's SKU, or nothing when it has none. */
export function VariantSku({ fallbackSku }: { fallbackSku: string | undefined }) {
  const { selectedVariant } = useProduct();
  const sku = selectedVariant ? selectedVariant.sku : fallbackSku;
  if (!sku) return null;
  return (
    <p className="flex gap-2 text-xs text-muted-foreground" data-slot="variant-sku">
      <span>SKU:</span>
      <span>{sku}</span>
    </p>
  );
}

/** The tax and shipping note for the selected variant. */
export function VariantTaxNote({ fallbackTaxable }: { fallbackTaxable: boolean | undefined }) {
  const { selectedVariant } = useProduct();
  const taxable = selectedVariant ? selectedVariant.taxable : fallbackTaxable;
  return (
    <p className="text-xs text-muted-foreground" data-slot="tax-note">
      {taxNote({ taxable, taxesIncluded: shopConfig.pdp.taxesIncluded })}
    </p>
  );
}
