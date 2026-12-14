import { cn } from "cn";
import type { ComponentProps } from "react";

export function Page({ children, className, ...props }: ComponentProps<"div">) {
  return (
    <div className={cn("pt-10 pb-[clamp(56px,6vw,80px)]", className)} {...props}>
      {children}
    </div>
  );
}
