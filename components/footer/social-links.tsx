import { BrandGlyph } from "@/components/ui/brand-glyph";
import type { SocialLink, SocialPlatform } from "@/lib/config/types";

const PLATFORM_LABELS: Record<SocialPlatform, string> = {
  facebook: "Facebook",
  github: "GitHub",
  instagram: "Instagram",
  linkedin: "LinkedIn",
  pinterest: "Pinterest",
  tiktok: "TikTok",
  x: "X",
  youtube: "YouTube",
};

export function SocialLinks({ links }: { links: readonly SocialLink[] }) {
  return (
    <ul aria-label="Follow us" className="flex flex-wrap items-center gap-3">
      {links.map((link) => (
        <li key={link.platform}>
          <a
            aria-label={PLATFORM_LABELS[link.platform]}
            className="flex size-11 cursor-pointer items-center justify-center rounded-full border border-foreground/15 text-foreground opacity-60 transition-[opacity,border-color] hover:border-foreground/40 hover:opacity-100 focus-visible:opacity-100"
            href={link.url}
            rel="noopener noreferrer"
            target="_blank"
          >
            <BrandGlyph className="size-[calc(2.75rem*0.45)]" name={link.platform} />
          </a>
        </li>
      ))}
    </ul>
  );
}
