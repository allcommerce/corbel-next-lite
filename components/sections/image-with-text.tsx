import { cn } from "cn";
import Image from "next/image";
import type { CSSProperties } from "react";

import { ImagePlaceholder } from "@/components/ui/image-placeholder";
import { Link } from "@/components/ui/link";
import type { ImageWithTextSection } from "@/lib/sections/types";

import { SectionCopy } from "./section-copy";
import { SectionFrame } from "./section-frame";
import {
  BASE_HEADING_LEADING,
  EYEBROW,
  GAP_4,
  GAP_5,
  GAP_6,
  GAP_8,
  MEDIA_RADIUS,
  SECTION_HEADING,
} from "./section-styles";
import { TextLink } from "./text-link";

// Liquid's columns from 1025px, image column named first; `right` lists the text column first.
const COLUMNS = {
  equal: { left: "min-[1025px]:grid-cols-2", right: "min-[1025px]:grid-cols-2" },
  narrow: { left: "min-[1025px]:grid-cols-[2fr_3fr]", right: "min-[1025px]:grid-cols-[3fr_2fr]" },
  wide: {
    left: "min-[1025px]:grid-cols-[7fr_minmax(360px,5fr)]",
    right: "min-[1025px]:grid-cols-[minmax(360px,5fr)_7fr]",
  },
} as const;

export function ImageWithText({ section }: { section: ImageWithTextSection }) {
  const copy = { ...section, eyebrow: "", heading: "", subheading: "" };
  const ratio =
    section.image && section.image.width > 0 && section.image.height > 0
      ? section.image.width / section.image.height
      : undefined;
  const isRight = section.imagePosition === "right";
  // The about-story block, at 4:5 or 1:1.
  const isPortrait = section.imageRatio !== "landscape";

  return (
    // Liquid's about story is one section: consecutive portrait rows sit 48px apart at every width.
    <SectionFrame
      className={cn(
        isPortrait
          ? "[&:has(+[data-slot=story-row])]:pb-0 [[data-slot=story-row]+&]:pt-12"
          : "bg-stone",
      )}
      frame={copy}
      slot={isPortrait ? "story-row" : undefined}
    >
      <div
        className={cn(
          "grid grid-cols-1",
          isPortrait
            ? "items-center gap-6 min-[750px]:grid-cols-2 min-[750px]:gap-10"
            : ["min-[1025px]:min-h-140", COLUMNS[section.imageWidth][section.imagePosition]],
        )}
        data-ratio={section.imageRatio}
      >
        {/* Landscape: phones crop to 300px, tablets show the whole photo, desktops frame it at 4:3. */}
        <div
          className={cn(
            "relative overflow-hidden bg-card",
            isPortrait
              ? [
                  section.imageRatio === "square" ? "aspect-square" : "aspect-4/5",
                  isRight && "min-[750px]:order-2",
                ]
              : [
                  "h-75 min-[641px]:h-auto min-[641px]:min-h-90 min-[641px]:aspect-(--image-ratio,4/3) min-[1025px]:aspect-4/3 min-[1025px]:max-h-[min(80vh,760px)] min-[1025px]:min-h-0 min-[1025px]:self-center",
                  isRight && "min-[1025px]:order-2",
                ],
            MEDIA_RADIUS,
          )}
          style={!isPortrait && ratio ? ({ "--image-ratio": ratio } as CSSProperties) : undefined}
        >
          {section.image ? (
            <Image
              alt={section.image.altText}
              className="object-cover"
              fill
              loading="lazy"
              sizes="100vw"
              src={section.image.url}
            />
          ) : (
            <ImagePlaceholder className="size-full bg-card" />
          )}
        </div>
        <div
          className={cn(
            "grid content-center justify-items-start",
            isPortrait
              ? ["max-w-[32rem]", isRight && "min-[750px]:order-1"]
              : [
                  "pt-6 min-[641px]:pt-10 min-[1025px]:max-w-130 min-[1025px]:p-[clamp(2rem,4vw,4rem)]",
                  isRight && "min-[1025px]:order-1 min-[1025px]:ms-auto",
                ],
            GAP_8,
          )}
        >
          {/* Liquid's about story: --stack-gap-4 from the heading to the copy; image-with-text keeps --stack-gap-6. */}
          {(section.eyebrow || section.heading || section.text) && (
            <div className={cn("grid", isPortrait ? GAP_4 : GAP_6)}>
              {(section.eyebrow || section.heading) && (
                <div className={cn("grid", GAP_5)}>
                  {section.eyebrow && (
                    <p className={cn(EYEBROW, "text-muted-foreground")}>{section.eyebrow}</p>
                  )}
                  {section.heading && (
                    <h2 className={cn(SECTION_HEADING, isPortrait && BASE_HEADING_LEADING)}>
                      {section.heading}
                    </h2>
                  )}
                </div>
              )}
              {section.text && (
                <SectionCopy
                  className={cn(
                    "text-base text-pretty text-muted-foreground",
                    // Liquid's about-story copy runs at body + 0.15, the image-with-text section's at body + 0.1.
                    isPortrait ? "leading-[1.75]" : "leading-[1.7]",
                  )}
                  copy={section.text}
                  tone={isPortrait ? "rte" : "inherit"}
                />
              )}
            </div>
          )}
          {section.button &&
            (section.buttonStyle === "link" ? (
              <TextLink link={section.button} />
            ) : (
              <Link
                className="inline-flex h-12 items-center rounded-lg border border-foreground px-8 text-sm font-medium button-type transition-colors hover:bg-foreground hover:text-background focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ring"
                href={section.button.href}
              >
                {section.button.label}
              </Link>
            ))}
        </div>
      </div>
    </SectionFrame>
  );
}
