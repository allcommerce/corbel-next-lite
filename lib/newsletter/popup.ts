/** localStorage key holding the time (ms) until which the popup stays closed. */
export const POPUP_DISMISSED_KEY = "corbel:newsletter-popup-dismissed-until";

const DAY_MS = 24 * 60 * 60 * 1000;

export function popupDismissedUntil(now: number, days: number): string {
  return String(now + days * DAY_MS);
}

/** True while a stored dismissal has not expired; unreadable values count as not dismissed. */
export function isPopupDismissed(stored: string | null, now: number): boolean {
  const until = Number(stored);
  return Number.isFinite(until) && until > now;
}

/** True once the visitor has scrolled `percent` of the scrollable page. */
export function hasScrolledPast(
  percent: number,
  {
    documentHeight,
    scrollY,
    viewportHeight,
  }: { documentHeight: number; scrollY: number; viewportHeight: number },
): boolean {
  const scrollable = documentHeight - viewportHeight;
  if (scrollable <= 0) return true;
  return (scrollY / scrollable) * 100 >= percent;
}

/** Another open modal: Base UI marks a closing popup data-ending-style, and kept-mounted ones closed. */
export const OPEN_DIALOG_SELECTOR =
  '[role="dialog"]:not([data-closed]):not([data-ending-style]):not([hidden]), [role="alertdialog"]:not([data-closed]):not([hidden])';
