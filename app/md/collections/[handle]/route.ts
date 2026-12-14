import {
  ALL_PRODUCTS_HANDLE,
  getAllProductsCollection,
  getCollection,
} from "@/lib/collections/server";
import { getCommerceLocale } from "@/lib/i18n";
import { collectionToMarkdown } from "@/lib/markdown/collection";
import { notFoundMarkdown } from "@/lib/markdown/not-found";
import { markdownHeaders } from "@/lib/markdown/representation";

export async function GET(_request: Request, { params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  const pathname = `/collections/${handle}`;
  try {
    const collection =
      handle === ALL_PRODUCTS_HANDLE
        ? await getAllProductsCollection()
        : await getCollection({ handle, locale: getCommerceLocale() });
    if (!collection) {
      return new Response(notFoundMarkdown({ kind: "Collection" }), {
        status: 404,
        headers: markdownHeaders({
          cacheControl: "public, max-age=3600, stale-while-revalidate=604800",
          pathname,
        }),
      });
    }
    return new Response(collectionToMarkdown(collection), {
      headers: markdownHeaders({
        cacheControl: "public, max-age=86400, stale-while-revalidate=604800",
        pathname,
      }),
    });
  } catch {
    return new Response(
      "# Server Error\n\nAn error occurred while retrieving the collection. Please try again later.",
      {
        status: 500,
        headers: markdownHeaders({
          cacheControl: "no-cache, no-store, must-revalidate",
          pathname,
        }),
      },
    );
  }
}
