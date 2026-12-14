import { defineTool } from "eve/tools";
import { z } from "zod";

import { toAgentProduct } from "../../lib/agent/products";
import { shopConfig } from "../../lib/config";
import { getCommerceLocale } from "../../lib/i18n";
import { fetchProductRecommendations } from "../../lib/shopify/operations/products/server";
import { productHandleSchema, toModelProducts } from "../lib/catalog";

export default defineTool({
  description: "Show related and complementary products for a product handle.",
  inputSchema: z.strictObject({ handle: productHandleSchema }),
  execute: async ({ handle }) => {
    const locale = getCommerceLocale();
    const [related, complementary] = await Promise.all([
      fetchProductRecommendations({ handle, intent: "RELATED", locale }),
      fetchProductRecommendations({
        handle,
        intent: "COMPLEMENTARY",
        locale,
      }),
    ]);
    return {
      products: [
        ...new Map([...related, ...complementary].map((product) => [product.id, product])).values(),
      ]
        .slice(0, 12)
        .map(toAgentProduct),
    };
  },
  toModelOutput: toModelProducts,
});
