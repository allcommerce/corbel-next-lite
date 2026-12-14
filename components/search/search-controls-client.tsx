"use client";

import { MicIcon, XIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import {
  createVoiceSearch,
  markRefocusAfterClear,
  SEARCH_TERM_MAX_LENGTH,
  speechRecognitionOf,
  takeRefocusAfterClear,
} from "@/lib/search";

const ICON_BUTTON_CLASS_NAME =
  "inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring";

const subscribeNever = () => () => {};

/** The search page's input with Liquid's in-field mic (where the browser can listen) and clear buttons. */
export function SearchFieldInput({ defaultValue }: { defaultValue: string }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const listenRef = useRef<(() => void) | null>(null);
  const [hasValue, setHasValue] = useState(defaultValue.length > 0);
  // Both buttons appear in one commit after hydration, as in Liquid, so neither shifts the other.
  const isHydrated = useSyncExternalStore(
    subscribeNever,
    () => true,
    () => false,
  );
  const canListen = isHydrated && speechRecognitionOf(window) !== null;
  const canClear = isHydrated && hasValue;

  useEffect(() => {
    if (takeRefocusAfterClear()) inputRef.current?.focus();
  }, []);

  const listen = () => {
    const Recognition = speechRecognitionOf(window);
    if (!Recognition) return;
    listenRef.current ??= createVoiceSearch(
      Recognition,
      document.documentElement.lang || "en",
      (transcript) => {
        const input = inputRef.current;
        if (!input) return;
        input.value = transcript;
        setHasValue(true);
        input.form?.requestSubmit();
      },
    );
    listenRef.current();
  };

  const clear = () => {
    const input = inputRef.current;
    if (!input) return;
    input.value = "";
    setHasValue(false);
    input.focus();
    if (!window.location.search) return;
    markRefocusAfterClear();
    router.push("/search");
  };

  return (
    <>
      <input
        autoComplete="off"
        className="h-11 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground md:h-13 md:text-base [&::-webkit-search-cancel-button]:appearance-none"
        defaultValue={defaultValue}
        enterKeyHint="search"
        id="search-page-input"
        maxLength={SEARCH_TERM_MAX_LENGTH}
        name="q"
        onInput={(event) => setHasValue(event.currentTarget.value.length > 0)}
        placeholder="Search for products, articles, ideas…"
        ref={inputRef}
        spellCheck={false}
        type="search"
      />
      {(canListen || canClear) && (
        <div className="flex shrink-0 items-center gap-1 border-s border-border px-2">
          {canListen && (
            <button
              aria-label="Voice search"
              className={ICON_BUTTON_CLASS_NAME}
              onClick={listen}
              title="Voice search"
              type="button"
            >
              <MicIcon aria-hidden className="size-4.5" />
            </button>
          )}
          {canClear && (
            <button
              aria-label="Clear search"
              className={ICON_BUTTON_CLASS_NAME}
              onClick={clear}
              title="Clear search"
              type="button"
            >
              <XIcon aria-hidden className="size-4" />
            </button>
          )}
        </div>
      )}
    </>
  );
}
