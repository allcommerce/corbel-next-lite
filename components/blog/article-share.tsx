"use client";

import { cn } from "cn";
import { Check, Copy } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { BrandGlyph } from "@/components/ui/brand-glyph";
import type { ShareLink } from "@/lib/blog";

const ICON_CLASS = "size-4";

function NetworkIcon({ network }: { network: ShareLink["network"] }) {
  return <BrandGlyph className={ICON_CLASS} name={network} />;
}

const BUTTON_CLASS =
  "inline-flex size-10 cursor-pointer items-center justify-center rounded-full border border-border text-foreground transition-colors hover:border-foreground hover:bg-foreground hover:text-background focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ring";

function ShareAnchor({ link }: { link: ShareLink }) {
  return (
    <li>
      <a
        aria-label={link.label}
        className={BUTTON_CLASS}
        href={link.href}
        rel="noopener noreferrer"
        target={link.network === "email" ? undefined : "_blank"}
      >
        <NetworkIcon network={link.network} />
      </a>
    </li>
  );
}

/** Liquid's inline share row: X, Facebook, Pinterest, copy link, email, between two rules. */
export function ArticleShare({ links, url }: { links: ShareLink[]; url: string }) {
  const [status, setStatus] = useState<"copied" | "failed" | null>(null);
  const resetTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(resetTimer.current), [resetTimer]);
  const copied = status === "copied";
  const announce = (next: "copied" | "failed") => {
    window.clearTimeout(resetTimer.current);
    setStatus(next);
    resetTimer.current = window.setTimeout(() => setStatus(null), 2000);
  };
  return (
    <div className="flex flex-wrap items-center gap-4 border-y border-border py-5">
      <span className="pe-2 text-xs font-medium tracking-[0.08em] text-muted-foreground uppercase">
        Share
      </span>
      <ul className="flex flex-wrap gap-4">
        {links
          .filter((link) => link.network !== "email")
          .map((link) => (
            <ShareAnchor key={link.network} link={link} />
          ))}
        <li>
          <button
            aria-label={copied ? "Link copied" : "Copy link"}
            className={cn(
              BUTTON_CLASS,
              copied && "border-foreground bg-foreground text-background",
            )}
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
            {copied ? (
              <Check aria-hidden className={ICON_CLASS} />
            ) : (
              <Copy aria-hidden className={ICON_CLASS} />
            )}
          </button>
        </li>
        {links
          .filter((link) => link.network === "email")
          .map((link) => (
            <ShareAnchor key={link.network} link={link} />
          ))}
      </ul>
      <span aria-live="polite" className="sr-only">
        {copied ? "Link copied" : status === "failed" ? "Could not copy the link" : ""}
      </span>
    </div>
  );
}
