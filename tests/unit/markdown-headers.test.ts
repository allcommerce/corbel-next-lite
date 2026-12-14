import { describe, expect, it } from "vitest";

import { markdownHeaders } from "@/lib/markdown/representation";

describe("markdownHeaders", () => {
  it("varies on Accept and on the market cookie that selects prices", () => {
    const vary = markdownHeaders({ cacheControl: "public, max-age=60", pathname: "/products/x" })
      .get("Vary")
      ?.split(",")
      .map((value) => value.trim());
    expect(vary).toEqual(expect.arrayContaining(["Accept", "Cookie"]));
  });
});
