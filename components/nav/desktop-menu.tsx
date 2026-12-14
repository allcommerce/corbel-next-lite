"use client";

import { cn } from "cn";
import { ChevronDown, ChevronRight } from "lucide-react";
import { usePathname } from "next/navigation";
import {
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  Suspense,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";

import { shopConfig } from "@/lib/config";
import { isEnabledLocale } from "@/lib/i18n";
import { isPlaceholderMenuUrl, megaTriggerClickAction, nextPanelIndex } from "@/lib/menu";
import type { MenuItem } from "@/lib/menu/types";

import { MenuLink } from "./menu-link";

const HOVER_CLOSE_DELAY_MS = 150;

const FOCUS_RING =
  "rounded-xs outline-offset-2 outline-current focus-visible:outline-2 focus-visible:outline-solid";

type OpenSource = "hover" | "press";

interface OpenState {
  id: string;
  source: OpenSource;
}

interface DesktopMenuProps {
  items: MenuItem[];
  /** Server-rendered mega panels by menu item id; other items with children get a dropdown. */
  megaPanels: Record<string, ReactNode>;
}

/** Whether a menu link points at the page shown; usePathname() can report the proxy's /[locale]/… rewrite. */
export function isCurrentMenuUrl(url: string, rawPathname: string | null): boolean {
  if (rawPathname === null || !url.startsWith("/")) return false;
  const [, first = "", ...rest] = rawPathname.split("/");
  const pathname = isEnabledLocale(first) ? `/${rest.join("/")}` : rawPathname;
  const trim = (path: string) => path.replace(/(.)\/+$/, "$1");
  return trim(url.split(/[?#]/)[0] ?? "") === trim(pathname);
}

export function DesktopMenu(props: DesktopMenuProps) {
  return (
    <Suspense fallback={<DesktopMenuNav {...props} pathname={null} />}>
      <DesktopMenuWithPath {...props} />
    </Suspense>
  );
}

function DesktopMenuWithPath(props: DesktopMenuProps) {
  return <DesktopMenuNav {...props} pathname={usePathname()} />;
}

function DesktopMenuNav({
  items,
  megaPanels,
  pathname,
}: DesktopMenuProps & { pathname: string | null }) {
  const [open, setOpen] = useState<OpenState | null>(null);
  const closeTimer = useRef<number | undefined>(undefined);

  const cancelClose = () => window.clearTimeout(closeTimer.current);
  const close = () => {
    cancelClose();
    setOpen(null);
  };

  useEffect(() => {
    return () => window.clearTimeout(closeTimer.current);
  }, [closeTimer]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") setOpen(null);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    // In the menu row (MENU_FIT_SCRIPT) the menu spans the header under the logo and icons: 48px tall, a hairline over it.
    <nav
      aria-label="Main"
      className="hidden min-w-0 flex-1 justify-center self-stretch lg:flex lg:in-data-nav-row:order-last lg:in-data-nav-row:min-h-12 lg:in-data-nav-row:basis-full lg:in-data-nav-row:border-t lg:in-data-nav-row:border-border"
    >
      <ul className="flex h-full items-center gap-8">
        {items.map((item) => (
          <NavItem
            isCurrent={isCurrentMenuUrl(item.url, pathname)}
            isOpen={open?.id === item.id}
            item={item}
            key={item.id}
            megaPanel={megaPanels[item.id]}
            onClose={close}
            onHoverEnd={() => {
              cancelClose();
              closeTimer.current = window.setTimeout(() => setOpen(null), HOVER_CLOSE_DELAY_MS);
            }}
            onOpen={(source) => {
              cancelClose();
              setOpen((current) =>
                current?.id === item.id && current.source === "press"
                  ? current
                  : { id: item.id, source },
              );
            }}
          />
        ))}
      </ul>
      <div
        aria-hidden="true"
        className="invisible absolute inset-x-0 top-full -z-10 h-dvh bg-black/25 opacity-0 transition-[opacity,visibility] duration-200 data-[open=true]:visible data-[open=true]:opacity-100 motion-reduce:transition-none"
        data-open={open !== null}
        onClick={close}
      />
    </nav>
  );
}

interface NavItemProps {
  isCurrent: boolean;
  isOpen: boolean;
  item: MenuItem;
  megaPanel: ReactNode;
  onClose: () => void;
  onHoverEnd: () => void;
  onOpen: (source: OpenSource) => void;
}

const TRIGGER_CLASS = cn(
  "flex cursor-pointer items-center gap-1 py-2 text-sm tracking-[0.02em] whitespace-nowrap decoration-1 underline-offset-4 transition-opacity hover:underline hover:opacity-70 aria-[current=page]:font-medium aria-[current=page]:underline data-[open=true]:underline motion-reduce:transition-none",
  FOCUS_RING,
);

function NavItem({
  isCurrent,
  isOpen,
  item,
  megaPanel,
  onClose,
  onHoverEnd,
  onOpen,
}: NavItemProps) {
  const ariaCurrent = isCurrent ? ("page" as const) : undefined;
  const itemRef = useRef<HTMLLIElement>(null);
  const triggerRef = useRef<HTMLAnchorElement>(null);
  const press = useRef<{ openAtPress: boolean; pointerType: string } | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const pendingFocus = useRef<"first" | "last" | null>(null);
  const panelId = useId();

  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    if (isOpen && pendingFocus.current) {
      const links = panelLinks(panel);
      (pendingFocus.current === "first" ? links[0] : links.at(-1))?.focus();
      pendingFocus.current = null;
    }
    // A hidden panel drops its focused link to <body>; hand focus back to the trigger first.
    if (!isOpen && panel.contains(document.activeElement)) triggerRef.current?.focus();
  }, [isOpen]);

  if (item.items.length === 0) {
    return (
      <li className="flex h-full items-center">
        <MenuLink aria-current={ariaCurrent} className={TRIGGER_CLASS} url={item.url}>
          {item.title}
        </MenuLink>
      </li>
    );
  }

  const openAndFocus = (target: "first" | "last") => {
    pendingFocus.current = target;
    if (isOpen && panelRef.current) {
      // A hover-opened panel becomes keyboard-owned, so a late mouse leave cannot close it.
      onOpen("press");
      const links = panelLinks(panelRef.current);
      (target === "first" ? links[0] : links.at(-1))?.focus();
      pendingFocus.current = null;
      return;
    }
    onOpen("press");
  };

  const onTriggerKeyDown = (event: KeyboardEvent<HTMLAnchorElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp" || (event.key === " " && !isOpen)) {
      event.preventDefault();
      openAndFocus(event.key === "ArrowUp" ? "last" : "first");
    }
  };

  const onTriggerPointerDown = (event: PointerEvent<HTMLAnchorElement>) => {
    press.current = { openAtPress: isOpen, pointerType: event.pointerType };
  };

  const onTriggerClick = (event: MouseEvent<HTMLAnchorElement>) => {
    const pressed = press.current;
    press.current = null;
    // Modified and middle clicks open the link elsewhere and leave the panel alone.
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    const isKeyboard = event.detail === 0;
    const action = megaTriggerClickAction({
      isOpen,
      openAtPress: pressed?.openAtPress ?? isOpen,
      pointerType: isKeyboard ? null : (pressed?.pointerType ?? null),
    });
    // A placeholder link has nowhere to go, so it only ever opens its panel.
    if (action === "navigate" && !isPlaceholderMenuUrl(item.url)) {
      onClose();
      return;
    }
    event.preventDefault();
    if (isKeyboard) openAndFocus("first");
    else onOpen("press");
  };

  const onPanelKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const panel = panelRef.current;
    if (!panel) return;
    if (event.key === "Escape") {
      event.stopPropagation();
      triggerRef.current?.focus();
      onClose();
      return;
    }
    const { key } = event;
    if (key !== "ArrowDown" && key !== "ArrowUp" && key !== "Home" && key !== "End") return;
    event.preventDefault();
    const flyout = document.activeElement?.closest<HTMLElement>("[data-flyout]");
    const links = flyout && panel.contains(flyout) ? panelLinks(flyout, true) : panelLinks(panel);
    const current = links.indexOf(document.activeElement as HTMLElement);
    links[nextPanelIndex(key, current, links.length)]?.focus();
  };

  const isMega = megaPanel !== undefined;

  const onPanelClick = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target instanceof Element && event.target.closest("a[href]")) onClose();
  };

  return (
    <li
      className={cn("flex h-full items-center", !isMega && "relative")}
      onBlur={(event) => {
        const node = itemRef.current;
        if (!isOpen || !node || node.contains(event.relatedTarget)) return;
        // A click on the panel's blank space blurs to nothing while the pointer is still inside.
        if (!event.relatedTarget && node.matches(":hover")) return;
        onClose();
      }}
      onMouseEnter={() => onOpen("hover")}
      onMouseLeave={() => {
        if (!panelRef.current?.contains(document.activeElement)) onHoverEnd();
      }}
      ref={itemRef}
    >
      <MenuLink
        aria-controls={panelId}
        // Liquid marks a mega trigger current but not a plain dropdown's.
        aria-current={isMega ? ariaCurrent : undefined}
        aria-expanded={isOpen}
        aria-haspopup="true"
        className={TRIGGER_CLASS}
        data-open={isOpen}
        onClick={onTriggerClick}
        onKeyDown={onTriggerKeyDown}
        onPointerDown={onTriggerPointerDown}
        ref={triggerRef}
        url={item.url}
      >
        {item.title}
        <ChevronDown
          aria-hidden="true"
          className="size-4 transition-transform data-[open=true]:rotate-180 motion-reduce:transition-none"
          data-open={isOpen}
        />
      </MenuLink>
      <div
        className={cn(
          // Visibility flips at once on open, so focus can move into the panel in the same frame; it lags only on close.
          "invisible absolute top-full z-10 border-border bg-background text-foreground opacity-0 transition-[opacity,visibility,translate] duration-150 data-[open=true]:visible data-[open=true]:opacity-100 data-[open=true]:transition-[opacity,translate] motion-reduce:transition-none",
          isMega
            ? "inset-x-0 border-t shadow-md"
            : "start-1/2 min-w-50 -translate-x-1/2 border py-4 [--menu-row-hover:color-mix(in_srgb,var(--foreground)_8%,var(--background))] rtl:translate-x-1/2",
        )}
        data-open={isOpen}
        // Over a hero the header's colours turn to white on a band; the panel keeps the header's own scheme.
        data-scheme={shopConfig.header.colorScheme}
        inert={!isOpen}
        id={panelId}
        onClick={onPanelClick}
        onKeyDown={onPanelKeyDown}
        ref={panelRef}
      >
        {isMega ? megaPanel : <DropdownPanel item={item} />}
      </div>
    </li>
  );
}

/** Arrow-key stops: a panel's links outside dropdown flyouts, or the links of one flyout. */
function panelLinks(panel: HTMLElement, isFlyout = false): HTMLElement[] {
  const selector = isFlyout ? "a[href]" : "a[href]:not([data-flyout] a)";
  return Array.from(panel.querySelectorAll<HTMLElement>(selector));
}

const DROPDOWN_LINK_CLASS = cn(
  "block px-6 py-2 text-sm whitespace-nowrap decoration-transparent underline underline-offset-4 transition-colors hover:bg-(--menu-row-hover) hover:decoration-current focus-visible:bg-(--menu-row-hover) motion-reduce:transition-none",
  "-outline-offset-2 outline-current focus-visible:outline-2 focus-visible:outline-solid",
);

const DROPDOWN_LIST_CLASS =
  "grid min-w-50 border border-border bg-background py-4 text-foreground shadow-md";

/** Liquid's plain dropdown: second-level links, each with its third level in a flyout beside it. */
function DropdownPanel({ item }: { item: MenuItem }) {
  const [flyoutId, setFlyoutId] = useState<string | null>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const press = useRef<{ openAtPress: boolean; pointerType: string } | null>(null);

  const openFlyout = (id: string) => {
    flushSync(() => setFlyoutId(id));
    listRef.current
      ?.querySelector<HTMLElement>(`[data-flyout="${CSS.escape(id)}"] a[href]`)
      ?.focus();
  };

  return (
    <ul className="grid" ref={listRef}>
      {item.items.map((child) => {
        if (child.items.length === 0) {
          return (
            <li key={child.id}>
              <MenuLink className={DROPDOWN_LINK_CLASS} url={child.url}>
                {child.title}
              </MenuLink>
            </li>
          );
        }
        const isOpen = flyoutId === child.id;
        return (
          <li
            className="group/flyout relative"
            data-open={isOpen}
            key={child.id}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) setFlyoutId(null);
            }}
            onMouseEnter={() => setFlyoutId(child.id)}
            onMouseLeave={() => setFlyoutId(null)}
          >
            <MenuLink
              aria-expanded={isOpen}
              className={cn(
                DROPDOWN_LINK_CLASS,
                "flex items-center justify-between gap-2 group-data-[open=true]/flyout:bg-(--menu-row-hover)",
              )}
              onClick={(event: MouseEvent<HTMLAnchorElement>) => {
                const pressed = press.current;
                press.current = null;
                if (
                  event.button !== 0 ||
                  event.metaKey ||
                  event.ctrlKey ||
                  event.shiftKey ||
                  event.altKey
                ) {
                  return;
                }
                // Touch fires mouseenter before click, so a tap judges the flyout by its state at press.
                const action = megaTriggerClickAction({
                  isOpen,
                  openAtPress: pressed?.openAtPress ?? isOpen,
                  pointerType: event.detail === 0 ? null : (pressed?.pointerType ?? null),
                });
                if (action === "navigate" && !isPlaceholderMenuUrl(child.url)) return;
                event.preventDefault();
                // The panel closes on any link click, and Link's own preventDefault rules out checking for it there.
                event.stopPropagation();
                setFlyoutId(child.id);
              }}
              onKeyDown={(event: KeyboardEvent<HTMLAnchorElement>) => {
                if (event.key !== "ArrowRight") return;
                event.preventDefault();
                event.stopPropagation();
                openFlyout(child.id);
              }}
              onPointerDown={(event: PointerEvent<HTMLAnchorElement>) => {
                press.current = { openAtPress: isOpen, pointerType: event.pointerType };
              }}
              url={child.url}
            >
              {child.title}
              <ChevronRight
                aria-hidden="true"
                className="size-4 shrink-0 opacity-60 rtl:-scale-x-100"
              />
            </MenuLink>
            <ul
              aria-label={child.title}
              className={cn(
                DROPDOWN_LIST_CLASS,
                "invisible absolute start-[calc(100%-1px)] -top-4 z-10 opacity-0 group-data-[open=true]/flyout:visible group-data-[open=true]/flyout:opacity-100",
              )}
              data-flyout={child.id}
              onKeyDown={(event) => {
                if (event.key !== "ArrowLeft") return;
                event.preventDefault();
                event.stopPropagation();
                setFlyoutId(null);
                event.currentTarget.parentElement
                  ?.querySelector<HTMLElement>(":scope > a")
                  ?.focus();
              }}
            >
              {child.items.map((grandchild) => (
                <li key={grandchild.id}>
                  <MenuLink className={DROPDOWN_LINK_CLASS} url={grandchild.url}>
                    {grandchild.title}
                  </MenuLink>
                </li>
              ))}
            </ul>
          </li>
        );
      })}
    </ul>
  );
}
