import { cn } from "cn";
import type { ComponentProps } from "react";

import { Link } from "@/components/ui/link";
import { isSizeOption } from "@/lib/product";
import type { OptionGroupState } from "@/lib/product/types";

interface OptionPickerProps extends ComponentProps<"div"> {
  /** Liquid's FBT card picker: an uppercase "Name:" label over small pills. */
  card?: boolean;
  compact?: boolean;
  onSelectValue?: (optionName: string, value: string) => void;
  option: OptionGroupState;
}

/** The small option label of Liquid's FBT cards, shared by its pill and swatch pickers. */
export const CARD_OPTION_LABEL_CLASS =
  "text-[0.5625rem] font-medium tracking-[0.04em] text-muted-foreground uppercase md:text-xs";

export function OptionPicker({
  card = false,
  compact = false,
  onSelectValue,
  option,
  className,
  ...props
}: OptionPickerProps) {
  const isSize = !card && isSizeOption(option);
  const selectedValue = option.values.find((value) => value.selected)?.name ?? "";
  return (
    <div
      className={cn(
        "grid",
        card ? "gap-0.5 md:gap-1" : compact ? "gap-2.5" : isSize ? "gap-3" : "gap-2",
        className,
      )}
      data-slot="option-picker"
      {...props}
    >
      {card ? (
        <p className={CARD_OPTION_LABEL_CLASS}>{option.name}:</p>
      ) : isSize ? (
        <p className={cn("flex items-baseline gap-2 text-sm font-medium text-foreground")}>
          {option.name}
          {selectedValue ? (
            <span className="font-normal text-muted-foreground">— {selectedValue}</span>
          ) : null}
        </p>
      ) : (
        <p className="text-sm font-medium text-foreground">{option.name}</p>
      )}
      <div className={cn("flex flex-wrap", card ? "gap-0.75 md:gap-1" : "gap-2")}>
        {option.values.map((value) => {
          const soldOut = !value.exists || !value.available;
          const classes = cn(
            "inline-flex items-center justify-center rounded-lg border text-center transition-colors",
            card
              ? "min-h-6 min-w-6 px-1 py-0.5 text-xs leading-[1.2] font-medium md:min-w-7"
              : "text-sm",
            !card &&
              (isSize
                ? "min-w-14 px-4 py-2 leading-normal"
                : "min-w-12 px-3 font-medium leading-none"),
            !card && !isSize && (compact ? "h-8" : "h-10"),
            value.selected
              ? "border-foreground bg-foreground text-background theme-dark:border-brand theme-dark:bg-brand theme-dark:text-brand-foreground"
              : "border-border text-foreground hover:border-foreground",
            soldOut && "line-through",
            soldOut && !value.selected && "text-muted-foreground",
            !value.exists && "cursor-not-allowed hover:border-border",
          );

          if (!value.exists) {
            return (
              <button
                key={value.name}
                aria-label={`${option.name}: ${value.name} (unavailable)`}
                className={classes}
                disabled
                type="button"
              >
                {value.name}
              </button>
            );
          }

          return (
            <Link
              key={value.name}
              href={value.href}
              scroll={false}
              className={classes}
              aria-current={value.selected ? "true" : undefined}
              aria-label={value.available ? undefined : `${option.name}: ${value.name} (sold out)`}
              onClick={
                onSelectValue && !value.crossProduct
                  ? (event) => {
                      event.preventDefault();
                      onSelectValue(option.name, value.name);
                    }
                  : undefined
              }
            >
              {value.name}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
