import { cn } from "cn";
import { ChevronRight } from "lucide-react";

import { Link } from "@/components/ui/link";

interface BreadcrumbsProps {
  /** The last item is the current page and carries no link. */
  items: { href: string; label: string }[];
}

// Each crumb's box is its cap height (DM Sans 0.7em without the cap unit), so the row hugs the words; the link's ::after keeps a 44px-tall target.
const LABEL_CLASS =
  "[text-box:trim-both_cap_alphabetic] not-supports-[text-box:trim-both_cap_alphabetic]:leading-[1cap] not-supports-[height:1cap]:leading-[0.7em]";

export function Breadcrumbs({ items }: BreadcrumbsProps) {
  return (
    // contain: inline-size, so the one-line trail scrolls in the column instead of widening a grid or flex parent to its length.
    <nav aria-label="Breadcrumb" className="pt-6 text-xs [contain:inline-size]">
      {/* One line, as Liquid's trail: the crumbs pad their text inside the target and the list hangs that padding into the gutter; it scrolls rather than wraps, padded by the targets' 16px reach (taken back by the margin) so overflow does not clip them. */}
      <ol className="-mx-2 -my-4 flex items-center overflow-x-auto overflow-y-hidden py-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {items.map((item, index) =>
          index === items.length - 1 ? (
            <li
              aria-current="page"
              className="inline-flex min-w-0 px-2 font-medium text-foreground"
              key={`${item.href}-${index}`}
            >
              {/* The current page gives way to the links before it: a long title ends in an ellipsis at the column edge. The cap-trimmed box clips, so 0.3em of padding (taken back by the margin) keeps descenders whole. */}
              <span className={cn(LABEL_CLASS, "-my-[0.3em] min-w-0 truncate py-[0.3em]")}>
                {item.label}
              </span>
            </li>
          ) : (
            <li
              className="inline-flex shrink-0 items-center whitespace-nowrap"
              key={`${item.href}-${index}`}
            >
              <Link
                className="relative inline-flex min-w-11 items-center px-2 text-muted-foreground transition-colors after:absolute after:inset-x-0 after:-inset-y-4 hover:text-foreground motion-reduce:transition-none"
                href={item.href}
              >
                <span className={LABEL_CLASS}>{item.label}</span>
              </Link>
              {/* A 1cap box like the crumbs: the taller chevron overflows it centred, adding no height. */}
              <span
                aria-hidden="true"
                className="inline-flex h-[1cap] shrink-0 items-center not-supports-[height:1cap]:h-[0.7em]"
              >
                <ChevronRight className="size-3 text-muted-foreground rtl:-scale-x-100" />
              </span>
            </li>
          ),
        )}
      </ol>
    </nav>
  );
}
