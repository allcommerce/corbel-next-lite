export function PlaySolidIcon({ className = "size-3/4" }: { className?: string }) {
  return (
    <svg aria-hidden="true" className={className} fill="currentColor" viewBox="0 0 24 24">
      <path d="M8.5 6.7Q8.5 5.5 9.51 6.15L17.49 11.35Q18.5 12 17.49 12.65L9.51 17.85Q8.5 18.5 8.5 17.3Z" />
    </svg>
  );
}

export function Model3dIcon() {
  return (
    <svg
      aria-hidden="true"
      className="size-3/4"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.25}
      viewBox="0 0 24 24"
    >
      <path d="M12 2.5l8 4.5v9l-8 4.5-8-4.5v-9z" vectorEffect="non-scaling-stroke" />
      <path d="M12 12l8-4.5M12 12v9M12 12L4 7.5" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function CloseIcon() {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.25}
      viewBox="0 0 24 24"
    >
      <path d="M18 6 6 18" vectorEffect="non-scaling-stroke" />
      <path d="m6 6 12 12" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function PauseSolidIcon({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" className={className} fill="currentColor" viewBox="0 0 24 24">
      <rect height="14" rx="1.25" width="2.5" x="7.5" y="5" />
      <rect height="14" rx="1.25" width="2.5" x="14" y="5" />
    </svg>
  );
}

/** Liquid's chevron-left / chevron-right sprite icons. */
export function ChevronIcon({
  className,
  direction,
}: {
  className?: string;
  direction: "next" | "previous";
}) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.25}
      viewBox="0 0 24 24"
    >
      <path
        d={direction === "next" ? "m9 18 6-6-6-6" : "m15 18-6-6 6-6"}
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

export function ChevronDownIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.25}
      viewBox="0 0 24 24"
    >
      <path d="m6 9 6 6 6-6" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
