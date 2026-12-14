import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { NotFoundContent } from "@/components/not-found/not-found-content";

/**
 * Metadata resolves before the first byte, so a notFound() here answers 404; the proxy cannot set that status itself,
 * because Vercel answers a 404 rewrite with the bare default 404 page.
 */
export async function generateMetadata({
  params,
}: PageProps<"/[locale]/[...missing]">): Promise<Metadata> {
  await params;
  notFound();
}

/** The content is in the HTML; the thrower keeps the build from storing a complete shell, which would stream with a 200. */
export default function MissingPage() {
  return (
    <>
      <NotFoundContent />
      <Suspense fallback={null}>
        <Missing />
      </Suspense>
    </>
  );
}

// Thrown after the shell, it reaches the locale not-found boundary instead of escaping the layout.
async function Missing(): Promise<never> {
  await Promise.resolve();
  notFound();
}
