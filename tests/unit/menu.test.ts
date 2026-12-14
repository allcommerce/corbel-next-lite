import { describe, expect, it } from "vitest";

import {
  findMegaMenu,
  hasMegaPromo,
  hasMegaPromoCard,
  isMegaPanel,
  megaFallbackLinks,
  megaMenuColumns,
  megaPromoAspectRatio,
  megaTriggerClickAction,
  menuCollectionHandle,
  menuBranchContains,
  menuCollectionHandles,
  menuLandingLabel,
  menuLandingUrl,
  pickColumnProducts,
  pickFeaturedProducts,
  shopAllLabel,
  toCategoryTree,
  withMenuCollectionImages,
  wrapTabIndex,
} from "@/lib/menu";
import type { MegaMenu, MenuItem } from "@/lib/menu/types";
import { toStorefrontUrl, transformMenuItems } from "@/lib/shopify/transforms/menu";
import type { ShopifyMenuItem } from "@/lib/shopify/transforms/menu/types";

const HOSTS = ["corbel.myshopify.com", "corbel.com"];
const IMAGE = { altText: "Seating", height: 600, url: "https://cdn/seating.jpg", width: 1600 };

function item(id: string, overrides: Partial<MenuItem> = {}): MenuItem {
  return { id, image: null, items: [], title: id, url: `/${id}`, ...overrides };
}

function megaMenu(overrides: Partial<MegaMenu> = {}): MegaMenu {
  return {
    buttonLabel: "",
    featuredCollection: null,
    featuredCount: 2,
    heading: "",
    image: null,
    imageRatio: "landscape",
    link: null,
    showThumbnails: false,
    subheading: "",
    trigger: "Collections",
    ...overrides,
  };
}

describe("toStorefrontUrl", () => {
  it("makes shop links relative and drops a locale prefix", () => {
    expect(toStorefrontUrl("https://corbel.com/fr-ca/collections/seating?x=1", HOSTS)).toBe(
      "/collections/seating?x=1",
    );
  });

  it("keeps external links and falls back to the home page", () => {
    expect(toStorefrontUrl("https://instagram.com/corbel", HOSTS)).toBe(
      "https://instagram.com/corbel",
    );
    expect(toStorefrontUrl(null, HOSTS)).toBe("/");
  });
});

describe("transformMenuItems", () => {
  it("keeps the collection image of collection items, three levels deep", () => {
    const raw: ShopifyMenuItem[] = [
      {
        id: "shop",
        items: [
          {
            id: "seating",
            items: [{ id: "chairs", resource: null, title: "Chairs", url: null }],
            resource: { __typename: "Collection", image: { ...IMAGE, altText: null } },
            title: "Seating",
            url: "https://corbel.myshopify.com/collections/seating",
          },
        ],
        resource: { __typename: "Page" },
        title: "Shop",
        url: "https://corbel.com/collections/all",
      },
    ];
    expect(transformMenuItems(raw, HOSTS)).toEqual([
      {
        id: "shop",
        image: null,
        items: [
          {
            id: "seating",
            image: { ...IMAGE, altText: "Seating" },
            items: [{ id: "chairs", image: null, items: [], title: "Chairs", url: "/" }],
            title: "Seating",
            url: "/collections/seating",
          },
        ],
        title: "Shop",
        url: "/collections/all",
      },
    ]);
  });
});

describe("menuLandingUrl", () => {
  it("returns the branch page unless a child already links to it", () => {
    expect(menuLandingUrl(item("shop", { items: [item("tables")] }))).toBe("/shop");
    expect(
      menuLandingUrl(item("about", { items: [item("story", { url: "/about" })], url: "/about" })),
    ).toBeNull();
  });

  it("skips placeholder links", () => {
    expect(menuLandingUrl(item("shop", { url: "/" }))).toBeNull();
    expect(menuLandingUrl(item("shop", { url: "#" }))).toBeNull();
  });
});

describe("nextPanelIndex", () => {
  it("wraps arrows and jumps with Home and End", async () => {
    const { nextPanelIndex } = await import("@/lib/menu");
    expect(nextPanelIndex("ArrowDown", 2, 3)).toBe(0);
    expect(nextPanelIndex("ArrowUp", 0, 3)).toBe(2);
    expect(nextPanelIndex("Home", 1, 3)).toBe(0);
    expect(nextPanelIndex("End", 0, 3)).toBe(2);
  });

  it("enters from outside the links at the first or last link", async () => {
    const { nextPanelIndex } = await import("@/lib/menu");
    expect(nextPanelIndex("ArrowDown", -1, 4)).toBe(0);
    expect(nextPanelIndex("ArrowUp", -1, 4)).toBe(3);
  });
});

describe("menu collection images", () => {
  it("reads the collection handle from a plain link, never /collections/all or a filtered link", () => {
    expect(menuCollectionHandle("/collections/seating")).toBe("seating");
    expect(menuCollectionHandle("/collections/all")).toBeNull();
    expect(menuCollectionHandle("/collections/all?filter.p.tag=x")).toBeNull();
    expect(menuCollectionHandle("/collections/seating?sort=price")).toBeNull();
    expect(menuCollectionHandle("/pages/about")).toBeNull();
  });

  it("lists each linked collection once, skipping items that already have an image", () => {
    const menu = [
      item("shop", {
        items: [
          item("a", { url: "/collections/seating" }),
          item("b", { image: IMAGE, url: "/collections/tables" }),
          item("c", { url: "/collections/seating" }),
        ],
        url: "/collections/all",
      }),
    ];
    expect(menuCollectionHandles(menu)).toEqual(["seating"]);
  });

  it("fills images from the collections and keeps a linked resource's own image", () => {
    const other = { ...IMAGE, url: "https://cdn/other.jpg" };
    const menu = [
      item("shop", {
        items: [
          item("a", { url: "/collections/seating" }),
          item("b", { image: IMAGE, url: "/collections/tables" }),
          item("c", { url: "/collections/unknown" }),
        ],
      }),
    ];
    const filled = withMenuCollectionImages(
      menu,
      new Map([
        ["seating", other],
        ["tables", other],
      ]),
    );
    expect(filled[0].items.map((child) => child.image?.url ?? null)).toEqual([
      other.url,
      IMAGE.url,
      null,
    ]);
  });
});

describe("shopAllLabel", () => {
  it("does not repeat Shop in a Shop branch's landing link", () => {
    expect(shopAllLabel("Shop")).toBe("Shop all");
    expect(shopAllLabel("Shop by room")).toBe("Shop all");
    expect(shopAllLabel("Shopping guides")).toBe("Shop all Shopping guides");
    expect(shopAllLabel("Seating")).toBe("Shop all Seating");
  });
});

describe("toCategoryTree", () => {
  it("keeps collection links and the branches above them, drops everything else", () => {
    const menu = [
      item("shop", {
        items: [
          item("seating", { url: "/collections/seating" }),
          item("faq", { url: "/pages/faq" }),
        ],
        url: "/collections/all",
      }),
      item("journal", { items: [item("styling", { url: "/blogs/journal/tagged/styling" })] }),
      item("rooms", { items: [item("bedroom", { url: "/collections/bedroom" })], url: "#" }),
      item("index", { url: "/collections" }),
    ];
    const tree = toCategoryTree(menu);
    expect(tree.map((entry) => entry.id)).toEqual(["shop", "rooms", "index"]);
    expect(tree[0].items.map((entry) => entry.id)).toEqual(["seating"]);
  });

  it("finds the current collection anywhere in a branch", () => {
    const branch = item("shop", {
      items: [item("rooms", { items: [item("bed", { url: "/collections/bed" })] })],
    });
    expect(menuBranchContains(branch, "/collections/bed")).toBe(true);
    expect(menuBranchContains(branch, "/collections/sofa")).toBe(false);
  });
});

describe("findMegaMenu", () => {
  it("matches the trigger to the item title without case or outer spaces", () => {
    const entry = megaMenu({ trigger: " collections " });
    expect(findMegaMenu(item("c", { title: "Collections" }), [entry])).toBe(entry);
    expect(findMegaMenu(item("s", { title: "Shop" }), [entry])).toBeNull();
  });
});

describe("isMegaPanel", () => {
  const shop = item("shop", {
    image: IMAGE,
    items: [item("seating", { image: IMAGE, url: "/collections/seating" }), item("tables")],
  });

  it("keeps a few plain links in a dropdown, even when they link collections with images", () => {
    expect(isMegaPanel(shop, null)).toBe(false);
  });

  it("opens a full-width panel only for an item a mega menu entry names, as Liquid's header", () => {
    expect(isMegaPanel(shop, megaMenu())).toBe(true);
    expect(isMegaPanel(item("shop", { items: [item("a", { items: [item("b")] })] }), null)).toBe(
      false,
    );
  });

  it("never opens a panel for an item without children", () => {
    expect(isMegaPanel(item("trade"), megaMenu())).toBe(false);
  });
});

describe("megaMenuColumns", () => {
  it("gives each second-level item a column, filling childless collection links with products", () => {
    const columns = megaMenuColumns(
      item("collections", {
        items: [
          item("living", { items: [item("sofas")], url: "/collections/living-room" }),
          item("seating", { url: "/collections/seating" }),
          item("made", { url: "/collections/all?filter.p.tag=made-to-order" }),
          item("story", { url: "/pages/about" }),
        ],
      }),
    );
    expect(
      columns.map((column) => [
        column.item.id,
        column.links.length,
        column.productsFrom,
        column.fillsWithCollections,
      ]),
    ).toEqual([
      ["living", 1, null, false],
      ["seating", 0, "seating", true],
      ["made", 0, null, true],
      ["story", 0, null, false],
    ]);
  });
});

describe("pickColumnProducts", () => {
  const product = (id: string, isGiftCard = false) => ({ id, isGiftCard });

  it("keeps five products and reports more only past the limit", () => {
    const six = ["a", "b", "c", "d", "e", "f"].map((id) => product(id));
    expect(pickColumnProducts(six, 5)).toEqual({ hasMore: true, products: six.slice(0, 5) });
    expect(pickColumnProducts(six.slice(0, 5), 5)).toEqual({
      hasMore: false,
      products: six.slice(0, 5),
    });
  });

  it("skips gift cards before counting", () => {
    const list = [product("a"), product("gift", true), product("b")];
    expect(pickColumnProducts(list, 5)).toEqual({
      hasMore: false,
      products: [product("a"), product("b")],
    });
  });
});

describe("megaFallbackLinks", () => {
  const made = item("made", {
    title: "Made to Order",
    url: "/collections/all?filter.p.tag=made-to-order",
  });
  const siblings = [
    item("new", { title: "New Arrivals", url: "/collections/new-arrivals" }),
    item("best", { title: "Best Sellers", url: "/collections/best-sellers" }),
    made,
    item("sale", { title: "Sale", url: "/collections/sale" }),
    item("story", { title: "Our story", url: "/pages/about" }),
  ];
  const shop = (handle: string, title: string) => ({
    handle,
    path: `/collections/${handle}`,
    title,
  });

  it("lists sibling collections that have products, then tops up with shop collections", () => {
    const links = megaFallbackLinks({
      column: made,
      populated: new Set(["new-arrivals", "best-sellers", "sale", "seating", "tables", "decor"]),
      shopCollections: [
        shop("tables", "Tables"),
        shop("sale", "Sale"),
        shop("empty", "Archive"),
        shop("seating", "Seating"),
        shop("decor", "Decor"),
      ],
      siblings,
    });
    expect(links).toEqual([
      { title: "New Arrivals", url: "/collections/new-arrivals" },
      { title: "Best Sellers", url: "/collections/best-sellers" },
      { title: "Sale", url: "/collections/sale" },
      { title: "Decor", url: "/collections/decor" },
      { title: "Seating", url: "/collections/seating" },
    ]);
  });

  it("skips empty siblings and stops at five links", () => {
    const links = megaFallbackLinks({
      column: made,
      populated: new Set(["sale", "a", "b", "c", "d", "e"]),
      shopCollections: ["a", "b", "c", "d", "e"].map((handle) => shop(handle, handle)),
      siblings,
    });
    expect(links.map((link) => link.title)).toEqual(["Sale", "a", "b", "c", "d"]);
  });

  it("looks only at the first eight shop collections by title", () => {
    const handles = ["h", "g", "f", "e", "d", "c", "b", "a", "i"];
    const links = megaFallbackLinks({
      column: made,
      populated: new Set(["i"]),
      shopCollections: handles.map((handle) => shop(handle, handle)),
      siblings: [made],
    });
    expect(links).toEqual([]);
    const early = megaFallbackLinks({
      column: made,
      populated: new Set(["a"]),
      shopCollections: handles.map((handle) => shop(handle, handle)),
      siblings: [made],
    });
    expect(early).toEqual([{ title: "a", url: "/collections/a" }]);
  });
});

describe("megaTriggerClickAction", () => {
  it("opens a closed panel and follows the link once it is open", () => {
    expect(
      megaTriggerClickAction({ isOpen: false, openAtPress: false, pointerType: "mouse" }),
    ).toBe("open");
    expect(megaTriggerClickAction({ isOpen: true, openAtPress: true, pointerType: "mouse" })).toBe(
      "navigate",
    );
  });

  it("treats a keyboard click like a mouse click", () => {
    expect(megaTriggerClickAction({ isOpen: false, openAtPress: false, pointerType: null })).toBe(
      "open",
    );
    expect(megaTriggerClickAction({ isOpen: true, openAtPress: false, pointerType: null })).toBe(
      "navigate",
    );
  });

  it("keeps a first tap on the panel its emulated mouseenter just opened", () => {
    expect(megaTriggerClickAction({ isOpen: true, openAtPress: false, pointerType: "touch" })).toBe(
      "open",
    );
    expect(megaTriggerClickAction({ isOpen: true, openAtPress: false, pointerType: "pen" })).toBe(
      "open",
    );
    expect(megaTriggerClickAction({ isOpen: true, openAtPress: true, pointerType: "touch" })).toBe(
      "navigate",
    );
  });
});

describe("mega menu promo", () => {
  it("shows a promo only when the entry has something to show", () => {
    expect(hasMegaPromo(megaMenu())).toBe(false);
    expect(hasMegaPromo(megaMenu({ heading: "Seating" }))).toBe(true);
    expect(hasMegaPromo(megaMenu({ featuredCollection: "seating" }))).toBe(true);
  });

  it("renders the promo card link only with an image or text, not for featured products alone", () => {
    expect(hasMegaPromoCard(megaMenu({ featuredCollection: "seating" }))).toBe(false);
    expect(hasMegaPromoCard(megaMenu({ buttonLabel: "Shop" }))).toBe(true);
  });

  it("defaults the image to 4 / 3 and adapts only to a known image size", () => {
    expect(megaPromoAspectRatio(megaMenu())).toBe("4 / 3");
    expect(megaPromoAspectRatio(megaMenu({ imageRatio: "portrait" }))).toBe("3 / 4");
    expect(megaPromoAspectRatio(megaMenu({ imageRatio: "wide" }))).toBe("16 / 9");
    expect(megaPromoAspectRatio(megaMenu({ image: IMAGE, imageRatio: "adapt" }))).toBe(
      "1600 / 600",
    );
    expect(
      megaPromoAspectRatio(megaMenu({ image: { ...IMAGE, height: 0 }, imageRatio: "adapt" })),
    ).toBe("4 / 3");
  });

  it("picks the first products in collection order, skipping gift cards", () => {
    const products = [
      { id: "card", isGiftCard: true },
      { id: "a", isGiftCard: false },
      { id: "b", isGiftCard: false },
      { id: "c", isGiftCard: false },
    ];
    expect(pickFeaturedProducts(products, 2).map((product) => product.id)).toEqual(["a", "b"]);
    expect(pickFeaturedProducts(products, 0)).toEqual([]);
    expect(pickFeaturedProducts(products, -1)).toEqual([]);
  });
});

describe("menuLandingLabel", () => {
  it("names a collection landing Shop all and any other page View all, never after the branch", () => {
    expect(menuLandingLabel("/collections/all")).toBe("Shop all");
    expect(menuLandingLabel("/collections/seating")).toBe("Shop all");
    expect(menuLandingLabel("/collections")).toBe("Shop all");
    expect(menuLandingLabel("/blogs/journal")).toBe("View all");
    expect(menuLandingLabel("/pages/about")).toBe("View all");
    expect(menuLandingLabel("/collectionsale")).toBe("View all");
  });
});

describe("wrapTabIndex", () => {
  it("wraps Tab from the last control to the first and Shift+Tab from the first to the last", () => {
    expect(wrapTabIndex(4, 5, false)).toBe(0);
    expect(wrapTabIndex(0, 5, true)).toBe(4);
  });

  it("sends Shift+Tab from the drawer itself to the last control", () => {
    expect(wrapTabIndex(-1, 5, true)).toBe(4);
  });

  it("leaves every other move to the browser", () => {
    expect(wrapTabIndex(2, 5, false)).toBeNull();
    expect(wrapTabIndex(2, 5, true)).toBeNull();
    expect(wrapTabIndex(-1, 5, false)).toBeNull();
    expect(wrapTabIndex(0, 0, true)).toBeNull();
  });
});

describe("isPlaceholderMenuUrl", () => {
  it("treats an empty or hash URL as a placeholder that only opens its panel", async () => {
    const { isPlaceholderMenuUrl } = await import("@/lib/menu");
    expect(isPlaceholderMenuUrl("")).toBe(true);
    expect(isPlaceholderMenuUrl("#")).toBe(true);
    expect(isPlaceholderMenuUrl("#shop")).toBe(true);
    expect(isPlaceholderMenuUrl("/collections/all")).toBe(false);
  });
});
