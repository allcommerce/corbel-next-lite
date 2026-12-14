import type { MetadataRoute } from "next";

import { shopConfig } from "@/lib/config";

const TRANSACTIONAL_PATHS = [
  "/admin",
  "/api/",
  "/__shopify",
  "/checkout",
  "/buy/",
  "/cart",
  "/account",
  "/login",
  "/search",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        allow: "/",
        disallow: [...TRANSACTIONAL_PATHS, "/collections/*?*sort=", "/collections/*?*filter."],
        userAgent: "*",
      },
      {
        allow: "/",
        disallow: TRANSACTIONAL_PATHS,
        userAgent: ["AdsBot-Google", "AdsBot-Google-Mobile"],
      },
    ],
    sitemap: `${shopConfig.site.url}/sitemap.xml`,
  };
}
