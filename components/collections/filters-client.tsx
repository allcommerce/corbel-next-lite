"use client";

import {
  type CollectionState,
  filterEquals,
  getFilterRemovalUrl,
  isFilterInputActive,
  serializeCollectionParams,
} from "@shopify/hydrogen";
import { useCollection, useCollectionActions } from "@shopify/hydrogen/react";
import { cn } from "cn";
import { CheckIcon, ChevronDownIcon, LoaderCircleIcon, XIcon } from "lucide-react";
import { useSearchParams } from "next/navigation";
import {
  type KeyboardEvent,
  type MouseEventHandler,
  type ReactElement,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Link } from "@/components/ui/link";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Swatch } from "@/components/ui/swatch";
import { Switch } from "@/components/ui/switch";
import {
  FILTER_SHEET_REQUESTED_ATTRIBUTE,
  parseFilterInput,
  requestFilterSheet,
} from "@/lib/collections";
import { shopConfig } from "@/lib/config";
import {
  getActiveFilterBadges,
  inStockValue,
  isAvailabilityFilter,
  pricePlaceholders,
  syncPriceDrafts,
  withPriceFilter,
} from "@/lib/filters";
import type { Filter, PriceRange } from "@/lib/filters/types";
import { formatCurrencySymbol, formatPrice } from "@/lib/money";

import { FilterLinesIcon } from "./filter-lines-icon";
import { FILTER_TOGGLE_CLASS_NAME, FILTER_TOGGLE_LABEL_CLASS_NAME } from "./filter-toggle";

interface FilterSheetProps {
  children: ReactNode;
  label: string;
  trigger: ReactElement;
}

interface PendingFilterSheetTriggerProps {
  className?: string;
}

/** The Filters button while the toolbar streams in: a press shows a spinner, and the drawer opens when it arrives. */
export function PendingFilterSheetTrigger({ className }: PendingFilterSheetTriggerProps) {
  const [requested, setRequested] = useState(false);
  return (
    <button
      aria-busy={requested || undefined}
      className={cn(FILTER_TOGGLE_CLASS_NAME, className)}
      data-filter-sheet-trigger
      onClick={() => {
        requestFilterSheet();
        setRequested(true);
      }}
      type="button"
    >
      <FilterLinesIcon />
      <span className={FILTER_TOGGLE_LABEL_CLASS_NAME}>Filters</span>
      {requested ? (
        <LoaderCircleIcon
          aria-hidden="true"
          className="size-4 animate-spin text-muted-foreground motion-reduce:animate-none"
        />
      ) : null}
    </button>
  );
}

export function FilterSheet({ children, label, trigger }: FilterSheetProps) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const root = document.documentElement;
    if (!root.hasAttribute(FILTER_SHEET_REQUESTED_ATTRIBUTE)) return;
    root.removeAttribute(FILTER_SHEET_REQUESTED_ATTRIBUTE);
    // oxlint-disable-next-line react/set-state-in-effect -- reads a press recorded in the DOM before hydration; opening in the first render would mismatch the server HTML.
    setOpen(true);
  }, []);
  return (
    <Sheet
      onOpenChange={(next) => {
        document.documentElement.removeAttribute(FILTER_SHEET_REQUESTED_ATTRIBUTE);
        setOpen(next);
      }}
      open={open}
    >
      <SheetTrigger render={trigger} />
      <SheetContent
        className="gap-0 bg-background p-0"
        closeButton={false}
        overlayClassName="bg-foreground/45"
        side="left"
      >
        <div className="flex h-16 shrink-0 items-center justify-between gap-2 border-b border-border px-5 sm:px-6">
          <SheetTitle className="font-heading text-2xl leading-none font-normal">
            {label}
          </SheetTitle>
          <SheetClose
            aria-label={`Close ${label.toLowerCase()}`}
            className="-mr-3 flex size-11 cursor-pointer items-center justify-center text-muted-foreground transition-colors hover:text-foreground"
          >
            <XIcon className="size-5" />
          </SheetClose>
        </div>
        {/* The footer carries the sheet's Clear all, so the badge row's copy is hidden here. */}
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-6 sm:px-6 [&_[data-slot=badge-row-clear]]:hidden [&_[data-slot=filter-option]]:min-h-11 [&_[data-slot=filter-option]]:py-2">
          {children}
        </div>
        <div className="flex shrink-0 items-center gap-5 border-t border-border px-5 py-4 sm:px-6">
          <ClearFiltersLink />
          <SheetClose render={<Button className="h-12 flex-1 justify-center" variant="filled" />}>
            Show results
          </SheetClose>
        </div>
      </SheetContent>
    </Sheet>
  );
}

interface CollectionFilterSidebarProps {
  filters: Filter[];
  /** Where the store lists its price filter among `filters`; Liquid renders the groups in that order. */
  pricePosition?: number;
  priceRange?: PriceRange;
}

export function CollectionFilterSidebar({
  filters,
  pricePosition = 0,
  priceRange,
}: CollectionFilterSidebarProps) {
  const state = useCollection();
  const actions = useCollectionActions();
  const priceFilter = state.filters.find((filter) => filter.price)?.price;
  const priceMin = priceFilter?.min ?? null;
  const priceMax = priceFilter?.max ?? null;
  const priceKey = `${priceMin ?? ""}:${priceMax ?? ""}`;
  const applied = {
    key: priceKey,
    max: priceMax?.toString() ?? "",
    min: priceMin?.toString() ?? "",
  };
  const [priceInputs, setPriceInputs] = useState(applied);
  const [localCommitKey, setLocalCommitKey] = useState<string | null>(null);
  const synced = syncPriceDrafts(priceInputs, applied, localCommitKey);
  const shownInputs = synced.drafts;
  if (shownInputs !== priceInputs) setPriceInputs(shownInputs);
  if (synced.commitKey !== localCommitKey) setLocalCommitKey(synced.commitKey);
  const minInput = shownInputs.min;
  const maxInput = shownInputs.max;
  const currentParams = serializeCollectionParams(state);
  const isPending = state.status === "loading";
  const fieldId = useId();
  const placeholders = priceRange ? pricePlaceholders(priceRange) : { max: "", min: "0" };
  const applyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // The debounced commit runs after other facets may have changed, so it reads the filters then.
  const filtersRef = useRef(state.filters);
  const cancelPriceCommit = () => {
    if (applyTimer.current) clearTimeout(applyTimer.current);
    applyTimer.current = null;
  };
  const hadFilters = useRef(state.filters.length > 0);
  useEffect(() => {
    filtersRef.current = state.filters;
    // Clear all empties the filters; a price typed before it must not bring one back.
    if (hadFilters.current && state.filters.length === 0) cancelPriceCommit();
    hadFilters.current = state.filters.length > 0;
  }, [state.filters]);
  useEffect(() => cancelPriceCommit, []);
  // Liquid applies a price on the field's change event (blur or Enter), debounced, with no apply button.
  const commitPrice = () => {
    const min = parsePriceValue(minInput);
    const max = parsePriceValue(maxInput);
    if (min === priceMin && max === priceMax) return;
    cancelPriceCommit();
    applyTimer.current = setTimeout(() => {
      applyTimer.current = null;
      setLocalCommitKey(`${min ?? ""}:${max ?? ""}`);
      actions.setFilters(withPriceFilter(filtersRef.current, min, max));
    }, PRICE_APPLY_DELAY_MS);
  };
  const priceSection = priceRange ? (
    <FilterSection title="Price">
      <div className="grid grid-cols-2 gap-2 pb-4">
        <PriceField
          currencyCode={priceRange.currencyCode}
          id={`${fieldId}-min`}
          label="From"
          onChange={(min) => {
            cancelPriceCommit();
            setPriceInputs((prev) => ({ ...prev, min }));
          }}
          onCommit={commitPrice}
          placeholder={placeholders.min}
          value={minInput}
        />
        <PriceField
          currencyCode={priceRange.currencyCode}
          id={`${fieldId}-max`}
          label="To"
          onChange={(max) => {
            cancelPriceCommit();
            setPriceInputs((prev) => ({ ...prev, max }));
          }}
          onCommit={commitPrice}
          placeholder={placeholders.max}
          value={maxInput}
        />
      </div>
    </FilterSection>
  ) : null;

  const renderGroup = (filter: Filter) =>
    filter.values.length === 0 ? null : (
      <FilterSection key={filter.id} title={filter.label}>
        {isAvailabilityFilter(filter) ? (
          <InStockSwitch
            checked={isFilterInputActive(state.filters, inStockValue(filter)?.input ?? "")}
            disabled={!inStockValue(filter)}
            onCheckedChange={() => {
              const value = inStockValue(filter);
              if (value) actions.toggleFilterInput(value.input);
            }}
          />
        ) : (
          <FilterValues
            values={filter.values.map((value) => {
              const isSelected = isFilterInputActive(state.filters, value.input);
              const toggle: MouseEventHandler<HTMLAnchorElement> = (event) => {
                event.preventDefault();
                actions.toggleFilterInput(value.input);
              };
              return {
                node:
                  filter.presentation === "swatch" ? (
                    <FilterSwatchOption
                      key={value.id}
                      count={value.count}
                      filterLabel={filter.label}
                      href={buildToggleHref(state, value.input)}
                      label={value.label}
                      onClick={toggle}
                      selected={isSelected}
                      swatch={value.swatch}
                    />
                  ) : (
                    <FilterOption
                      key={value.id}
                      count={value.count}
                      href={buildToggleHref(state, value.input)}
                      label={value.label}
                      pending={isPending && isSelected}
                      selected={isSelected}
                      onClick={toggle}
                    />
                  ),
                selected: isSelected,
              };
            })}
          />
        )}
      </FilterSection>
    );

  return (
    <div className="flex flex-col">
      <ActiveFilterBadges filters={filters} priceRange={priceRange} />

      {filters.slice(0, pricePosition).map(renderGroup)}
      {priceSection}
      {filters.slice(pricePosition).map(renderGroup)}
    </div>
  );
}

interface ActiveFilterBadgesProps {
  filters: Filter[];
  priceRange?: PriceRange;
  /** Off where a Clear all link already sits nearby, as in the toolbar. */
  showClear?: boolean;
}

/** One removable chip per applied filter value and price range; nothing while no filter applies. */
export function ActiveFilterBadges({
  filters,
  priceRange,
  showClear = true,
}: ActiveFilterBadgesProps) {
  const state = useCollection();
  const actions = useCollectionActions();
  const priceFilter = state.filters.find((filter) => filter.price)?.price;
  const activeBadges = getActiveFilterBadges(filters, state.filters);
  if (activeBadges.length === 0 && !priceFilter) return null;
  const currentParams = serializeCollectionParams(state);
  return (
    <div className="flex flex-wrap items-center gap-1.5" data-slot="active-filter-badges">
      {activeBadges.map((badge) => {
        const filter = parseFilterInput(
          findFilterInput(filters, badge.paramKey, badge.value) ?? "",
        );
        return (
          <FilterBadge
            key={`${badge.paramKey}-${badge.value}`}
            href={filter ? getFilterRemovalUrl(currentParams, filter) : undefined}
            label={badge.label}
            onRemove={() => filter && actions.toggleFilter(filter)}
          />
        );
      })}
      {priceFilter ? (
        <FilterBadge
          href={getFilterRemovalUrl(currentParams, { price: priceFilter })}
          label={formatPriceRangeLabel(
            priceFilter.min ?? null,
            priceFilter.max ?? null,
            priceRange?.currencyCode,
          )}
          onRemove={() => actions.setFilters(state.filters.filter((filter) => !filter.price))}
        />
      ) : null}
      {showClear ? <ClearFiltersLink className="ml-1" data-slot="badge-row-clear" /> : null}
    </div>
  );
}

/**
 * The no-JS Clear all address: the current query with the browse params swapped for their cleared form, so params the
 * browse state does not own (search's `q` and `type`) survive, and `page` goes as the list starts over.
 */
export function clearedFiltersSearch(
  current: string,
  browse: URLSearchParams,
  cleared: URLSearchParams,
): string {
  const params = new URLSearchParams(current);
  for (const key of new Set([...browse.keys(), "page"])) params.delete(key);
  for (const [key, value] of cleared) params.append(key, value);
  return params.toString();
}

interface ClearFiltersLinkProps {
  className?: string;
  "data-slot"?: string;
}

// Clears refinements only; the sort order stays.
export function ClearFiltersLink({ className, "data-slot": dataSlot }: ClearFiltersLinkProps) {
  const state = useCollection();
  const actions = useCollectionActions();
  const searchParams = useSearchParams();
  if (state.filters.length === 0) return null;
  const query = clearedFiltersSearch(
    searchParams.toString(),
    serializeCollectionParams(state),
    serializeCollectionParams({ ...state, filters: [] }),
  );
  return (
    <Link
      className={cn(
        "inline-flex min-h-11 cursor-pointer items-center text-sm font-medium text-foreground underline underline-offset-4 transition-colors hover:text-muted-foreground",
        className,
      )}
      data-slot={dataSlot}
      href={query ? `?${query}` : "?"}
      scroll={false}
      onClick={(event) => {
        event.preventDefault();
        actions.setFilters([]);
      }}
    >
      Clear all
    </Link>
  );
}

interface FilterSectionProps {
  children: ReactNode;
  title: string;
}

function FilterSection({ children, title }: FilterSectionProps) {
  return (
    <details className="border-b border-border last:border-b-0" open>
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 py-4 text-xs font-medium tracking-[0.1em] text-muted-foreground uppercase [&::-webkit-details-marker]:hidden">
        {title}
        <ChevronDownIcon
          aria-hidden="true"
          className="size-3.5 shrink-0 transition-transform motion-reduce:transition-none [[open]>summary>&]:rotate-180"
        />
      </summary>
      <div className="flex flex-col gap-2 pb-4">{children}</div>
    </details>
  );
}

interface FilterBadgeProps {
  href?: string;
  label: string;
  onRemove: () => void;
}

function FilterBadge({ href, label, onRemove }: FilterBadgeProps) {
  const className =
    "inline-flex cursor-pointer items-center gap-1 rounded-full bg-primary/15 px-2.5 py-1 text-xs font-semibold text-primary transition-colors hover:bg-primary/25";
  const content = (
    <>
      {label}
      <XIcon className="size-3" />
    </>
  );
  const removeLabel = `Remove filter: ${label}`;
  if (!href) {
    return (
      <button aria-label={removeLabel} className={className} onClick={onRemove} type="button">
        {content}
      </button>
    );
  }
  return (
    <Link
      aria-label={removeLabel}
      className={className}
      href={href}
      scroll={false}
      onClick={(event) => {
        event.preventDefault();
        onRemove();
      }}
    >
      {content}
    </Link>
  );
}

interface FilterOptionProps {
  count?: number;
  href: string;
  label: string;
  onClick: MouseEventHandler<HTMLAnchorElement>;
  pending: boolean;
  selected: boolean;
}

function FilterOption({ count, href, label, onClick, pending, selected }: FilterOptionProps) {
  return (
    <Link
      aria-pressed={selected}
      href={href}
      onKeyDown={pressOnSpace}
      role="button"
      data-selected={selected}
      data-slot="filter-option"
      className="group/option flex cursor-pointer items-center gap-3 py-1 text-left text-sm leading-[1.6] text-foreground transition-colors hover:text-primary"
      onClick={onClick}
    >
      <span
        aria-hidden="true"
        className="flex size-4 shrink-0 items-center justify-center rounded-xs border border-input group-data-[selected=true]/option:border-foreground group-data-[selected=true]/option:bg-foreground group-data-[selected=true]/option:text-background"
        data-slot="filter-checkbox"
      >
        {pending ? (
          <LoaderCircleIcon className="size-3 animate-spin motion-reduce:animate-none" />
        ) : selected ? (
          <CheckIcon className="size-3" />
        ) : null}
      </span>
      <span className="min-w-0 wrap-anywhere">{label}</span>
      {count !== undefined && (
        <span className="ms-auto shrink-0 text-xs text-muted-foreground">({count})</span>
      )}
    </Link>
  );
}

const FILTER_VALUES_SHOWN = 8;

interface FilterValuesProps {
  values: Array<{ node: ReactNode; selected: boolean }>;
}

// Liquid's facet-filter-options: the first 8 values, then the rest behind a toggle that follows them, open while one is applied.
function FilterValues({ values }: FilterValuesProps) {
  const folded = values.slice(FILTER_VALUES_SHOWN);
  // Null until the shopper clicks: the fold starts open when a folded value is applied, and Show less still folds it.
  const [expanded, setExpanded] = useState<boolean | null>(null);
  const moreId = useId();
  const open = expanded ?? folded.some((value) => value.selected);
  return (
    <div className="flex flex-col gap-2">
      {values.slice(0, FILTER_VALUES_SHOWN).map((value) => value.node)}
      {folded.length > 0 ? (
        <>
          <div className="flex flex-col gap-2" hidden={!open} id={moreId}>
            {folded.map((value) => value.node)}
          </div>
          <button
            aria-controls={moreId}
            aria-expanded={open}
            className="inline-flex min-h-11 cursor-pointer items-center self-start text-sm text-muted-foreground underline underline-offset-4 transition-colors hover:text-foreground"
            onClick={() => setExpanded(!open)}
            type="button"
          >
            {open ? "Show less" : `Show more (${folded.length})`}
          </button>
        </>
      ) : null}
    </div>
  );
}

interface FilterSwatchOptionProps {
  count: number;
  filterLabel: string;
  href: string;
  label: string;
  onClick: MouseEventHandler<HTMLAnchorElement>;
  selected: boolean;
  swatch?: { color?: string; image?: string };
}

function FilterSwatchOption({
  count,
  filterLabel,
  href,
  label,
  onClick,
  selected,
  swatch,
}: FilterSwatchOptionProps) {
  return (
    <Link
      aria-label={`Filter by ${filterLabel}: ${label}`}
      aria-pressed={selected}
      className="flex cursor-pointer items-center gap-3 py-1 text-sm leading-[1.6] text-foreground transition-colors hover:text-primary"
      data-selected={selected}
      data-slot="filter-option"
      href={href}
      onClick={onClick}
      onKeyDown={pressOnSpace}
      role="button"
      scroll={false}
    >
      <Swatch
        className="size-6 after:inset-ring-input"
        color={swatch?.color}
        image={swatch?.image}
        label={label}
        selected={selected}
      />
      <span className={cn("min-w-0 wrap-anywhere", selected && "font-semibold")}>{label}</span>
      <span className="ms-auto shrink-0 text-xs text-muted-foreground">({count})</span>
    </Link>
  );
}

const PRICE_APPLY_DELAY_MS = 300;

interface PriceFieldProps {
  currencyCode?: string;
  id: string;
  label: string;
  onChange: (value: string) => void;
  onCommit: () => void;
  placeholder: string;
  value: string;
}

function PriceField({
  currencyCode,
  id,
  label,
  onChange,
  onCommit,
  placeholder,
  value,
}: PriceFieldProps) {
  return (
    <div className="grid min-w-0 gap-1">
      <label className="text-xs leading-[1.6] text-muted-foreground" htmlFor={id}>
        {label}
      </label>
      <div className="flex h-11 min-w-0 items-center gap-1 rounded-lg border border-input bg-transparent px-4 shadow-xs focus-within:border-ring">
        <span aria-hidden="true" className="text-base text-muted-foreground md:text-sm">
          {currencyCode ? formatCurrencySymbol(currencyCode) : null}
        </span>
        <Input
          autoComplete="off"
          className="h-auto border-0 bg-transparent px-0 text-end shadow-none outline-none focus-visible:ring-0 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          id={id}
          inputMode="decimal"
          min="0"
          onBlur={onCommit}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") onCommit();
          }}
          placeholder={placeholder}
          step="any"
          type="number"
          value={value}
        />
      </div>
    </div>
  );
}

interface InStockSwitchProps {
  checked: boolean;
  disabled: boolean;
  onCheckedChange: () => void;
}

function InStockSwitch({ checked, disabled, onCheckedChange }: InStockSwitchProps) {
  return (
    <label
      className="flex cursor-pointer items-center gap-3 text-sm leading-[1.6] text-foreground has-disabled:cursor-not-allowed"
      data-slot="filter-option"
    >
      <Switch checked={checked} disabled={disabled} onCheckedChange={onCheckedChange} />
      In Stock Only
    </label>
  );
}

// Filter links toggle in place, so they take the button role that `aria-pressed` needs, and buttons answer Space.
function pressOnSpace(event: KeyboardEvent<HTMLAnchorElement>) {
  if (event.key !== " ") return;
  event.preventDefault();
  event.currentTarget.click();
}

function buildToggleHref(
  state: Pick<CollectionState, "filters" | "reverse" | "sortKey">,
  input: string,
): string {
  const filter = parseFilterInput(input);
  if (!filter) return "?";
  const params = serializeCollectionParams(state);
  if (state.filters.some((current) => filterEquals(current, filter))) {
    return getFilterRemovalUrl(params, filter);
  }
  const next = serializeCollectionParams({ ...state, filters: [...state.filters, filter] });
  const query = next.toString();
  return query ? `?${query}` : "?";
}

function findFilterInput(filters: Filter[], key: string, value: string): string | undefined {
  return filters
    .find((filter) => filter.paramKey === key)
    ?.values.find((item) => item.value === value)?.input;
}

function formatPriceRangeLabel(
  min: number | null,
  max: number | null,
  currencyCode: string | undefined,
): string {
  const format = (value: number) =>
    currencyCode
      ? formatPrice({ amount: String(value), currencyCode })
      : new Intl.NumberFormat(shopConfig.localization.locale).format(value);
  if (min !== null && max !== null) return `${format(min)} - ${format(max)}`;
  if (min !== null) return `From ${format(min)}`;
  return `Up to ${format(max ?? 0)}`;
}

function parsePriceValue(value: string): number | null {
  if (!value) return null;
  const parsed = Number.parseFloat(value);
  return Number.isNaN(parsed) || parsed < 0 ? null : parsed;
}
