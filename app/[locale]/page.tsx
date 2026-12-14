import type { Metadata } from "next";

import { RenderSections } from "@/components/sections/render-sections";
import { Page } from "@/components/ui/page";
import { shopConfig } from "@/lib/config";
import { getRouteCommerceLocale } from "@/lib/params/server";
import { getSectionPage } from "@/lib/sections/server";
import { buildAlternates, buildOpenGraph } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const title = "Home";
  const description = "Explore featured products, curated collections, and seasonal campaigns.";
  return {
    // Liquid's home page_title is the shop name alone.
    title: { absolute: shopConfig.site.name },
    description,
    alternates: buildAlternates({ pathname: "/" }),
    openGraph: buildOpenGraph({
      title,
      description,
      url: "/",
      type: "website",
    }),
  };
}

async function HomeSections() {
  const page = await getSectionPage({ handle: "home", locale: await getRouteCommerceLocale() });
  return page ? <RenderSections sections={page.sections} /> : null;
}

export default function HomePage() {
  return (
    <Page className="py-0">
      <HomeSections />
    </Page>
  );
}
