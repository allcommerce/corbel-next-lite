import { FrequentlyBoughtTogetherForm } from "@/components/product-detail/frequently-bought-together-client";
import { shopConfig } from "@/lib/config";
import { getRouteCommerceLocale } from "@/lib/params/server";
import { toProductFormInput } from "@/lib/product";
import { getFbtCompanions } from "@/lib/product/server";
import type { ProductDetails, ProductVariant } from "@/lib/product/types";

interface FrequentlyBoughtTogetherProps {
  product: ProductDetails;
  variantPromise: Promise<ProductVariant | undefined>;
}

export async function FrequentlyBoughtTogether({
  product,
  variantPromise,
}: FrequentlyBoughtTogetherProps) {
  const [{ products }, selectedVariant] = await Promise.all([
    getFbtCompanions({ handle: product.handle, locale: await getRouteCommerceLocale() }),
    variantPromise,
  ]);
  if (products.length === 0) return null;
  return (
    <FrequentlyBoughtTogetherForm
      anchorImage={product.featuredImage}
      autoSelect={shopConfig.pdp.fbt.autoSelect}
      fallbackVariant={
        toProductFormInput(product, selectedVariant).selectedOrFirstAvailableVariant ?? undefined
      }
      heading={shopConfig.pdp.fbt.heading}
      products={products}
    />
  );
}
