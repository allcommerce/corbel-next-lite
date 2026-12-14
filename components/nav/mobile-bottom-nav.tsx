"use client";

import { HouseIcon, SearchIcon, UserRoundIcon } from "lucide-react";
import { usePathname } from "next/navigation";
import { type ReactNode, Suspense, useEffect, useRef, useState } from "react";

import { useCartDrawer } from "@/components/cart/context";
import { CartGlyph } from "@/components/ui/cart-glyph";
import { Link } from "@/components/ui/link";
import { currentBottomNavTab, nextBottomNavState } from "@/lib/bottom-nav";
import type { BottomNavTab } from "@/lib/bottom-nav";
import { useCart } from "@/lib/cart/client";

interface MobileBottomNavProps {
  hideOnScroll: boolean;
  showAccount: boolean;
  showSearch: boolean;
}

/** The Liquid theme's mobile tab bar: Home, Search, Cart and Account, through 768px. */
export function MobileBottomNav(props: MobileBottomNavProps) {
  return (
    <>
      {/* Keeps the end of the page clear of the fixed bar; transparent, so it shows the page colour as Liquid's body padding does. */}
      <div
        aria-hidden
        className="h-[calc(4rem+env(safe-area-inset-bottom,0px))] min-[769px]:hidden"
      />
      <Suspense fallback={<BottomNavBar {...props} current={null} />}>
        <BottomNavWithPath {...props} />
      </Suspense>
    </>
  );
}

function BottomNavWithPath(props: MobileBottomNavProps) {
  return <BottomNavBar {...props} current={currentBottomNavTab(usePathname())} />;
}

function BottomNavBar({
  current,
  hideOnScroll,
  showAccount,
  showSearch,
}: MobileBottomNavProps & { current: BottomNavTab | null }) {
  const [hidden, setHidden] = useState(false);
  const scroll = useRef({ anchorY: 0, hidden: false });
  const quantity = useCart((state) => state.data.totalQuantity);
  const { openOverlay } = useCartDrawer();

  useEffect(() => {
    if (!hideOnScroll) return;
    scroll.current = { anchorY: window.scrollY, hidden: false };
    const update = () => {
      scroll.current = nextBottomNavState(scroll.current, window.scrollY);
      setHidden(scroll.current.hidden);
    };
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, [hideOnScroll]);

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background pb-[env(safe-area-inset-bottom,0px)] transition-transform duration-300 data-[hidden=true]:translate-y-full focus-within:translate-y-0! motion-reduce:transition-none min-[769px]:hidden"
      data-hidden={hidden}
      data-slot="mobile-bottom-nav"
    >
      <ul className="flex items-stretch">
        <Tab>
          <Link aria-current={ariaCurrent(current === "home")} className={TAB_CLASS} href="/">
            <HouseIcon aria-hidden className="my-px size-5.5" />
            Home
          </Link>
        </Tab>
        {showSearch && (
          <Tab>
            <Link
              aria-current={ariaCurrent(current === "search")}
              className={TAB_CLASS}
              href="/search"
            >
              <SearchIcon aria-hidden className="my-px size-5.5" />
              Search
            </Link>
          </Tab>
        )}
        <Tab>
          <button
            aria-current={ariaCurrent(current === "cart")}
            className={TAB_CLASS}
            onClick={() => openOverlay()}
            type="button"
          >
            <span className="relative flex size-6 items-center justify-center">
              <CartGlyph className="size-5.5" />
              {quantity > 0 && (
                <span className="absolute -end-1.5 -top-1 h-4 min-w-4 rounded-full bg-brand px-1 text-center text-[0.625rem] leading-4 font-semibold text-brand-foreground">
                  {quantity}
                  <span className="sr-only"> items</span>
                </span>
              )}
            </span>
            Cart
          </button>
        </Tab>
        {showAccount && (
          <Tab>
            {/* oxlint-disable-next-line next/no-html-link-for-pages -- Signed-out visitors are sent on to sign-in, which must be a full document navigation because the proxy starts OAuth. */}
            <a
              aria-current={ariaCurrent(current === "account")}
              className={TAB_CLASS}
              href="/account"
            >
              <UserRoundIcon aria-hidden className="my-px size-5.5" />
              Account
            </a>
          </Tab>
        )}
      </ul>
    </nav>
  );
}

const TAB_CLASS =
  "flex min-h-14 w-full cursor-pointer flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[0.6875rem] leading-[1.2] tracking-[0.02em] transition-colors -outline-offset-2 outline-current hover:text-brand focus-visible:text-brand focus-visible:outline-2 focus-visible:outline-solid aria-[current=page]:text-brand";

function Tab({ children }: { children: ReactNode }) {
  return <li className="flex-1">{children}</li>;
}

function ariaCurrent(isCurrent: boolean): "page" | undefined {
  return isCurrent ? "page" : undefined;
}
