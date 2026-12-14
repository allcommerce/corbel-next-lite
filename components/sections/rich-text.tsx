import { cn } from "cn";
import type { CSSProperties, ReactNode } from "react";

import { Link } from "@/components/ui/link";
import type { RichTextSection } from "@/lib/sections/types";

import { SectionFrame } from "./section-frame";
import { EYEBROW, GAP_3, GAP_4, GAP_8, SECTION_HEADING } from "./section-styles";

// Bounded parts (RFC 5321 lengths) keep the split linear on long address-like text.
const EMAIL = /([\w.+-]{1,64}@[\w-]{1,63}(?:\.[\w-]{1,63}){1,8})/;

// Liquid's .rich-text__body a: the text colour over a secondary underline that takes the accent on hover.
const EMAIL_LINK_CLASS =
  "underline decoration-muted-foreground decoration-1 underline-offset-3 transition-[color,text-decoration-color] hover:text-brand hover:decoration-current";

/** The body is plain text in the store, so an address in it becomes a mailto link, as Liquid's rich text body writes it. */
export function linkEmails(paragraph: string): ReactNode[] {
  return paragraph.split(EMAIL).map((part, index) =>
    index % 2 === 1 ? (
      <a className={EMAIL_LINK_CLASS} href={`mailto:${part}`} key={part + index}>
        {part}
      </a>
    ) : (
      part
    ),
  );
}

export function RichText({ section }: { section: RichTextSection }) {
  // The frame's own header is left-aligned, so this section renders its heading inside the body column.
  return (
    <SectionFrame frame={{ ...section, eyebrow: "", heading: "", subheading: "" }}>
      <div
        className={cn(
          "mx-auto grid w-full justify-items-start data-[align=center]:justify-items-center data-[align=center]:text-center",
          section.contentWidth ? "min-[750px]:max-w-(--rich-text-width)" : "max-w-2xl",
          GAP_8,
        )}
        data-align={section.alignment}
        style={
          section.contentWidth
            ? ({ "--rich-text-width": `${section.contentWidth}%` } as CSSProperties)
            : undefined
        }
      >
        <div className={cn("grid justify-items-[inherit]", GAP_3)}>
          {section.eyebrow && (
            <p className={cn(EYEBROW, "text-muted-foreground")}>{section.eyebrow}</p>
          )}
          <div className={cn("grid justify-items-[inherit]", GAP_4)}>
            {section.heading && (
              <h2 className={cn(SECTION_HEADING, "text-balance")}>{section.heading}</h2>
            )}
            {section.subheading && (
              <p className="text-lg text-pretty text-muted-foreground">{section.subheading}</p>
            )}
            {section.paragraphs.length > 0 && (
              <div className="grid gap-4">
                {section.paragraphs.map((paragraph) => (
                  <p className="leading-[1.65] text-pretty" key={paragraph}>
                    {linkEmails(paragraph)}
                  </p>
                ))}
              </div>
            )}
          </div>
        </div>
        {section.button && (
          <Link
            className="inline-flex h-12 items-center rounded-lg bg-button px-8 text-sm leading-none font-medium text-button-foreground button-type transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:bg-button-hover focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ring"
            href={section.button.href}
          >
            {section.button.label}
          </Link>
        )}
      </div>
    </SectionFrame>
  );
}
