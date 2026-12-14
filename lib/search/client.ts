"use client";

import {
  usePredictiveSearch as useHydrogenPredictiveSearch,
  usePredictiveSearchActions,
} from "@shopify/hydrogen/react";
import { useCallback, useState } from "react";

import { toPredictiveSearchResult } from "@/lib/search";
import type { PredictiveSearchResult } from "@/lib/search/types";
import type { ShopifyPredictiveSearchData } from "@/lib/shopify/transforms/search/types";

export function usePredictiveSearch() {
  const { clear, search } = usePredictiveSearchActions();
  const state = useHydrogenPredictiveSearch<ShopifyPredictiveSearchData>();
  const [activeIndex, setActiveIndex] = useState(-1);
  const results: PredictiveSearchResult | null =
    state.status !== "success" ? null : toPredictiveSearchResult(state.result.items);

  const setQuery = useCallback(
    (query: string) => {
      setActiveIndex(-1);
      void search(query);
    },
    [search],
  );

  const reset = useCallback(() => {
    clear();
    setActiveIndex(-1);
  }, [clear]);

  return {
    activeIndex,
    isLoading: state.status === "loading",
    query: state.term,
    reset,
    results,
    setActiveIndex,
    setQuery,
  };
}
