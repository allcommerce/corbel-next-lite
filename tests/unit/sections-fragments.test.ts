import { describe, expect, it } from "vitest";

import {
  SECTION_CHILD_METAOBJECT_FRAGMENT,
  SECTION_PAGE_FRAGMENT,
} from "@/lib/shopify/fragments/sections";

function fragmentNames(document: unknown): string[] {
  return [...String(document).matchAll(/fragment (\w+) on/g)].map((match) => match[1]);
}

describe("section fragments", () => {
  it.each([
    ["SectionPage", SECTION_PAGE_FRAGMENT],
    ["SectionChildMetaobject", SECTION_CHILD_METAOBJECT_FRAGMENT],
  ])("%s declares each nested fragment once", (_name, document) => {
    const names = fragmentNames(document);
    expect(names.length).toBeGreaterThan(1);
    expect(new Set(names).size).toBe(names.length);
  });
});
