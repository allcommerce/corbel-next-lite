import type { StorefrontClient } from "@shopify/hydrogen";

const MEMO_LIMIT = 500;
const MEMO_TTL_MS = 60_000;

export type StorefrontGraphql = Pick<StorefrontClient, "graphql">;

/** The handle a document request names through `path`; RSC and prefetch requests render the not-found UI on their own. */
export function documentHandle(request: Request, path: RegExp): string | null {
  if (request.method !== "GET" && request.method !== "HEAD") return null;
  if (request.headers.has("rsc") || request.headers.has("next-router-prefetch")) return null;
  const match = path.exec(new URL(request.url).pathname);
  if (!match) return null;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return null;
  }
}

interface MissingDocumentCheckOptions {
  /** Whether Shopify has the resource; null when the lookup failed. */
  exists: (handle: string, storefrontClient: StorefrontGraphql) => Promise<boolean | null>;
  path: RegExp;
  skip?: readonly string[];
}

/** True for a document request to a Shopify resource that does not exist; failed lookups count as existing. */
export function createMissingDocumentCheck({
  exists,
  path,
  skip = [],
}: MissingDocumentCheckOptions) {
  const memo = new Map<string, { exists: boolean; expiresAt: number }>();
  return async function isMissing(
    request: Request,
    storefrontClient: StorefrontGraphql,
    now = Date.now(),
  ): Promise<boolean> {
    const handle = documentHandle(request, path);
    if (!handle || skip.includes(handle)) return false;
    const cached = memo.get(handle);
    if (cached && cached.expiresAt > now) return !cached.exists;
    let found: boolean | null;
    try {
      found = await exists(handle, storefrontClient);
    } catch {
      return false;
    }
    if (found === null) return false;
    if (memo.size >= MEMO_LIMIT) {
      // Drop expired entries first; clear everything only if the map is still full of live ones.
      for (const [key, item] of memo) if (item.expiresAt <= now) memo.delete(key);
      if (memo.size >= MEMO_LIMIT) memo.clear();
    }
    memo.set(handle, { exists: found, expiresAt: now + MEMO_TTL_MS });
    return !found;
  };
}
