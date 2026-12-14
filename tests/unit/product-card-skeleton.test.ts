import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const read = (file: string) => readFileSync(join(process.cwd(), file), "utf8");
const placeholder = read("components/ui/image-placeholder.tsx");
const card = read("components/product-card/components.tsx");
const skeleton = card.slice(card.indexOf("function ProductCardSkeleton"));

describe("image placeholder", () => {
  it("follows the colour scheme instead of a fixed white", () => {
    expect(placeholder).not.toContain("bg-white");
    expect(placeholder).toContain("bg-muted");
  });
});

describe("product card skeleton", () => {
  it("is a muted block, not the image-less product placeholder", () => {
    expect(skeleton).not.toContain("ImagePlaceholder");
    expect(skeleton).not.toContain("bg-accent");
    expect(skeleton).toContain("aspect-3/4");
    expect(skeleton).toContain("bg-muted");
    expect(skeleton).toContain("motion-reduce:animate-none");
  });

  it("stands in for the vendor, title and price rows at their trimmed cap heights", () => {
    expect(skeleton).toContain('data-slot="product-card-content"');
    expect(skeleton.match(/<SkeletonLine /g)?.length).toBe(3);
    expect(skeleton).toContain("h-[0.7em]");
    expect(skeleton).toContain("gap-4 pt-5");
    expect(skeleton).toContain("rounded-media");
  });
});
