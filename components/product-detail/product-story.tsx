import Image from "next/image";

import { Container } from "@/components/ui/container";
import { Link } from "@/components/ui/link";
import { getProductStory } from "@/lib/product/server";

// Liquid paints the band in its scheme's stone tint, and the product section's bottom padding with it, so the band
// meets the footer: 40px × the section padding scale (0.5, 0.75 from 750px, 1 from 990px).
const STORY_SECTION_CLASS =
  "bg-stone pt-12 pb-[calc(3rem+20px)] text-foreground min-[641px]:pt-24 min-[641px]:pb-[calc(6rem+20px)] min-[750px]:pb-[calc(6rem+30px)] min-[990px]:pb-[calc(6rem+40px)]";

/** Liquid's story grid: one column with 32px under 1025px, then two with 64px, the text centred on the image. */
const STORY_GRID_CLASS = "grid items-center gap-8 min-[1025px]:grid-cols-2 min-[1025px]:gap-16";

const STORY_MEDIA_CLASS = "relative aspect-4/5 overflow-hidden rounded-media bg-muted";

const STORY_CONTENT_CLASS = "grid justify-items-start gap-8 min-[1025px]:max-w-120";

/** The story band every product page shares, as Liquid's product section renders it under related products. */
export async function ProductStory({ handle }: { handle: string }) {
  const story = await getProductStory({ handle });
  if (!story) return null;
  return (
    <section
      aria-label={story.heading || undefined}
      className={STORY_SECTION_CLASS}
      data-scheme={story.scheme}
      data-slot="product-story"
    >
      <Container className={STORY_GRID_CLASS}>
        {story.image ? (
          <div className={STORY_MEDIA_CLASS}>
            <Image
              alt={story.image.altText}
              className="object-cover"
              fill
              loading="lazy"
              sizes="100vw"
              src={story.image.url}
            />
          </div>
        ) : null}
        <div className={STORY_CONTENT_CLASS}>
          <div className="grid justify-items-start gap-6">
            {story.eyebrow || story.heading ? (
              <div className="grid justify-items-start gap-4">
                {story.eyebrow ? (
                  <p className="text-xs font-medium tracking-[0.1em] text-muted-foreground uppercase">
                    {story.eyebrow}
                  </p>
                ) : null}
                {story.heading ? (
                  <h2 className="font-heading text-[clamp(1.5rem,2.4vw,2rem)] leading-[1.12] font-normal text-balance">
                    {story.heading}
                  </h2>
                ) : null}
              </div>
            ) : null}
            {story.paragraphs.length > 0 ? (
              <div className="text-sm leading-[1.7] text-pretty text-muted-foreground">
                {story.paragraphs.map((paragraph) => (
                  <p key={paragraph} className="whitespace-pre-line">
                    {paragraph}
                  </p>
                ))}
              </div>
            ) : null}
          </div>
          {story.link ? (
            <Link
              className="inline-flex min-h-11 items-center text-sm font-medium tracking-[0.06em] uppercase underline decoration-1 underline-offset-[3px] transition-colors hover:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
              href={story.link.href}
            >
              {story.link.label}
            </Link>
          ) : null}
        </div>
      </Container>
    </section>
  );
}

/** The band before the story lands: its padding, and the 4:5 image that sets its height from 1025px. */
export function ProductStorySkeleton() {
  return (
    <section aria-busy="true" aria-hidden="true" className={STORY_SECTION_CLASS}>
      <Container className={STORY_GRID_CLASS}>
        <div className={STORY_MEDIA_CLASS} />
      </Container>
    </section>
  );
}
