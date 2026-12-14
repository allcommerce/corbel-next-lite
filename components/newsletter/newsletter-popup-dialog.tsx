"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

import { NewsletterForm } from "@/components/newsletter/newsletter-form";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { AGE_VERIFIED_EVENT, isAgeGateShowing } from "@/lib/age-verifier";
import {
  hasScrolledPast,
  isPopupDismissed,
  OPEN_DIALOG_SELECTOR,
  POPUP_DISMISSED_KEY,
  popupDismissedUntil,
} from "@/lib/newsletter/popup";
import type { NewsletterPopup } from "@/lib/sections/types";

function readDismissal(): string | null {
  try {
    return localStorage.getItem(POPUP_DISMISSED_KEY);
  } catch {
    return null;
  }
}

// Rendered but hidden dialogs, such as a passed age gate, do not count.
function isAnotherDialogOpen(): boolean {
  return [...document.querySelectorAll(OPEN_DIALOG_SELECTOR)].some(
    (dialog) => dialog.getClientRects().length > 0,
  );
}

export function NewsletterPopupDialog({ popup }: { popup: NewsletterPopup }) {
  const [open, setOpen] = useState(false);
  const { delaySeconds, scrollPercent, trigger } = popup;

  useEffect(() => {
    if (isPopupDismissed(readDismissal(), Date.now())) return;
    let done = false;
    let timer: number | undefined;
    let observer: MutationObserver | undefined;
    // A drawer, the cart, or search already open keeps the popup waiting until it closes; opening on top would close it.
    const openPopup = () => {
      if (!isAnotherDialogOpen()) {
        setOpen(true);
        return;
      }
      observer = new MutationObserver(() => {
        if (isAnotherDialogOpen()) return;
        observer?.disconnect();
        setOpen(true);
      });
      observer.observe(document.body, { attributes: true, childList: true, subtree: true });
    };
    const onScroll = () => {
      const scrolled = hasScrolledPast(scrollPercent, {
        documentHeight: document.documentElement.scrollHeight,
        scrollY: window.scrollY,
        viewportHeight: window.innerHeight,
      });
      if (scrolled) show();
    };
    // Fires once: the other trigger is dropped, and the popup never opens on top of the age gate.
    function show() {
      if (done) return;
      done = true;
      window.clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
      if (isAgeGateShowing(document.documentElement)) {
        window.addEventListener(AGE_VERIFIED_EVENT, openPopup, { once: true });
      } else {
        openPopup();
      }
    }
    if (trigger !== "scroll") timer = window.setTimeout(show, delaySeconds * 1000);
    if (trigger !== "delay") {
      window.addEventListener("scroll", onScroll, { passive: true });
      // A page too short to scroll, or restored already past the threshold, counts at once.
      onScroll();
    }
    return () => {
      done = true;
      window.clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener(AGE_VERIFIED_EVENT, openPopup);
      observer?.disconnect();
    };
  }, [delaySeconds, scrollPercent, trigger]);

  const onOpenChange = (next: boolean) => {
    setOpen(next);
    if (next) return;
    try {
      localStorage.setItem(POPUP_DISMISSED_KEY, popupDismissedUntil(Date.now(), popup.dismissDays));
    } catch {
      /* Storage blocked: the popup may return on the next page view. */
    }
  };

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent
        className="gap-0 overflow-hidden p-0 data-[image=true]:sm:max-w-3xl data-[image=true]:md:grid-cols-2"
        data-image={Boolean(popup.image)}
        data-slot="newsletter-popup"
      >
        {popup.image && (
          <div className="relative hidden min-h-80 bg-muted md:block">
            <Image
              alt=""
              className="object-cover"
              fill
              loading="lazy"
              sizes="100vw"
              src={popup.image.url}
            />
          </div>
        )}
        <div className="grid content-center gap-4 p-8 sm:p-10">
          <DialogTitle className="font-heading text-3xl font-medium text-balance">
            {popup.heading}
          </DialogTitle>
          {popup.text ? (
            <DialogDescription className="text-base text-pretty">{popup.text}</DialogDescription>
          ) : null}
          <NewsletterForm buttonLabel={popup.buttonLabel} successMessage={popup.successMessage} />
        </div>
      </DialogContent>
    </Dialog>
  );
}
