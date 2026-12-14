import { cn } from "cn";
import type { CSSProperties, ReactNode } from "react";

import { Container } from "@/components/ui/container";
import { Link } from "@/components/ui/link";
import type { SectionButton, SectionFrame as SectionFrameData } from "@/lib/sections/types";

import { EYEBROW, GAP_3, GAP_5, SECTION_HEADING } from "./section-styles";

interface SectionFrameProps {
  action?: SectionButton | null;
  children: ReactNode;
  className?: string;
  frame: SectionFrameData;
  /** `data-slot` on the section, for sibling-aware styles. */
  slot?: string;
}

/** Colour scheme, vertical padding, and the eyebrow / heading / subheading header every section shares. */
export function SectionFrame({ action, children, className, frame, slot }: SectionFrameProps) {
  const hasHeader = Boolean(frame.eyebrow || frame.heading || frame.subheading);

  return (
    <section
      className={cn("section-padding", "bg-background text-foreground", className)}
      data-scheme={frame.scheme}
      data-slot={slot}
      style={
        {
          "--section-pb": `${frame.paddingBottom}px`,
          "--section-pt": `${frame.paddingTop}px`,
        } as CSSProperties
      }
    >
      <Container className="grid grid-cols-1 gap-8 min-[641px]:gap-16" data-reveal>
        {(hasHeader || action) && (
          <div
            className={cn(
              "flex flex-wrap items-end justify-between gap-x-10 gap-y-4 data-[align=center]:flex-col data-[align=center]:items-center data-[align=center]:text-center",
            )}
            data-align={frame.headerAlignment}
          >
            {hasHeader && (
              <div
                className={cn(
                  "grid max-w-full justify-items-start in-data-[align=center]:justify-items-center",
                  GAP_3,
                )}
              >
                {frame.eyebrow && (
                  <p
                    className={cn(
                      EYEBROW,
                      "text-muted-foreground [text-box:trim-start_cap_alphabetic]",
                    )}
                  >
                    {frame.eyebrow}
                  </p>
                )}
                {(frame.heading || frame.subheading) && (
                  <div
                    className={cn(
                      "grid justify-items-start in-data-[align=center]:justify-items-center",
                      GAP_5,
                    )}
                  >
                    {frame.heading && (
                      <h2
                        className={cn(SECTION_HEADING, "last:[text-box:trim-end_cap_alphabetic]")}
                      >
                        {frame.heading}
                      </h2>
                    )}
                    {frame.subheading && (
                      <p className="max-w-140 text-base leading-[1.6] text-pretty text-muted-foreground [text-box:trim-end_cap_alphabetic] min-[750px]:text-lg">
                        {frame.subheading}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
            {action && (
              <Link
                className="text-sm font-medium tracking-[0.06em] uppercase underline decoration-border underline-offset-8 transition-colors hover:decoration-foreground"
                href={action.href}
              >
                {action.label}
              </Link>
            )}
          </div>
        )}
        <div className="grid grid-cols-1 gap-10">{children}</div>
      </Container>
    </section>
  );
}
