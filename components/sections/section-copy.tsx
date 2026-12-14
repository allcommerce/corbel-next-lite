import { cn } from "cn";

import { Link } from "@/components/ui/link";
import { parseCopy } from "@/lib/content";

interface SectionCopyProps {
  className?: string;
  copy: string;
  /** `rte`: Liquid's rich text, accent links and 600 bold; `inherit`: image-with-text, links in the copy's colour, bolder. */
  tone?: "inherit" | "rte";
}

const LINK = {
  inherit:
    "underline decoration-muted-foreground decoration-1 underline-offset-3 transition-colors hover:decoration-current",
  rte: "text-brand underline decoration-1 underline-offset-3 transition-colors hover:text-foreground",
} as const;

const STRONG = { inherit: "font-bold", rte: "font-semibold text-foreground" } as const;

/** A section's paragraphs, with the bold leads and links Liquid's rich text settings carry. */
export function SectionCopy({ className, copy, tone = "rte" }: SectionCopyProps) {
  return (
    <div className={cn("grid gap-4", className)}>
      {parseCopy(copy).map((segments, index) => (
        <p key={index}>
          {segments.map((segment, at) => {
            if (segment.kind === "strong") {
              return (
                <strong className={STRONG[tone]} key={at}>
                  {segment.text}
                </strong>
              );
            }
            if (segment.kind === "link") {
              return segment.href.startsWith("/") ? (
                <Link className={LINK[tone]} href={segment.href} key={at}>
                  {segment.text}
                </Link>
              ) : (
                <a className={LINK[tone]} href={segment.href} key={at}>
                  {segment.text}
                </a>
              );
            }
            return segment.text;
          })}
        </p>
      ))}
    </div>
  );
}
