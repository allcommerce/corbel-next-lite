import { cn } from "cn";

interface SkeletonLineProps {
  barClassName: string;
  className: string;
}

/** One text line of the given type with a bar where the words go; the line height, not the bar, sets the row height. */
export function SkeletonLine({ barClassName, className }: SkeletonLineProps) {
  // Phrasing content only: a <div> here makes the HTML parser close the <p> and spill the bar out of the line.
  return (
    <p aria-hidden="true" className={className}>
      <span className={cn("inline-flex items-center", barClassName)}>
        {"​"}
        <span className="block h-[0.8em] w-full animate-pulse rounded-md bg-accent" />
      </span>
    </p>
  );
}
