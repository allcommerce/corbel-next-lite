import type { ColorMode } from "./types";

export interface ThemeColors {
  dark: string;
  light: string;
}

interface ThemeColorTag {
  removeAttribute(name: string): void;
  setAttribute(name: string, value: string): void;
}

// Each preset's base background (scheme-1); every preset's dark scheme-1 is #141312.
const PRESET_LIGHT_COLORS: Record<string, string> = {
  bisque: "#f0edea",
  corbel: "#fafaf8",
  neroli: "#fbf5f3",
  savile: "#1a1a1a",
};

export function presetThemeColors(preset: string): ThemeColors {
  return { dark: "#141312", light: PRESET_LIGHT_COLORS[preset] ?? "#fafaf8" };
}

/** Browser chrome colour for the mode; the media query is dropped so a saved choice wins over the system one. */
export function syncThemeColor(
  mode: ColorMode,
  colors: ThemeColors,
  tags: Iterable<ThemeColorTag> = document.querySelectorAll('meta[name="theme-color"]'),
) {
  for (const tag of tags) {
    tag.setAttribute("content", colors[mode]);
    tag.removeAttribute("media");
  }
}

export const COLOR_MODES: ReadonlyArray<ColorMode> = ["light", "dark"];

export const COLOR_MODE_STORAGE_KEY = "corbel-color-mode";

export const COLOR_MODE_COOKIE = "corbel-color-mode";

/** One year: the choice outlives the session, as in the Liquid theme's localStorage. */
export const COLOR_MODE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export const DARK_MEDIA_QUERY = "(prefers-color-scheme: dark)";

export function toColorMode(value: unknown): ColorMode | null {
  return COLOR_MODES.find((mode) => mode === value) ?? null;
}

export function colorModeCookie(mode: ColorMode): string {
  return `${COLOR_MODE_COOKIE}=${mode}; path=/; max-age=${COLOR_MODE_COOKIE_MAX_AGE}; samesite=lax`;
}

/**
 * Runs in <head>: sets <html data-theme> before first paint so the page never flashes the other mode,
 * and follows system changes until the shopper picks one. Without the toggle, saved choices are ignored.
 */
export function colorModeScript(allowSaved: boolean, colors?: ThemeColors): string {
  const key = JSON.stringify(COLOR_MODE_STORAGE_KEY);
  const cookie = JSON.stringify(`${COLOR_MODE_COOKIE}=`);
  const saved = allowSaved
    ? `function s(){var v=null;try{v=localStorage.getItem(${key})}catch(e){}if(v!=="light"&&v!=="dark"){var c=document.cookie.split("; ");for(var i=0;i<c.length;i++)if(c[i].indexOf(${cookie})===0)v=c[i].slice(${cookie}.length)}return v==="light"||v==="dark"?v:null}`
    : "function s(){return null}";
  // React adds metadata to <head> after this script runs, so the chrome colour is set again whenever <head> gains a child.
  const meta = colors
    ? `function m(){try{var t=d.dataset.theme,l=document.querySelectorAll('meta[name="theme-color"]');for(var i=0;i<l.length;i++){l[i].setAttribute("content",t==="dark"?${JSON.stringify(colors.dark)}:${JSON.stringify(colors.light)});l[i].removeAttribute("media")}}catch(e){}}`
    : "function m(){}";
  return `try{(function(){${saved}var d=document.documentElement,q=matchMedia(${JSON.stringify(DARK_MEDIA_QUERY)});${meta}d.dataset.theme=s()||(q.matches?"dark":"light");m();document.addEventListener&&document.addEventListener("DOMContentLoaded",m);typeof MutationObserver!=="undefined"&&document.head&&new MutationObserver(m).observe(document.head,{childList:true});q.addEventListener("change",function(e){if(!s()){d.dataset.theme=e.matches?"dark":"light";m()}})})()}catch(e){}`;
}
