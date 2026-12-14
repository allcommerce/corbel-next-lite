import { CartGlyph } from "@/components/ui/cart-glyph";
import { getCart } from "@/lib/cart/server";
import { withFallback } from "@/lib/shopify/errors/server";

import { CartIconClient } from "./cart-client";

export async function CartIcon() {
  const cart = await withFallback(getCart(), undefined);
  return <CartIconClient cartLabel="Cart" initialCart={cart ?? null} />;
}

export function CartIconFallback() {
  return (
    <span className="flex size-11 items-center justify-center gap-1.5 text-foreground">
      <CartGlyph className="size-5.5" />
      <span className="sr-only">Cart</span>
    </span>
  );
}
