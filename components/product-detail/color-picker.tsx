import { cn } from "cn";
import type { ComponentProps } from "react";

import { Link } from "@/components/ui/link";
import { Swatch } from "@/components/ui/swatch";
import { optionValueColor } from "@/lib/product";
import type { OptionGroupState } from "@/lib/product/types";

import { CARD_OPTION_LABEL_CLASS } from "./option-picker";

interface ColorPickerProps extends ComponentProps<"div"> {
  /** Liquid's FBT card swatches: an uppercase "Name:" label over 22px dots, 24px on phones. */
  card?: boolean;
  compact?: boolean;
  hideImages?: boolean;
  onSelectValue?: (optionName: string, value: string) => void;
  option: OptionGroupState;
}

export function ColorPicker({
  card = false,
  compact = false,
  hideImages,
  onSelectValue,
  option,
  className,
  ...props
}: ColorPickerProps) {
  const selectedValue = option.values.find((value) => value.selected)?.name ?? "";
  const targets = !card && !compact;
  return (
    <div
      className={cn("grid", card ? "gap-0.5 md:gap-1" : compact ? "gap-2.5" : "gap-3", className)}
      {...props}
    >
      {card ? (
        <p className={CARD_OPTION_LABEL_CLASS}>{option.name}:</p>
      ) : (
        <p className={cn("flex items-baseline gap-2 text-sm font-medium text-foreground")}>
          {option.name}
          {selectedValue ? (
            <span className="font-normal text-muted-foreground">— {selectedValue}</span>
          ) : null}
        </p>
      )}
      <div
        className={cn(
          "flex flex-wrap",
          card ? "gap-x-1.25 gap-y-0.75 md:gap-2" : compact ? "gap-2.5" : TARGET_ROW_CLASS,
        )}
      >
        {option.values.map((value) => {
          const color = value.swatch?.color ?? optionValueColor(value.name);
          const imageUrl = hideImages
            ? undefined
            : value.swatch?.image || (color ? undefined : value.image);
          const swatchDot = (
            <Swatch
              className={card ? "size-6 data-[selected=true]:ring-offset-1 md:size-5.5" : undefined}
              color={color}
              image={imageUrl}
              label={value.name}
              selected={value.selected}
            />
          );
          const swatch =
            targets && !value.available ? (
              <span className="relative block">
                {swatchDot}
                <span aria-hidden className={SOLD_OUT_STRIKE_CLASS} />
              </span>
            ) : (
              swatchDot
            );
          if (!value.exists) {
            return (
              <button
                key={value.name}
                aria-label={`${option.name}: ${value.name} (unavailable)`}
                className={cn(
                  "block cursor-not-allowed",
                  targets ? cn(TARGET_CLASS, "opacity-55") : "opacity-40",
                )}
                disabled
                type="button"
              >
                {swatch}
              </button>
            );
          }
          return (
            <Link
              key={value.name}
              href={value.href}
              scroll={false}
              className={cn(
                "block cursor-pointer",
                targets && TARGET_CLASS,
                !value.available && (targets ? "opacity-55" : "opacity-40"),
              )}
              aria-label={`Select ${option.name}: ${value.name}${value.available ? "" : " (sold out)"}`}
              aria-current={value.selected ? "true" : undefined}
              onClick={
                onSelectValue && !value.crossProduct
                  ? (event) => {
                      event.preventDefault();
                      onSelectValue(option.name, value.name);
                    }
                  : undefined
              }
            >
              {swatch}
            </Link>
          );
        })}
      </div>
    </div>
  );
}

// Liquid's .swatches: 36px dots in 44px targets; the -4px margin keeps the dots on the column edge.
const TARGET_ROW_CLASS = "-m-1 gap-1 p-1";
const TARGET_CLASS = "size-11 p-1";
const SOLD_OUT_STRIKE_CLASS =
  "pointer-events-none absolute inset-0 rounded-full bg-[linear-gradient(135deg,transparent_calc(50%-1px),var(--muted-foreground)_calc(50%-1px),var(--muted-foreground)_calc(50%+1px),transparent_calc(50%+1px))]";
