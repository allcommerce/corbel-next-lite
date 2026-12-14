import { describe, expect, it } from "vitest";

import { drawerFinalFocus, drawerOpener, isSameTabLinkClick } from "@/lib/cart";

describe("isSameTabLinkClick", () => {
  const click = (extra: Partial<Parameters<typeof isSameTabLinkClick>[0]> = {}) => ({
    altKey: false,
    button: 0,
    ctrlKey: false,
    defaultPrevented: false,
    metaKey: false,
    shiftKey: false,
    ...extra,
  });
  const link = { isPortalled: false, target: null };

  it("closes for a plain click on a link", () => {
    expect(isSameTabLinkClick(click(), link)).toBe(true);
    expect(isSameTabLinkClick(click(), { isPortalled: false, target: "_self" })).toBe(true);
  });

  it("keeps the drawer for modified, middle, prevented and new-tab clicks", () => {
    expect(isSameTabLinkClick(click({ metaKey: true }), link)).toBe(false);
    expect(isSameTabLinkClick(click({ ctrlKey: true }), link)).toBe(false);
    expect(isSameTabLinkClick(click({ button: 1 }), link)).toBe(false);
    expect(isSameTabLinkClick(click({ defaultPrevented: true }), link)).toBe(false);
    expect(isSameTabLinkClick(click(), { isPortalled: false, target: "_blank" })).toBe(false);
  });

  it("ignores clicks outside links", () => {
    expect(isSameTabLinkClick(click(), null)).toBe(false);
  });

  it("leaves links in dialogs portalled out of the drawer to those dialogs", () => {
    expect(isSameTabLinkClick(click(), { isPortalled: true, target: null })).toBe(false);
  });
});

describe("drawerFinalFocus", () => {
  it("returns focus to the control that opened the drawer", () => {
    const opener = { isConnected: true };
    expect(drawerFinalFocus(opener)).toBe(opener);
  });

  it("falls back to the default when the opener is gone", () => {
    expect(drawerFinalFocus({ isConnected: false })).toBe(true);
    expect(drawerFinalFocus(null)).toBe(true);
  });
});

describe("drawerOpener", () => {
  const body = { id: "body" };
  it("prefers the control the caller names", () => {
    const button = { id: "fbt" };
    expect(drawerOpener(button, body, body)).toBe(button);
  });

  it("uses the focused element, but not <body> left behind by a disabled button", () => {
    const active = { id: "atc" };
    expect(drawerOpener(undefined, active, body)).toBe(active);
    expect(drawerOpener(undefined, body, body)).toBeNull();
  });
});
