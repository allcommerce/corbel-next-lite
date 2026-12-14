import { defineTool } from "eve/tools";
import { z } from "zod";

import { toAgentProduct } from "../../lib/agent/products";
import type { SortValue } from "../../lib/collections/types";
import { shopConfig } from "../../lib/config";
import { getCommerceLocale } from "../../lib/i18n";
import { fetchCollections } from "../../lib/shopify/operations/collections/server";
import { fetchCollectionProducts } from "../../lib/shopify/operations/products/server";
import { productHandleSchema, toModelProducts } from "../lib/catalog";

export default defineTool({
  description:
    "List this store's collections, or browse the products in one collection by its handle.",
  inputSchema: z.strictObject({
    collection: productHandleSchema
      .optional()
      .describe("A collection handle from an earlier listing or page context. Omit to list them."),
    sortKey: z
      .enum([
        "manual",
        "best-selling",
        "created-descending",
        "price-ascending",
        "price-descending",
      ] as const satisfies readonly SortValue[])
      .default("manual"),
  }),
  execute: async ({ collection, sortKey }) => {
    const locale = getCommerceLocale();
    if (!collection)
      return {
        collections: (await fetchCollections({ locale })).map(({ description, handle, title }) => ({
          description: description.slice(0, 160),
          handle,
          title,
        })),
      };
    const { products } = await fetchCollectionProducts({
      collection,
      limit: 12,
      locale,
      sortKey,
    });
    if (!products.length)
      return { error: "No products found for this collection handle. List collections first." };
    return { products: products.map(toAgentProduct) };
  },
  toModelOutput: (output) =>
    "collections" in output ? { type: "json", value: output } : toModelProducts(output),
});
