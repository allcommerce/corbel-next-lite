import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

import { describe, expect, it } from "vitest";

import {
  COLOR_MODE_STORAGE_KEY,
  colorModeCookie,
  colorModeScript,
  syncThemeColor,
  toColorMode,
} from "@/lib/color-mode";

interface Env {
  cookie?: string;
  saved?: string | null;
  storageThrows?: boolean;
  systemDark?: boolean;
}

function boot(
  { cookie = "", saved = null, storageThrows = false, systemDark = false }: Env,
  allowSaved = true,
) {
  const dataset: Record<string, string> = {};
  let onSystemChange: ((event: { matches: boolean }) => void) | undefined;
  runInNewContext(colorModeScript(allowSaved), {
    document: { cookie, documentElement: { dataset } },
    localStorage: {
      getItem: (key: string) => {
        if (storageThrows) throw new Error("blocked");
        return key === COLOR_MODE_STORAGE_KEY ? saved : null;
      },
    },
    matchMedia: () => ({
      addEventListener: (_: string, listener: typeof onSystemChange) => {
        onSystemChange = listener;
      },
      matches: systemDark,
    }),
  });
  return { dataset, systemChange: (matches: boolean) => onSystemChange?.({ matches }) };
}

describe("color mode boot script", () => {
  it("follows the system preference until the shopper picks a mode", () => {
    expect(boot({ systemDark: true }).dataset.theme).toBe("dark");
    expect(boot({ systemDark: false }).dataset.theme).toBe("light");
  });

  it("applies a saved choice over the system preference", () => {
    expect(boot({ saved: "light", systemDark: true }).dataset.theme).toBe("light");
    expect(boot({ saved: "dark", systemDark: false }).dataset.theme).toBe("dark");
  });

  it("falls back to the cookie when storage is blocked or empty", () => {
    const cookie = `other=1; ${colorModeCookie("dark").split(";")[0]}`;
    expect(boot({ cookie, storageThrows: true }).dataset.theme).toBe("dark");
    expect(boot({ cookie }).dataset.theme).toBe("dark");
  });

  it("ignores values that are not a mode", () => {
    expect(boot({ cookie: "corbel-color-mode=blue", saved: "auto" }).dataset.theme).toBe("light");
  });

  it("tracks system changes only while no choice is saved", () => {
    const unsaved = boot({});
    unsaved.systemChange(true);
    expect(unsaved.dataset.theme).toBe("dark");
    const saved = boot({ saved: "light" });
    saved.systemChange(true);
    expect(saved.dataset.theme).toBe("light");
  });

  it("ignores saved choices when the toggle is off", () => {
    expect(boot({ saved: "dark" }, false).dataset.theme).toBe("light");
  });

  it("never throws when matchMedia is missing", () => {
    expect(() =>
      runInNewContext(colorModeScript(true), {
        document: { cookie: "", documentElement: { dataset: {} } },
      }),
    ).not.toThrow();
  });
});

describe("color mode values", () => {
  it("accepts only light and dark", () => {
    expect(toColorMode("dark")).toBe("dark");
    expect(toColorMode("auto")).toBeNull();
    expect(toColorMode(undefined)).toBeNull();
  });

  it("writes a site-wide, year-long, lax cookie", () => {
    expect(colorModeCookie("light")).toBe(
      "corbel-color-mode=light; path=/; max-age=31536000; samesite=lax",
    );
  });
});

describe("dark tokens", () => {
  const presets = readFileSync("app/presets.css", "utf8");

  it("cover the page and every section scheme of every preset", () => {
    for (const preset of ["bisque", "corbel", "neroli", "savile"]) {
      expect(presets).toContain(`:root[data-preset="${preset}"][data-theme="dark"] {`);
      for (const scheme of [1, 2, 3, 4, 5, 6]) {
        expect(presets).toContain(
          `[data-preset="${preset}"][data-theme="dark"] [data-scheme="scheme-${scheme}"] {`,
        );
      }
    }
  });
});

describe("theme-color sync", () => {
  const colors = { dark: "#141312", light: "#fafaf8" };
  const metas = () => {
    const make = (media: string) => {
      const attrs: Record<string, string> = { content: "x", media };
      return {
        attrs,
        removeAttribute: (name: string) => delete attrs[name],
        setAttribute: (name: string, value: string) => (attrs[name] = value),
      };
    };
    return [make("(prefers-color-scheme: dark)"), make("(prefers-color-scheme: light)")];
  };

  it("boot script paints the browser chrome with the saved mode, not the system one", () => {
    const tags = metas();
    const dataset: Record<string, string> = {};
    runInNewContext(colorModeScript(true, colors), {
      document: {
        addEventListener: () => {},
        cookie: "",
        documentElement: { dataset },
        querySelectorAll: () => tags,
      },
      localStorage: { getItem: () => "light" },
      matchMedia: () => ({ addEventListener: () => {}, matches: true }),
    });
    expect(dataset.theme).toBe("light");
    for (const tag of tags) {
      expect(tag.attrs.content).toBe("#fafaf8");
      expect(tag.attrs.media).toBeUndefined();
    }
  });

  it("syncThemeColor writes the mode's colour to every theme-color tag", () => {
    const tags = metas();
    syncThemeColor("dark", colors, tags);
    expect(tags.map((tag) => tag.attrs.content)).toEqual(["#141312", "#141312"]);
  });
});

describe("rich text in dark mode", () => {
  it("maps the typography plugin colours to the active scheme tokens", () => {
    const css = readFileSync("app/corbel-theme.css", "utf8");
    const rule = css.match(/html \.prose \{([^}]*)\}/)?.[1] ?? "";
    for (const name of ["body", "headings", "links", "bold", "quotes", "captions", "hr"]) {
      const value = rule.split(`--tw-prose-${name}:`)[1]?.split(";")[0] ?? "";
      expect(value).toContain("var(--");
    }
  });
});

describe("heading typography rule", () => {
  it("keeps .font-heading headings on the regular-weight heading rule", () => {
    const css = readFileSync("app/corbel-theme.css", "utf8");
    const selector = ":is(h1, h2, h3, h4, h5, h6).font-heading,";
    const block = css.slice(css.indexOf(selector)).split("}")[0] ?? "";
    expect(block).toContain(".prose :is(h1, h2, h3, h4)");
    expect(block).toContain("font-weight: 400");
  });
});
