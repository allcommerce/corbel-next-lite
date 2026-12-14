import { describe, expect, it } from "vitest";

import { HTML_LIMITED_BOTS } from "@/lib/seo/html-limited-bots";

const LIGHTHOUSE_UA =
  "Mozilla/5.0 (Linux; Android 11; moto g power (2022)) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/146.0.0.0 Mobile Safari/537.36 Chrome-Lighthouse";

describe("HTML_LIMITED_BOTS", () => {
  it("lets Lighthouse get the streamed page", () => {
    expect(HTML_LIMITED_BOTS.test(LIGHTHOUSE_UA)).toBe(false);
  });

  it("keeps blocking metadata for crawlers that read only the head", () => {
    for (const ua of [
      "AdsBot-Google",
      "Google-InspectionTool",
      "Bingbot/2.0",
      "Twitterbot/1.0",
      "facebookexternalhit/1.1",
    ]) {
      expect(HTML_LIMITED_BOTS.test(ua)).toBe(true);
    }
  });
});

describe("HTML_LIMITED_BOTS source", () => {
  it("is Next's list minus exactly one entry", async () => {
    const { HTML_LIMITED_BOT_UA_RE } = await import("next/dist/shared/lib/router/utils/html-bots");
    expect(HTML_LIMITED_BOTS.source.split("|")).toHaveLength(
      HTML_LIMITED_BOT_UA_RE.source.split("|").length - 1,
    );
    expect(HTML_LIMITED_BOTS.flags).toBe(HTML_LIMITED_BOT_UA_RE.flags);
  });
});
