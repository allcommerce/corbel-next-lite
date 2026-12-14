import {
  Cormorant,
  DM_Sans,
  DM_Serif_Display,
  Lora,
  Manrope,
  Playfair_Display,
  Source_Sans_3,
} from "next/font/google";

import type { ThemePreset } from "@/lib/config/types";

// next/font options must be literals, so only Corbel's faces preload; other presets swap in with metric-matched fallbacks.
// Heading faces load their real italic, as Liquid's theme does: a synthesised slant sets quotes wider.
const cormorant = Cormorant({
  subsets: ["latin"],
  variable: "--font-corbel-heading",
  weight: ["400", "500"],
  style: ["normal", "italic"],
});
const dmSans = DM_Sans({ subsets: ["latin"], variable: "--font-corbel-body" });
const playfair = Playfair_Display({
  preload: false,
  subsets: ["latin"],
  variable: "--font-corbel-heading",
  weight: ["400", "500"],
  style: ["normal", "italic"],
});
const sourceSans = Source_Sans_3({
  preload: false,
  subsets: ["latin"],
  variable: "--font-corbel-body",
});
const lora = Lora({
  preload: false,
  subsets: ["latin"],
  variable: "--font-corbel-heading",
  weight: ["400", "500"],
  style: ["normal", "italic"],
});
const dmSansNeroli = DM_Sans({
  preload: false,
  subsets: ["latin"],
  variable: "--font-corbel-body",
});
const dmSerif = DM_Serif_Display({
  preload: false,
  subsets: ["latin"],
  variable: "--font-corbel-heading",
  weight: "400",
  style: ["normal", "italic"],
});
const manrope = Manrope({ preload: false, subsets: ["latin"], variable: "--font-corbel-body" });

/** Font variable classes for each preset's heading and body faces. */
export const PRESET_FONT_CLASSES: Record<ThemePreset, string> = {
  bisque: `${playfair.variable} ${sourceSans.variable}`,
  corbel: `${cormorant.variable} ${dmSans.variable}`,
  neroli: `${lora.variable} ${dmSansNeroli.variable}`,
  savile: `${dmSerif.variable} ${manrope.variable}`,
};
