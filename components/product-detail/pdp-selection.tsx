"use client";

import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
} from "react";

import { useProduct } from "@/lib/product/client";
import type { ProductFormVariant } from "@/lib/product/types";

interface PdpSelection {
  variant: ProductFormVariant | undefined;
}

const EMPTY_SELECTION: PdpSelection = { variant: undefined };

export function createSelectionStore() {
  let current = EMPTY_SELECTION;
  const listeners = new Set<() => void>();
  return {
    get: () => current,
    set(next: PdpSelection) {
      if (next.variant === current.variant) return;
      current = next;
      for (const listener of listeners) listener();
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

type SelectionStore = ReturnType<typeof createSelectionStore>;

const SelectionContext = createContext<SelectionStore | null>(null);

const getEmptySelection = () => EMPTY_SELECTION;
const subscribeToNothing = () => () => {};

interface PdpSelectionProviderProps {
  children: ReactNode;
}

/** Holds the buy form's selection for sections outside it; it needs no data, so it can wrap the static shell. */
export function PdpSelectionProvider({ children }: PdpSelectionProviderProps) {
  const [store] = useState(createSelectionStore);
  return <SelectionContext value={store}>{children}</SelectionContext>;
}

/** Placed inside the buy form: publishes its variant to the page's selection. */
export function PdpSelectionPublisher() {
  const store = useContext(SelectionContext);
  const { selectedVariant } = useProduct();
  useEffect(() => {
    store?.set({ variant: selectedVariant ?? undefined });
  }, [selectedVariant, store]);
  return null;
}

/** The buy form's selection; empty until the form has rendered on the client. */
export function usePdpSelection(): PdpSelection {
  const store = useContext(SelectionContext);
  return useSyncExternalStore(
    store?.subscribe ?? subscribeToNothing,
    store?.get ?? getEmptySelection,
    getEmptySelection,
  );
}
