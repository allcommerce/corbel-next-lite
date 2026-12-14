import { HTML_LIMITED_BOT_UA_RE } from "next/dist/shared/lib/router/utils/html-bots";

const NEXT_BOTS = HTML_LIMITED_BOT_UA_RE.source.split("|");
const BOTS = NEXT_BOTS.filter((bot) => bot !== "Chrome-Lighthouse");
// Fails the build instead of silently keeping Lighthouse blocked if a Next upgrade reshapes the list.
if (BOTS.length !== NEXT_BOTS.length - 1) {
  throw new Error("Chrome-Lighthouse is no longer a plain entry in Next's htmlLimitedBots list.");
}

/**
 * Next.js's blocking-metadata bot list without Chrome-Lighthouse. Lighthouse and PageSpeed Insights run
 * a real Chrome, so they get the prerendered, streamed page shoppers get instead of a blocking render.
 */
export const HTML_LIMITED_BOTS = new RegExp(BOTS.join("|"), HTML_LIMITED_BOT_UA_RE.flags);
