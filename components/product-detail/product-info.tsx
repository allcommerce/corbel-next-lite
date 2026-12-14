import { cn } from "cn";
import type { ComponentProps } from "react";

import { isSizeOption, isSwatchOption } from "@/lib/product";
import type { OptionGroupState } from "@/lib/product/types";

import { ColorPicker } from "./color-picker";
import { OptionPicker } from "./option-picker";

interface ProductInfoOptionsProps extends ComponentProps<"div"> {
  compact?: boolean;
  hideImages?: boolean;
  onSelectValue?: (optionName: string, value: string) => void;
  options: OptionGroupState[];
  /** Liquid's product page rhythm: 24px under a colour or size group, 16px under any other picker. */
  productPage?: boolean;
}

function ProductInfoOptions({
  compact = false,
  hideImages,
  onSelectValue,
  options,
  productPage = false,
  className,
  ...props
}: ProductInfoOptionsProps) {
  // Shopify emits a synthetic Title/Default Title option for products with no variant axes — hide it.
  const isShopifyDefaultOption = (opt: OptionGroupState) =>
    opt.name === "Title" && opt.values.length === 1 && opt.values[0]?.name === "Default Title";
  const renderable = options.filter((opt) => !isShopifyDefaultOption(opt));
  if (renderable.length === 0) return null;

  // Liquid's variant picker keeps the product's option order, whatever each option draws as.
  return (
    <div data-slot="product-info-options" className={className} {...props}>
      <div className={cn("grid", compact ? "gap-2.5" : productPage ? "gap-4" : "gap-6")}>
        {renderable.map((option) =>
          option.values.length === 1 ? (
            <p key={option.name} className="text-sm font-medium text-foreground">
              {option.name}: <span className="text-foreground">{option.values[0]?.name}</span>
            </p>
          ) : isSwatchOption(option) ? (
            <ColorPicker
              className={productPage ? "pb-2" : undefined}
              compact={compact}
              key={option.name}
              hideImages={hideImages}
              onSelectValue={onSelectValue}
              option={option}
            />
          ) : (
            <OptionPicker
              className={productPage && isSizeOption(option) ? "pb-2" : undefined}
              compact={compact}
              key={option.name}
              onSelectValue={onSelectValue}
              option={option}
            />
          ),
        )}
      </div>
    </div>
  );
}

export { ProductInfoOptions };
