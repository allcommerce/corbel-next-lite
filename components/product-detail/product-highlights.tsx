/** Liquid's product-highlights snippet: a checked list from product.highlights, nothing at all when it is empty. */
export function ProductHighlights({ items }: { items: string[] | undefined }) {
  // Product details cached before this field existed carry no `highlights`.
  if (!items?.length) return null;
  return (
    <ul
      className="m-0 flex list-none flex-col gap-2 p-0"
      data-slot="product-highlights"
      role="list"
    >
      {items.map((item, index) => (
        <li
          className="flex items-start gap-3 text-sm leading-normal text-muted-foreground"
          key={`${index}-${item}`}
        >
          <svg
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0 text-foreground"
            fill="none"
            focusable="false"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.25}
            viewBox="0 0 24 24"
          >
            <path d="M20 6 9 17l-5-5" vectorEffect="non-scaling-stroke" />
          </svg>
          <span className="flex-1">{item}</span>
        </li>
      ))}
    </ul>
  );
}
