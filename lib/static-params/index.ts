// Cache Components needs one static param per dynamic route even when Shopify has no content; routes 404 on it.
export const PLACEHOLDER_HANDLE = "__placeholder__";

/** Handles prerendered per content route (pages, blogs, articles): their content ships in the HTML, about 1.2 s faster lab LCP on mobile. Product and collection routes keep one: their dynamic search params gain nothing. */
export const PRERENDER_LIMIT = 50;
