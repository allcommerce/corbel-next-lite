/**
 * Liquid's snippets/header-menu-fit.liquid: a menu too long for the room between the logo and the icons (less the
 * menu's 32px margins on each side) takes a full-width row under them (`data-nav-row`). `margin` below 1 keeps
 * headroom while the menu is still in the fallback font. Self-contained, because the header also inlines its source
 * so the first decision lands before the first paint; elements are looked up on every pass as a remount replaces them.
 */
export function fitHeaderMenu(margin: number): boolean {
  const actions = document.querySelector<HTMLElement>('[data-slot="header-actions"]');
  const row = actions?.parentElement;
  const list = row?.querySelector<HTMLElement>('nav[aria-label="Main"] ul');
  if (!actions || !row || !list) return false;
  let wraps = false;
  const items = list.children;
  if (window.matchMedia("(min-width: 1024px)").matches && items.length > 1) {
    let need = (Number.parseFloat(getComputedStyle(list).columnGap) || 0) * (items.length - 1);
    for (const item of Array.from(items)) need += item.getBoundingClientRect().width;
    const style = getComputedStyle(row);
    const room =
      row.clientWidth -
      Number.parseFloat(style.paddingLeft) -
      Number.parseFloat(style.paddingRight) -
      (row.firstElementChild?.getBoundingClientRect().width ?? 0) -
      actions.getBoundingClientRect().width -
      64;
    wraps = need > room * margin;
  }
  row.toggleAttribute("data-nav-row", wraps);
  return wraps;
}

/** Whether the header already has its menu row. */
export function headerMenuWraps(): boolean {
  return Boolean(
    document
      .querySelector('[data-slot="header-actions"]')
      ?.parentElement?.hasAttribute("data-nav-row"),
  );
}

/** Margin while the web font is still loading, as Liquid's first measurement. */
export const FALLBACK_FONT_MARGIN = 0.88;

/** The inline first-paint pass: only the decision, no listeners (HeaderMenuFit owns those). */
export const MENU_FIT_SCRIPT = `(${fitHeaderMenu.toString()})(${FALLBACK_FONT_MARGIN});`;
