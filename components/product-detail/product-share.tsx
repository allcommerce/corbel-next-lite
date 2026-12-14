"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { BrandGlyph } from "@/components/ui/brand-glyph";
import type { ProductShareLink } from "@/lib/product/types";

const ICON_CLASS = "size-3.75 shrink-0";
const ITEM_CLASS =
  "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-border px-3 py-2 text-xxs font-medium tracking-[0.02em] text-muted-foreground transition-colors hover:border-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ring sm:px-4 sm:text-xs";

function NetworkIcon({ network }: { network: ProductShareLink["network"] }) {
  return <BrandGlyph className={ICON_CLASS} name={network} />;
}

/** Liquid's product share block: bordered buttons for each network, Copy Link before Email. */
export function ProductShare({ links, url }: { links: ProductShareLink[]; url: string }) {
  const [status, setStatus] = useState<"copied" | "failed" | null>(null);
  const resetTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(resetTimer.current), []);
  const announce = (next: "copied" | "failed") => {
    window.clearTimeout(resetTimer.current);
    setStatus(next);
    resetTimer.current = window.setTimeout(() => setStatus(null), 2000);
  };
  const email = links.find((link) => link.network === "email");
  const networks = links.filter((link) => link.network !== "email");
  return (
    <div data-slot="product-share">
      <ul aria-label="Share" className="flex flex-wrap gap-2 sm:gap-3">
        {networks.map((link) => (
          <li key={link.network}>
            <a className={ITEM_CLASS} href={link.href} rel="noopener noreferrer" target="_blank">
              <NetworkIcon network={link.network} />
              {link.label}
            </a>
          </li>
        ))}
        <li>
          <button
            className={ITEM_CLASS}
            onClick={async () => {
              // Success is only reported after a real write; insecure origins and denied permission fail.
              try {
                if (!navigator.clipboard) throw new Error("Clipboard API unavailable");
                await navigator.clipboard.writeText(url);
                announce("copied");
              } catch {
                announce("failed");
              }
            }}
            type="button"
          >
            {status === "copied" ? (
              <Check aria-hidden className={ICON_CLASS} />
            ) : (
              <Copy aria-hidden className={ICON_CLASS} />
            )}
            Copy Link
          </button>
        </li>
        {email && (
          <li>
            <a className={ITEM_CLASS} href={email.href}>
              <NetworkIcon network="email" />
              {email.label}
            </a>
          </li>
        )}
      </ul>
      <span aria-live="polite" className="sr-only">
        {status === "copied" ? "Link copied" : status === "failed" ? "Could not copy the link" : ""}
      </span>
    </div>
  );
}
