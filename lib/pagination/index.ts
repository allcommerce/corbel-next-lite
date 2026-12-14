/**
 * Page links for a pager of at most five slots, as Shopify's paginate parts: first and last page stay,
 * the rest folds into gaps (null) so a 390px row never overflows.
 */
export function paginationParts(page: number, pages: number): (number | null)[] {
  if (pages <= 5) return Array.from({ length: pages }, (_, index) => index + 1);
  if (page <= 3) return [1, 2, 3, null, pages];
  if (page >= pages - 2) return [1, null, pages - 2, pages - 1, pages];
  return [1, null, page, null, pages];
}
