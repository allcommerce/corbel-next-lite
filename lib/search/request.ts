import {
  createPredictiveSearchServerHandlers,
  createShopifyRouteHandler,
  gql,
  type ShopifyRouteHandlerContext,
} from "@shopify/hydrogen";

import {
  mergePredictiveProducts,
  PREDICTIVE_SEARCH_LIMIT,
  PREDICTIVE_SEARCH_TYPES,
  predictiveSearchLimit,
} from "@/lib/search";
import {
  PREDICTIVE_SEARCH_ARTICLE_FRAGMENT,
  PREDICTIVE_SEARCH_PRODUCT_FRAGMENT,
  PREDICTIVE_SEARCH_QUERY_FRAGMENT,
} from "@/lib/shopify/fragments/search";

const SEARCH_PRODUCTS_QUERY = gql(/* GraphQL */ `
  query PredictiveSearchFullSearchProducts(
    $country: CountryCode
    $first: Int!
    $language: LanguageCode
    $query: String!
  ) @inContext(country: $country, language: $language) {
    search(first: $first, prefix: LAST, query: $query, types: PRODUCT) {
      nodes {
        __typename
        ... on Product {
          featuredImage {
            altText
            height
            url
            width
          }
          handle
          id
          priceRange {
            maxVariantPrice {
              amount
              currencyCode
            }
            minVariantPrice {
              amount
              currencyCode
            }
          }
          selectedOrFirstAvailableVariant(
            caseInsensitiveMatch: true
            ignoreUnknownOptions: true
            selectedOptions: []
          ) {
            id
            image {
              altText
              height
              url
              width
            }
            price {
              amount
              currencyCode
            }
          }
          title
          trackingParameters
        }
      }
    }
  }
`);

const predictiveSearch = createPredictiveSearchServerHandlers({
  fragments: {
    article: PREDICTIVE_SEARCH_ARTICLE_FRAGMENT,
    product: PREDICTIVE_SEARCH_PRODUCT_FRAGMENT,
    query: PREDICTIVE_SEARCH_QUERY_FRAGMENT,
  },
  limit: PREDICTIVE_SEARCH_LIMIT,
  rateLimitHandling: "response",
  types: [...PREDICTIVE_SEARCH_TYPES],
  unavailableProducts: "LAST",
});

type SearchContext = Pick<ShopifyRouteHandlerContext, "request" | "storefrontClient">;

async function fetchFullSearchProducts({ request, storefrontClient }: SearchContext) {
  const params = new URL(request.url).searchParams;
  const term = params.get("q")?.trim() ?? "";
  const types = params.getAll("types").flatMap((value) => value.split(","));
  if (!term || (types.length > 0 && !types.includes("PRODUCT"))) return [];
  const result = await storefrontClient.graphql(SEARCH_PRODUCTS_QUERY, {
    variables: {
      first: predictiveSearchLimit(params.get("limit"), PREDICTIVE_SEARCH_LIMIT),
      query: term,
    },
  });
  if (result.errors) throw new Error(result.errors.map(({ message }) => message).join(", "));
  return result.data.search.nodes.flatMap((node) => (node.__typename === "Product" ? [node] : []));
}

// Predictive search matches loosely ("oak" finds "Oat") and misses typos ("chiar"), so full search leads.
export const predictiveSearchHandlers = {
  get: createShopifyRouteHandler(
    predictiveSearch.get.pathname,
    predictiveSearch.get.method,
    async (context: SearchContext) => {
      const [predicted, searched] = await Promise.all([
        predictiveSearch.get(context),
        fetchFullSearchProducts(context).catch(() => []),
      ]);
      if (predicted.type !== "json" || searched.length === 0) return predicted;
      const { items } = predicted.data;
      const products = mergePredictiveProducts(
        searched,
        items.products,
        predictiveSearchLimit(
          new URL(context.request.url).searchParams.get("limit"),
          PREDICTIVE_SEARCH_LIMIT,
        ),
      );
      return {
        ...predicted,
        data: {
          ...predicted.data,
          items: { ...items, products },
          total: predicted.data.total - items.products.length + products.length,
        },
      };
    },
  ),
};
