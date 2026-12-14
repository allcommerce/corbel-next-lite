"use client";

import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { AGE_VERIFIED_EVENT, AGE_VERIFIED_KEY, isAgeGateShowing } from "@/lib/age-verifier";
import type { AgeVerifier } from "@/lib/sections/types";

/** Keeps focus inside the gate by making the rest of the page inert while it shows. */
function setPageInert(gate: HTMLElement, inert: boolean) {
  for (const element of document.body.children) {
    if (element instanceof HTMLElement && !element.contains(gate)) element.inert = inert;
  }
}

export function AgeGate({ settings }: { settings: AgeVerifier }) {
  const ref = useRef<HTMLDivElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const [isDeclined, setIsDeclined] = useState(false);

  useEffect(() => {
    const gate = ref.current;
    if (!gate) return;
    gate.setAttribute("data-ready", "");
    if (!isAgeGateShowing(document.documentElement)) return;
    setPageInert(gate, true);
    confirmRef.current?.focus();
    return () => setPageInert(gate, false);
  }, []);

  const confirm = () => {
    try {
      localStorage.setItem(AGE_VERIFIED_KEY, "1");
    } catch {
      /* Storage blocked: the gate opens for this page view and asks again on the next one. */
    }
    document.documentElement.classList.add("age-verified");
    if (ref.current) setPageInert(ref.current, false);
    window.dispatchEvent(new Event(AGE_VERIFIED_EVENT));
  };

  return (
    <div
      aria-describedby="age-gate-text"
      aria-labelledby="age-gate-heading"
      aria-modal="true"
      className="fixed inset-0 z-100 hidden items-center justify-center bg-background p-5 text-foreground"
      data-scheme={settings.scheme}
      data-slot="age-gate"
      ref={ref}
      role="dialog"
    >
      <div className="grid w-full max-w-md justify-items-center gap-5 text-center">
        <h2
          className="font-heading text-3xl font-medium text-balance sm:text-4xl"
          id="age-gate-heading"
        >
          {settings.heading}
        </h2>
        {isDeclined ? (
          <p className="text-pretty text-muted-foreground" id="age-gate-text" role="status">
            {settings.declinedMessage}
          </p>
        ) : (
          <>
            <p className="text-pretty text-muted-foreground" id="age-gate-text">
              {settings.minimumAgeText}
            </p>
            <div className="grid w-full gap-2.5 sm:grid-cols-2">
              <Button className="h-12 button-type" onClick={confirm} ref={confirmRef} type="button">
                {settings.confirmLabel}
              </Button>
              <Button
                className="h-12 button-type"
                onClick={() => setIsDeclined(true)}
                type="button"
                variant="outline"
              >
                {settings.declineLabel}
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
