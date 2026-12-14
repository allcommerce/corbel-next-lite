import type { ComponentProps } from "react";

import { Link } from "@/components/ui/link";

export interface MenuLinkProps extends Omit<ComponentProps<"a">, "href"> {
  url: string;
}

export function MenuLink({ children, url, ...props }: MenuLinkProps) {
  if (url.startsWith("http")) {
    return (
      <a {...props} href={url} rel="noopener noreferrer" target="_blank">
        {children}
      </a>
    );
  }
  return (
    <Link {...props} href={url}>
      {children}
    </Link>
  );
}
