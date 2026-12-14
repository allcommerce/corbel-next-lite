"use client";

import { useActionState, useId } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { subscribeNewsletterAction } from "@/lib/newsletter/action";
import type { NewsletterState } from "@/lib/newsletter/types";

const INITIAL: NewsletterState = { status: "idle" };

interface NewsletterFormProps {
  buttonLabel?: string;
  /** Also the field's visually hidden label, as in Liquid. */
  placeholder?: string;
  successMessage?: string;
  /** `section`: Liquid's newsletter section form, 12px apart and stacked under 641px. */
  variant?: "inline" | "section";
}

export function NewsletterForm({
  buttonLabel = "Subscribe",
  placeholder = "Your email address",
  successMessage = "Thank you — you're on the list.",
  variant = "inline",
}: NewsletterFormProps) {
  const [state, formAction, isPending] = useActionState(subscribeNewsletterAction, INITIAL);
  const messageId = useId();

  if (state.status === "subscribed") {
    return (
      <p aria-live="polite" className="text-sm" role="status">
        {successMessage}
      </p>
    );
  }

  return (
    <form action={formAction} className="grid w-full gap-2.5" data-variant={variant}>
      <div className="flex gap-2.5 in-data-[variant=section]:gap-3 in-data-[variant=section]:max-[640px]:flex-col">
        <label className="sr-only" htmlFor={`${messageId}-email`}>
          {placeholder}
        </label>
        <Input
          aria-describedby={state.status === "error" ? messageId : undefined}
          aria-invalid={state.status === "error" || undefined}
          autoComplete="email"
          className="h-12 flex-1 in-data-[variant=section]:px-5 in-data-[variant=section]:max-[640px]:flex-none"
          id={`${messageId}-email`}
          name="email"
          placeholder={placeholder}
          required
          type="email"
        />
        <Button
          className="h-12 px-6 leading-none in-data-[variant=section]:px-8"
          disabled={isPending}
          type="submit"
        >
          {isPending ? "Subscribing…" : buttonLabel}
        </Button>
      </div>
      <input
        aria-hidden
        autoComplete="off"
        className="hidden"
        name="company"
        tabIndex={-1}
        type="text"
      />
      {state.status === "error" ? (
        <p className="text-sm text-destructive" id={messageId} role="alert">
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
