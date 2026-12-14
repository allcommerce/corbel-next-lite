const ADMIN_API_VERSION = process.env.SHOPIFY_API_VERSION ?? "2026-10";

// Client-credentials tokens last 24 hours; refresh a minute early so a request never carries an expired one.
const TOKEN_REFRESH_MARGIN_MS = 60_000;
const TOKEN_REQUEST_TIMEOUT_MS = 10_000;
let clientCredentialsToken: { expiresAt: number; value: string } | null = null;
// Concurrent sign-ups after a cold start share one exchange instead of each requesting a token.
let pendingToken: Promise<string> | null = null;

/** The Admin API backs features the Storefront API lacks, such as newsletter sign-up; unset, they stay hidden. */
export function isAdminApiConfigured(): boolean {
  const { SHOPIFY_ADMIN_ACCESS_TOKEN, SHOPIFY_ADMIN_CLIENT_ID, SHOPIFY_ADMIN_CLIENT_SECRET } =
    process.env;
  return Boolean(
    process.env.NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN &&
    (SHOPIFY_ADMIN_ACCESS_TOKEN || (SHOPIFY_ADMIN_CLIENT_ID && SHOPIFY_ADMIN_CLIENT_SECRET)),
  );
}

/** A static token if set, else one from a Dev Dashboard app's client credentials grant (same organization). */
async function adminAccessToken(domain: string): Promise<string | null> {
  const { SHOPIFY_ADMIN_ACCESS_TOKEN, SHOPIFY_ADMIN_CLIENT_ID, SHOPIFY_ADMIN_CLIENT_SECRET } =
    process.env;
  if (SHOPIFY_ADMIN_ACCESS_TOKEN) return SHOPIFY_ADMIN_ACCESS_TOKEN;
  if (!SHOPIFY_ADMIN_CLIENT_ID || !SHOPIFY_ADMIN_CLIENT_SECRET) return null;
  if (clientCredentialsToken && clientCredentialsToken.expiresAt > Date.now()) {
    return clientCredentialsToken.value;
  }
  pendingToken ??= requestClientCredentialsToken(
    domain,
    SHOPIFY_ADMIN_CLIENT_ID,
    SHOPIFY_ADMIN_CLIENT_SECRET,
  ).finally(() => {
    pendingToken = null;
  });
  return pendingToken;
}

async function requestClientCredentialsToken(
  domain: string,
  clientId: string,
  clientSecret: string,
): Promise<string> {
  const response = await fetch(`https://${domain}/admin/oauth/access_token`, {
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: "client_credentials",
    }),
    cache: "no-store",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    method: "POST",
    signal: AbortSignal.timeout(TOKEN_REQUEST_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`Shopify Admin token request failed: HTTP ${response.status}`);
  const body: unknown = await response.json();
  const value = readAdminField(body, ["access_token"]);
  const expiresIn = readAdminField(body, ["expires_in"]);
  if (typeof value !== "string" || typeof expiresIn !== "number") {
    throw new Error("Shopify Admin token request: unexpected response.");
  }
  clientCredentialsToken = {
    expiresAt: Date.now() + Math.max(expiresIn * 1000 - TOKEN_REFRESH_MARGIN_MS, 0),
    value,
  };
  return value;
}

/**
 * Returns `data` as unknown: the repo ships no Admin schema to type it from (AGENTS.md forbids snapshots and
 * hand-written response types), so callers check each field they read with `readAdminField`.
 */
export async function adminRequest(
  query: string,
  variables: Record<string, unknown>,
  operation: string,
): Promise<unknown> {
  const domain = process.env.NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN;
  const token = domain ? await adminAccessToken(domain) : null;
  if (!domain || !token)
    throw new Error(`Shopify Admin ${operation}: Admin API is not configured.`);

  const send = (accessToken: string) =>
    fetch(`https://${domain}/admin/api/${ADMIN_API_VERSION}/graphql.json`, {
      body: JSON.stringify({ query, variables }),
      cache: "no-store",
      headers: { "Content-Type": "application/json", "X-Shopify-Access-Token": accessToken },
      method: "POST",
    });
  let response = await send(token);
  // A revoked exchanged token is replaced once; a concurrent request may already have replaced it.
  if (response.status === 401 && token !== process.env.SHOPIFY_ADMIN_ACCESS_TOKEN) {
    if (clientCredentialsToken?.value === token) clientCredentialsToken = null;
    const fresh = await adminAccessToken(domain);
    if (fresh && fresh !== token) response = await send(fresh);
  }
  if (!response.ok) throw new Error(`Shopify Admin ${operation} failed: HTTP ${response.status}`);
  const body = (await response.json()) as { data?: unknown; errors?: Array<{ message: string }> };
  if (body.errors?.length || !body.data) {
    throw new Error(`Shopify Admin ${operation} failed: ${body.errors?.[0]?.message ?? "no data"}`);
  }
  return body.data;
}

/** Walks `path` through an Admin response, or undefined when a step is missing. */
export function readAdminField(data: unknown, path: readonly string[]): unknown {
  let value = data;
  for (const key of path) {
    if (typeof value !== "object" || value === null || !(key in value)) return undefined;
    value = (value as Record<string, unknown>)[key];
  }
  return value;
}
