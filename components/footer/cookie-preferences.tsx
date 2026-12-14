"use client";

interface CookiePreferencesButtonProps {
  className?: string;
  label: string;
}

/** Reopens Shopify's hosted privacy banner on its preferences screen. */
export function CookiePreferencesButton({ className, label }: CookiePreferencesButtonProps) {
  return (
    <button
      className={className}
      onClick={() => void window.privacyBanner?.showPreferences()}
      type="button"
    >
      {label}
    </button>
  );
}
