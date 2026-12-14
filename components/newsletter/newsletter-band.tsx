import { NewsletterForm } from "@/components/newsletter/newsletter-form";
import { GAP_8, SECTION_HEADING } from "@/components/sections/section-styles";
import { Container } from "@/components/ui/container";

interface NewsletterBandProps {
  buttonLabel: string;
  disclaimer?: string;
  heading: string;
  /** The heading's id, for the enclosing section's `aria-labelledby`. */
  id: string;
  text?: string;
}

/** Liquid's centred newsletter section: heading, intro and form in one 640px column. */
export function NewsletterBand({
  buttonLabel,
  disclaimer,
  heading,
  id,
  text,
}: NewsletterBandProps) {
  return (
    <Container>
      <div className="mx-auto grid max-w-160 gap-8 text-center min-[641px]:gap-16">
        <div className={`grid ${GAP_8}`}>
          <h2 className={SECTION_HEADING} id={id}>
            {heading}
          </h2>
          {text ? <p className="leading-[1.65] text-pretty text-muted-strong">{text}</p> : null}
        </div>
        <div className="grid gap-7">
          <NewsletterForm buttonLabel={buttonLabel} variant="section" />
          {disclaimer ? <p className="text-xs text-muted-strong">{disclaimer}</p> : null}
        </div>
      </div>
    </Container>
  );
}
