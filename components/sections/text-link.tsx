import { Link } from "@/components/ui/link";
import type { SectionButton } from "@/lib/sections/types";

const UNDERLINE =
  "underline decoration-muted-foreground decoration-1 underline-offset-3 transition-[text-decoration-color] group-hover:decoration-current group-focus-visible:decoration-current";

interface TextLinkProps {
  link: SectionButton;
}

/** Liquid's `btn--text`: button lettering, a muted 1px underline 3px under the text that inks on hover, and a trailing arrow. */
export function TextLink({ link }: TextLinkProps) {
  return (
    <Link
      className="group inline-flex min-h-11 items-center gap-2 text-xs font-medium button-type"
      href={link.href}
    >
      <span className={UNDERLINE}>{link.label}</span>
      <svg
        aria-hidden="true"
        className="size-4 shrink-0 -translate-y-[0.08em] transition-transform group-hover:translate-x-1 group-focus-visible:translate-x-1 motion-reduce:transition-none rtl:-scale-x-100 rtl:group-hover:-translate-x-1 rtl:group-focus-visible:-translate-x-1"
        fill="none"
        focusable="false"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.25}
        viewBox="0 0 24 24"
      >
        <path d="M3 12h18" vectorEffect="non-scaling-stroke" />
        <path d="m15 6 6 6-6 6" vectorEffect="non-scaling-stroke" />
      </svg>
    </Link>
  );
}
