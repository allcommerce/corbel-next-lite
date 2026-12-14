"use client";

import { cn } from "cn";
import { MoonIcon, SunIcon } from "lucide-react";
import { useSyncExternalStore } from "react";

import {
  COLOR_MODE_STORAGE_KEY,
  colorModeCookie,
  presetThemeColors,
  syncThemeColor,
  toColorMode,
} from "@/lib/color-mode";
import type { ColorMode } from "@/lib/color-mode/types";
import { shopConfig } from "@/lib/config";

const THEME_COLORS = presetThemeColors(shopConfig.theme.preset);

function subscribe(onChange: () => void) {
  // The boot script, another toggle on the page, and system changes all write <html data-theme>.
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributeFilter: ["data-theme"] });
  const onStorage = (event: StorageEvent) => {
    if (event.key !== COLOR_MODE_STORAGE_KEY) return;
    const mode = toColorMode(event.newValue);
    if (!mode) return;
    document.documentElement.dataset.theme = mode;
    syncThemeColor(mode, THEME_COLORS);
  };
  window.addEventListener("storage", onStorage);
  return () => {
    observer.disconnect();
    window.removeEventListener("storage", onStorage);
  };
}

const isDark = () => document.documentElement.dataset.theme === "dark";

function applyMode(mode: ColorMode) {
  document.documentElement.dataset.theme = mode;
  try {
    localStorage.setItem(COLOR_MODE_STORAGE_KEY, mode);
  } catch {
    // Storage blocked: the cookie below still carries the choice to the next page.
  }
  document.cookie = colorModeCookie(mode);
  syncThemeColor(mode, THEME_COLORS);
}

function useDarkMode() {
  // The server cannot know the mode; icons and the knob follow <html data-theme> in CSS, so only aria-pressed waits for hydration.
  const dark = useSyncExternalStore(subscribe, isDark, () => false);
  return [dark, () => applyMode(dark ? "light" : "dark")] as const;
}

const ICON_CLASS = "size-5";

/** Header switch between light and dark, shown from the tablet layout up; the menu drawer has its own row. */
export function ColorModeToggle() {
  const [dark, toggle] = useDarkMode();
  return (
    <button
      aria-label="Dark mode"
      aria-pressed={dark}
      className="hidden size-11 cursor-pointer items-center justify-center text-foreground transition-colors hover:text-foreground/80 lg:flex"
      onClick={toggle}
      title="Dark mode"
      type="button"
    >
      {/* The icon shows the current mode, as in the Liquid header. */}
      <SunIcon aria-hidden="true" className={cn(ICON_CLASS, "in-data-[theme=dark]:hidden")} />
      <MoonIcon
        aria-hidden="true"
        className={cn(ICON_CLASS, "hidden in-data-[theme=dark]:block")}
      />
    </button>
  );
}

/** Liquid's drawer Theme row: the mode's icon, a label, and a "Dark mode" switch. */
export function ColorModeRow() {
  const [dark, toggle] = useDarkMode();
  return (
    <div className="grid min-h-12 grid-cols-[1.75rem_1fr_auto] items-center gap-x-3 px-6 text-sm">
      <span aria-hidden="true" className="flex justify-center text-muted-foreground">
        <SunIcon className={cn(ICON_CLASS, "in-data-[theme=dark]:hidden")} />
        <MoonIcon className={cn(ICON_CLASS, "hidden in-data-[theme=dark]:block")} />
      </span>
      <span>Theme</span>
      <button
        aria-checked={dark}
        aria-label="Dark mode"
        className="relative h-7 w-13 cursor-pointer rounded-full bg-input outline-offset-2 outline-current transition-colors focus-visible:outline-2 focus-visible:outline-solid in-data-[theme=dark]:bg-foreground motion-reduce:transition-none"
        onClick={toggle}
        role="switch"
        type="button"
      >
        <span
          aria-hidden="true"
          className="absolute start-0.75 top-0.75 size-5.5 rounded-full bg-background transition-transform in-data-[theme=dark]:translate-x-6 motion-reduce:transition-none rtl:in-data-[theme=dark]:-translate-x-6"
        />
      </button>
    </div>
  );
}
