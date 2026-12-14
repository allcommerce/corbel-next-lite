import { cn } from "cn";
import type { ReactNode } from "react";

import { BreadcrumbSchema } from "@/components/schema/breadcrumb-schema";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { HOME_BREADCRUMB_LABEL } from "@/lib/content";

interface PageHeaderProps {
  /** The breadcrumb's last item when it differs from the heading. */
  breadcrumb?: string;
  /** Crumbs between Home and this page, such as the blog over an article. */
  parents?: Crumb[];
  className?: string;
  intro?: ReactNode;
  /** The current page's path, the breadcrumb's last item. */
  path: string;
  title: string;
}

/** Liquid's page header: breadcrumb (Home › page), the h1 and an optional intro, left-aligned on the container edge. */
export function PageHeader({
  breadcrumb,
  className,
  intro,
  parents,
  path,
  title,
}: PageHeaderProps) {
  return (
    <header className={cn("grid gap-6 pb-5 min-[750px]:pb-6 min-[990px]:pb-8", className)}>
      <PageBreadcrumbs parents={parents} path={path} title={breadcrumb ?? title} />
      <div className="grid gap-3">
        {/* The title's box starts on its cap line, so the gap above it is the ink gap under the breadcrumb. */}
        <h1 className="font-heading text-[clamp(2rem,4vw,3.25rem)] leading-[1.15] text-balance [text-box:trim-start_cap_alphabetic] not-supports-[text-box:trim-start_cap_alphabetic]:mt-[calc((1cap-1.15em)/2)]">
          {title}
        </h1>
        {intro ? (
          <div className="max-w-[72ch] text-pretty text-muted-foreground">{intro}</div>
        ) : null}
      </div>
    </header>
  );
}

interface Crumb {
  href: string;
  label: string;
}

interface PageBreadcrumbsProps {
  parents?: Crumb[];
  path: string;
  title: string;
}

/** Home › (parents ›) page, with its BreadcrumbList data. */
export function PageBreadcrumbs({ parents = [], path, title }: PageBreadcrumbsProps) {
  const items = [
    { href: "/", label: HOME_BREADCRUMB_LABEL },
    ...parents,
    { href: path, label: title },
  ];
  return (
    <>
      <BreadcrumbSchema items={items.map((item) => ({ name: item.label, path: item.href }))} />
      <Breadcrumbs items={items} />
    </>
  );
}
