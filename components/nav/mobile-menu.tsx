"use client";

import { cn } from "cn";
import { ChevronLeft, ChevronRight, Menu, UserRoundIcon } from "lucide-react";
import {
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";

import { CartGlyph } from "@/components/ui/cart-glyph";
import { Link } from "@/components/ui/link";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useCart } from "@/lib/cart/client";
import { shopConfig } from "@/lib/config";
import { menuLandingLabel, menuLandingUrl, wrapTabIndex } from "@/lib/menu";
import type { MenuItem } from "@/lib/menu/types";

import { ColorModeRow } from "./color-mode-toggle";
import { MenuLink } from "./menu-link";

const FOCUS_RING =
  "outline-offset-[-2px] outline-current focus-visible:outline-2 focus-visible:outline-solid";

const TOP_ROW_CLASS = cn(
  "flex min-h-14 w-full cursor-pointer items-center justify-between gap-4 px-6 text-left font-heading text-[1.625rem] leading-tight",
  FOCUS_RING,
);

const SUB_ROW_CLASS = cn(
  "flex min-h-12 w-full cursor-pointer items-center justify-between gap-4 px-6 text-left text-xs font-medium tracking-[0.1em] uppercase",
  FOCUS_RING,
);

const UTILITY_ROW_CLASS = cn(
  "relative grid min-h-12 grid-cols-[1.75rem_1fr_auto_auto] items-center gap-x-3 border-b border-border px-6 text-sm",
  FOCUS_RING,
);

const UTILITY_ICON_CLASS = "size-5 justify-self-center text-muted-foreground";

interface MobileMenuProps {
  items: MenuItem[];
  /** Server-rendered promo cards by top-level menu item id, shown at the end of its sub-screen. */
  promos: Record<string, ReactNode>;
}

export function MobileMenu({ items, promos }: MobileMenuProps) {
  const [open, setOpen] = useState(false);
  const [path, setPath] = useState<MenuItem[]>([]);
  const returnFocusId = useRef<string | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const level = path.at(-1);

  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    const selector = returnFocusId.current
      ? `[data-menu-id="${CSS.escape(returnFocusId.current)}"]`
      : level && "[data-menu-back]";
    returnFocusId.current = null;
    if (selector) panel.querySelector<HTMLElement>(selector)?.focus();
  }, [level]);

  // Links close the sheet without onOpenChange, so the drill-down path resets here too.
  const close = () => {
    setOpen(false);
    setPath([]);
  };
  const drillInto = (item: MenuItem) => setPath((current) => [...current, item]);
  const back = () => {
    returnFocusId.current = level?.id ?? null;
    setPath((current) => current.slice(0, -1));
  };

  return (
    <Sheet
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setPath([]);
      }}
      open={open}
    >
      <SheetTrigger
        render={
          <button
            aria-label="Menu"
            className="flex size-11 cursor-pointer items-center justify-center lg:hidden"
            data-slot="mobile-menu-trigger"
            type="button"
          >
            <Menu className="size-5.5" />
          </button>
        }
      />
      <SheetContent
        className="gap-0 bg-background min-[769px]:w-full"
        onKeyDown={keepTabInDrawer}
        side="left"
      >
        <SheetTitle className="sr-only">Menu</SheetTitle>
        <div className="flex min-h-0 flex-1 flex-col" ref={panelRef}>
          <div className="grid h-14 shrink-0 grid-cols-[1fr_auto_1fr] items-center border-b border-border px-4">
            {level ? (
              <>
                <button
                  className={cn(
                    "flex min-h-11 w-fit cursor-pointer items-center gap-1 px-2 text-sm",
                    FOCUS_RING,
                  )}
                  data-menu-back
                  onClick={back}
                  type="button"
                >
                  <ChevronLeft aria-hidden="true" className="size-4" />
                  Back
                </button>
                <p className="text-xs tracking-[0.1em] uppercase">{level.title}</p>
              </>
            ) : (
              <p className="col-span-2 px-2 text-sm tracking-[0.3em] uppercase">
                {shopConfig.site.name}
              </p>
            )}
          </div>
          <nav aria-label="Main" className="min-h-0 flex-1 overflow-y-auto">
            {level ? (
              <>
                <MenuLevel item={level} onDrill={drillInto} onNavigate={close} />
                {path.length === 1 && promos[level.id] && (
                  // Server-rendered promo links take no onClick, so the sheet closes on their bubbled click.
                  <div
                    onClick={(event: MouseEvent<HTMLDivElement>) => {
                      if (event.target instanceof Element && event.target.closest("a[href]"))
                        close();
                    }}
                  >
                    {promos[level.id]}
                  </div>
                )}
              </>
            ) : (
              <>
                <ul>
                  {items.map((item) => (
                    <li className="border-b border-border" key={item.id}>
                      <MenuRow
                        className={TOP_ROW_CLASS}
                        item={item}
                        onDrill={drillInto}
                        onNavigate={close}
                      />
                    </li>
                  ))}
                </ul>
                {shopConfig.theme.darkModeToggle && (
                  <div className="border-b border-border">
                    <ColorModeRow />
                  </div>
                )}
                {shopConfig.auth.isEnabled && (
                  // oxlint-disable-next-line next/no-html-link-for-pages -- A signed-out visit redirects into OAuth, so this is never a prefetched client navigation.
                  <a className={UTILITY_ROW_CLASS} href="/account">
                    <UserRoundIcon aria-hidden="true" className={UTILITY_ICON_CLASS} />
                    <span>Account</span>
                    <ChevronRight
                      aria-hidden="true"
                      className="col-start-4 size-5 text-muted-foreground rtl:-scale-x-100"
                    />
                  </a>
                )}
                <CartRow onNavigate={close} />
              </>
            )}
          </nav>
        </div>
      </SheetContent>
    </Sheet>
  );
}

const TABBABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

function keepTabInDrawer(event: KeyboardEvent<HTMLElement>) {
  if (event.key !== "Tab") return;
  const drawer = event.currentTarget;
  const tabbables = [...drawer.querySelectorAll<HTMLElement>(TABBABLE)].filter(
    (element) => element.getClientRects().length > 0,
  );
  const target = wrapTabIndex(
    tabbables.indexOf(document.activeElement as HTMLElement),
    tabbables.length,
    event.shiftKey,
  );
  if (target === null) return;
  event.preventDefault();
  tabbables[target].focus();
}

interface MenuLevelProps {
  item: MenuItem;
  onDrill: (item: MenuItem) => void;
  onNavigate: () => void;
}

function MenuLevel({ item, onDrill, onNavigate }: MenuLevelProps) {
  const landingUrl = menuLandingUrl(item);
  return (
    <ul>
      {landingUrl && (
        <li className="border-b border-border">
          <MenuLink
            className={cn(SUB_ROW_CLASS, "text-muted-foreground")}
            onClick={onNavigate}
            url={landingUrl}
          >
            {menuLandingLabel(landingUrl)}
          </MenuLink>
        </li>
      )}
      {item.items.map((child) => (
        <li className="border-b border-border" key={child.id}>
          <MenuRow
            className={SUB_ROW_CLASS}
            item={child}
            onDrill={onDrill}
            onNavigate={onNavigate}
          />
        </li>
      ))}
    </ul>
  );
}

function MenuRow({ className, item, onDrill, onNavigate }: MenuLevelProps & { className: string }) {
  if (item.items.length === 0) {
    return (
      <MenuLink className={className} onClick={onNavigate} url={item.url}>
        {item.title}
      </MenuLink>
    );
  }
  return (
    <button
      className={className}
      data-menu-id={item.id}
      onClick={() => onDrill(item)}
      type="button"
    >
      {item.title}
      <ChevronRight aria-hidden="true" className="size-4 shrink-0" />
    </button>
  );
}

function CartRow({ onNavigate }: { onNavigate: () => void }) {
  const quantity = useCart((state) => state.data.totalQuantity);
  return (
    <Link className={UTILITY_ROW_CLASS} href="/cart" onClick={onNavigate}>
      <CartGlyph className={UTILITY_ICON_CLASS} />
      <span>Cart</span>
      {quantity > 0 && (
        <span className="min-w-[1.5em] rounded-full bg-brand px-2 text-center text-xs leading-normal font-semibold text-brand-foreground tabular-nums">
          {quantity}
          <span className="sr-only"> items</span>
        </span>
      )}
      <ChevronRight
        aria-hidden="true"
        className="col-start-4 size-5 text-muted-foreground rtl:-scale-x-100"
      />
    </Link>
  );
}
