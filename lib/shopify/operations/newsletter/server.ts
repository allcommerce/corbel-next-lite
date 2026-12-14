import { adminRequest, readAdminField } from "@/lib/shopify/admin/server";

const FIND_CUSTOMER = `#graphql
  query findCustomer($query: String!) {
    customers(first: 1, query: $query) { nodes { id } }
  }
`;

const CREATE_CUSTOMER = `#graphql
  mutation subscribe($input: CustomerInput!) {
    customerCreate(input: $input) { userErrors { field message } }
  }
`;

/**
 * Creates a customer subscribed to email marketing, the way Shopify's own newsletter form does.
 * An email that already belongs to a customer is left untouched: the request is unauthenticated, so it
 * must never re-subscribe someone who opted out. The caller reports success either way, which also keeps
 * the form from revealing which emails have accounts.
 */
export async function subscribeToNewsletter(email: string): Promise<void> {
  const found = await adminRequest(
    FIND_CUSTOMER,
    { query: `email:${JSON.stringify(email)}` },
    "findCustomer",
  );
  const existing = readAdminField(found, ["customers", "nodes"]);
  if (!Array.isArray(existing)) throw new Error("Shopify Admin findCustomer: unexpected response.");
  if (existing.length > 0) return;

  const created = await adminRequest(
    CREATE_CUSTOMER,
    {
      input: {
        email,
        emailMarketingConsent: {
          marketingOptInLevel: "SINGLE_OPT_IN",
          marketingState: "SUBSCRIBED",
        },
        tags: ["newsletter"],
      },
    },
    "customerCreate",
  );
  const userErrors = readAdminField(created, ["customerCreate", "userErrors"]);
  if (!Array.isArray(userErrors))
    throw new Error("Shopify Admin customerCreate: unexpected response.");
  if (userErrors.length > 0) {
    const message = readAdminField(userErrors[0], ["message"]);
    throw new Error(typeof message === "string" ? message : "Shopify rejected the sign-up.");
  }
}
