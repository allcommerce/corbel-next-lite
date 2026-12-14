import type { ComponentType } from "react";

import type { PageSection } from "@/lib/sections/types";

import { BlogPosts } from "./blog-posts";
import { CollectionGrid } from "./collection-grid";
import { EditorialCollage } from "./editorial-collage";
import { FeaturedCollection } from "./featured-collection";
import { HeroSlideshow } from "./hero-slideshow";
import { Hotspot } from "./hotspot";
import { ImageWithText } from "./image-with-text";
import { RichText } from "./rich-text";
import { TrustStrip } from "./trust-strip";

type SectionComponents = {
  [Type in PageSection["type"]]: ComponentType<{ section: Extract<PageSection, { type: Type }> }>;
};

// Adding a section type to `PageSection` fails the build until it has a component here.
const SECTION_COMPONENTS: SectionComponents = {
  "blog-posts": BlogPosts,
  "collection-grid": CollectionGrid,
  "editorial-collage": EditorialCollage,
  "featured-collection": FeaturedCollection,
  hero: HeroSlideshow,
  hotspot: Hotspot,
  "image-with-text": ImageWithText,
  "rich-text": RichText,
  "trust-strip": TrustStrip,
};

// Sections carry their own padding and background, so they stack with no gap between them.
export function RenderSections({ sections }: { sections: PageSection[] }) {
  return (
    <div className="grid">
      {sections.map((section) => {
        const Component = SECTION_COMPONENTS[section.type] as ComponentType<{
          section: PageSection;
        }>;
        return <Component key={section.id} section={section} />;
      })}
    </div>
  );
}
