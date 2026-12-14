import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { buttonVariants } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Link } from "@/components/ui/link";
import { Page } from "@/components/ui/page";
import { HOME_BREADCRUMB_LABEL } from "@/lib/content";
import { SEARCH_TERM_MAX_LENGTH } from "@/lib/search";

const TITLE = "Page not found";
const INTRO =
  "The page you're looking for doesn't exist or has been moved. Try searching for what you need or pick a popular destination below.";

/** The Liquid demo's 404 link blocks. */
export const NOT_FOUND_DESTINATIONS = [
  { href: "/collections/all", label: "Shop all" },
  { href: "/pages/about", label: "About" },
  { href: "/pages/contact", label: "Contact" },
  { href: "/blogs/journal", label: "Journal" },
] as const;

/** The Liquid 404 section: page header, product search, popular destinations and a way home. Server-rendered, no client state. */
export function NotFoundContent() {
  return (
    <Page className="pt-0 pb-12 min-[750px]:pb-18 min-[990px]:pb-24" data-slot="not-found">
      <Container className="grid gap-6">
        <Breadcrumbs
          items={[
            { href: "/", label: HOME_BREADCRUMB_LABEL },
            { href: "", label: TITLE },
          ]}
        />
        <div className="grid gap-8">
          <div className="grid gap-5 min-[750px]:gap-6 min-[990px]:gap-8">
            <header className="grid gap-3">
              {/* Under the breadcrumb the title's box starts on its cap line, as in the Liquid page header. */}
              <h1 className="font-heading text-[clamp(2rem,4vw,3.25rem)] leading-[1.15] font-normal tracking-[-0.01em] [overflow-wrap:anywhere] [text-box:trim-start_cap_alphabetic]">
                {TITLE}
              </h1>
              <p className="max-w-[72ch] text-base leading-(--body-line-height) text-muted-foreground">
                {INTRO}
              </p>
            </header>
            <NotFoundSearch />
          </div>
          <div className="grid justify-items-start gap-6">
            <nav aria-label="Popular destinations" className="grid gap-3">
              <p className="text-xs font-medium tracking-[0.12em] text-muted-foreground uppercase">
                Popular destinations
              </p>
              <ul className="flex flex-wrap gap-4">
                {NOT_FOUND_DESTINATIONS.map(({ href, label }) => (
                  <li key={href}>
                    {/* The ::after keeps a 44px-tall target around 14px text. */}
                    <Link
                      className="relative text-sm leading-(--body-line-height) font-medium text-muted-foreground underline decoration-transparent decoration-1 underline-offset-3 transition-colors after:absolute after:inset-x-0 after:-inset-y-3.5 hover:text-foreground hover:decoration-current focus-visible:text-foreground focus-visible:decoration-current motion-reduce:transition-none"
                      href={href}
                    >
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            <Link
              className={buttonVariants({ className: "h-12 min-w-48 px-8", size: "lg" })}
              href="/"
            >
              Back to home page
            </Link>
          </div>
        </div>
      </Container>
    </Page>
  );
}

/** A plain GET form, so it searches before hydration and without JavaScript. */
function NotFoundSearch() {
  return (
    <form
      action="/search"
      className="grid max-w-xl gap-3 min-[600px]:grid-cols-[1fr_auto]"
      method="get"
      role="search"
    >
      <label className="sr-only" htmlFor="not-found-search">
        Search the store
      </label>
      <input
        autoComplete="off"
        className="w-full min-w-0 rounded-lg border border-foreground/50 bg-surface px-4 py-3 text-sm leading-[1.6] text-foreground placeholder:text-muted-foreground"
        enterKeyHint="search"
        id="not-found-search"
        maxLength={SEARCH_TERM_MAX_LENGTH}
        name="q"
        placeholder="Search products…"
        spellCheck={false}
        type="search"
      />
      <input name="type" type="hidden" value="product" />
      <button
        className={buttonVariants({ className: "h-auto min-h-12 px-8", size: "lg" })}
        type="submit"
      >
        Search
      </button>
    </form>
  );
}
