import { cn } from "cn";
import type { ComponentProps } from "react";

export function Prose({ className, ...props }: ComponentProps<"article">) {
  return (
    <article
      className={cn(
        "prose prose-neutral prose-headings:tracking-tight prose-p:text-pretty prose-h1:text-balance prose-h2:text-balance prose-h3:text-balance prose-img:h-auto prose-img:max-w-full prose-img:rounded-lg",
        className,
      )}
      {...props}
    />
  );
}
