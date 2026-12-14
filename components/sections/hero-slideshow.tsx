import { cn } from "cn";
import Image, { getImageProps } from "next/image";
import type { CSSProperties } from "react";

import { Link } from "@/components/ui/link";
import type { Image as ImageType } from "@/lib/media/types";
import type {
  ContentPosition,
  HeroSection,
  HeroSlide,
  SectionHeight,
  TextAlignment,
} from "@/lib/sections/types";

import { HeroCarousel, type HeroCarouselLabels } from "./hero-carousel";
import { HeroVideo } from "./hero-video";
import { VideoFacade } from "./video-facade";

/**
 * Pulls the hero up by the header's height: one 4rem row plus its hairline, or from 1024px, once the menu drops to
 * its own row (data-nav-row), the 2.75rem logo row and the 3rem menu row.
 */
export const HERO_UNDER_HEADER_CLASS =
  "relative -mt-[calc(4rem+1px+env(safe-area-inset-top,0px))] bg-background text-foreground lg:[body:has([data-nav-row])_&]:-mt-[calc(5.75rem+1px+env(safe-area-inset-top,0px))]";

const LABELS: HeroCarouselLabels = {
  carousel: "Featured",
  goTo: "Go to slide {n}",
  next: "Next slide",
  pause: "Pause slideshow",
  play: "Play slideshow",
  previous: "Previous slide",
  slideOf: "{current} of {total}",
};

// Liquid's hero heights: the mobile setting applies at 640px and below, the desktop one above.
const MOBILE_HEIGHT: Record<SectionHeight, string> = {
  full: "h-[calc(100svh-var(--header-height,4rem))]",
  large: "h-[82svh] min-h-[600px] max-h-[880px]",
  medium: "h-[70svh] min-h-[520px] max-h-[760px]",
  small: "h-[52svh] min-h-[440px] max-h-[560px]",
};

const DESKTOP_HEIGHT: Record<SectionHeight, string> = {
  full: "min-[641px]:h-[calc(100svh-var(--header-height,4rem))] min-[641px]:min-h-0 min-[641px]:max-h-none",
  large: "min-[641px]:h-[82svh] min-[641px]:min-h-[600px] min-[641px]:max-h-[880px]",
  medium: "min-[641px]:h-[70svh] min-[641px]:min-h-[520px] min-[641px]:max-h-[760px]",
  small: "min-[641px]:h-[52svh] min-[641px]:min-h-[440px] min-[641px]:max-h-[560px]",
};

const POSITION: Record<ContentPosition, string> = {
  "bottom-center": "items-end justify-center",
  "bottom-left": "items-end justify-start",
  "bottom-right": "items-end justify-end",
  "center-center": "items-center justify-center",
  "center-left": "items-center justify-start",
  "center-right": "items-center justify-end",
  "top-center": "items-start justify-center",
  "top-left": "items-start justify-start",
  "top-right": "items-start justify-end",
};

const ALIGN: Record<TextAlignment, string> = {
  center: "justify-items-center text-center",
  left: "justify-items-start text-start",
  right: "justify-items-end text-end",
};

// Top copy clears the header; bottom copy clears the slide controls.
const CARD_PADDING: Record<string, string> = {
  bottom: "pt-10 pb-20",
  center: "py-10",
  top: "pt-20 pb-10 min-[641px]:pt-32",
};

// The card sits this far in from the slide edge so its copy clears the prev/next arrows (shown from 750px).
const CARD_EDGE: Record<string, string> = {
  center: "mx-auto",
  end: "ms-auto min-[750px]:me-(--hero-edge)",
  start: "me-auto min-[750px]:ms-(--hero-edge)",
};

// Liquid's scrim: the page colour at the slide's opacity, held across the card's width and fading out past it.
const SCRIM: Record<string, string> = {
  center:
    "bg-[linear-gradient(to_right,transparent_calc(50%-var(--hero-card-width)/2-var(--hero-fade)),var(--hero-scrim-strong)_calc(50%-var(--hero-card-width)/2),var(--hero-scrim-strong)_calc(50%+var(--hero-card-width)/2),transparent_calc(50%+var(--hero-card-width)/2+var(--hero-fade)))]",
  end: "bg-[linear-gradient(to_left,var(--hero-scrim-strong)_var(--hero-hold),transparent_calc(var(--hero-hold)+var(--hero-fade)))] rtl:bg-[linear-gradient(to_right,var(--hero-scrim-strong)_var(--hero-hold),transparent_calc(var(--hero-hold)+var(--hero-fade)))]",
  start:
    "bg-[linear-gradient(to_right,var(--hero-scrim-strong)_var(--hero-hold),transparent_calc(var(--hero-hold)+var(--hero-fade)))] rtl:bg-[linear-gradient(to_left,var(--hero-scrim-strong)_var(--hero-hold),transparent_calc(var(--hero-hold)+var(--hero-fade)))]",
};

// Scrim and ink follow the scheme (white veil and near-black copy in light, the reverse in dark); browsers without relative colours keep the scheme's own pair.
const SCRIM_VARS =
  "[--hero-fade:clamp(96px,25vw,480px)] [--hero-gutter:1rem] min-[750px]:[--hero-gutter:1.5rem] [--hero-card-width:min(776px,100%-2*max(var(--hero-gutter),var(--hero-edge,0px)))] [--hero-hold:calc(var(--hero-edge,0px)+var(--hero-card-width))] [--hero-scrim:var(--background)] [--hero-ink:var(--foreground)] supports-[color:oklch(from_red_round(l)_0_0)]:[--hero-scrim:oklch(from_var(--background)_round(l)_0_0)] supports-[color:oklch(from_red_round(l)_0_0)]:[--hero-ink:oklch(from_var(--foreground)_calc(round(l)*max(l,0.985)_+_(1_-_round(l))*min(l,0.25))_c_h)] [--hero-scrim-strong:color-mix(in_srgb,var(--hero-scrim)_var(--hero-scrim-opacity),transparent)]";

// The first slide is the LCP element on the home page; later slides stay lazy.
const LCP_IMAGE_PROPS = { fetchPriority: "high", loading: "eager", preload: true } as const;
const LAZY_IMAGE_PROPS = { loading: "lazy" } as const;

function SlideImage({
  image,
  isFirst,
  mobileImage,
}: {
  image: ImageType;
  isFirst: boolean;
  mobileImage: ImageType | null;
}) {
  const loadingProps = isFirst ? LCP_IMAGE_PROPS : LAZY_IMAGE_PROPS;

  if (!mobileImage) {
    return (
      <Image
        alt={image.altText}
        className="object-cover"
        fill
        sizes="100vw"
        src={image.url}
        {...loadingProps}
      />
    );
  }

  // Art direction: one <picture> so the browser downloads only the crop it shows.
  const common = { alt: image.altText, fill: true, sizes: "100vw" } as const;
  const {
    props: { srcSet: desktopSrcSet },
  } = getImageProps({ ...common, src: image.url });
  const { props: mobileProps } = getImageProps({
    ...common,
    src: mobileImage.url,
    ...loadingProps,
  });

  return (
    <picture>
      <source media="(min-width: 768px)" srcSet={desktopSrcSet} />
      {/* oxlint-disable-next-line nextjs/no-img-element -- art direction needs <picture>; props come from getImageProps. */}
      <img {...mobileProps} className="object-cover" />
    </picture>
  );
}

function SlideMedia({ isFirst, slide }: { isFirst: boolean; slide: HeroSlide }) {
  const { media } = slide;
  switch (media.type) {
    case "image":
      return <SlideImage image={media.image} isFirst={isFirst} mobileImage={media.mobileImage} />;
    case "video":
      return (
        <>
          {media.poster && (
            <Image
              alt={media.poster.altText}
              className="object-cover"
              fill
              sizes="100vw"
              src={media.poster.url}
              {...(isFirst ? LCP_IMAGE_PROPS : LAZY_IMAGE_PROPS)}
            />
          )}
          <HeroVideo sources={media.sources} />
        </>
      );
    case "external-video":
      return media.poster ? (
        <Image
          alt={media.poster.altText}
          className="object-cover"
          fill
          sizes="100vw"
          src={media.poster.url}
          {...(isFirst ? LCP_IMAGE_PROPS : LAZY_IMAGE_PROPS)}
        />
      ) : null;
    case "none":
      return null;
  }
}

interface SlideProps {
  hasArrows: boolean;
  isFirst: boolean;
  slide: HeroSlide;
}

/**
 * A merchant's overlay colour only picks the tone, as in Liquid: OKLab lightness rounded to a white or a black scrim,
 * with pure ink of the other; a mid-tone at 55% would promise no contrast over any photo.
 */
export function scrimPair(hex: string): { "--hero-ink": string; "--hero-scrim": string } {
  const full = hex.length === 4 ? hex.replace(/[0-9a-f]/gi, "$&$&") : hex;
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = Number.parseInt(full.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  const lightness =
    Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b) * 0.2104542553 +
    Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b) * 0.793617785 -
    Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b) * 0.0040720468;
  return lightness >= 0.5
    ? { "--hero-ink": "#000", "--hero-scrim": "#fff" }
    : { "--hero-ink": "#fff", "--hero-scrim": "#000" };
}

function Slide({ hasArrows, isFirst, slide }: SlideProps) {
  const hasMedia = slide.media.type !== "none";
  const HeadingTag = isFirst ? "h1" : "h2";
  const isBox = slide.overlayStyle === "box";
  const hasScrim = hasMedia && !isBox && slide.overlayOpacity > 0;
  const hasTint = isBox && slide.overlayOpacity > 0;
  const [row, column] = slide.position.split("-") as [string, string];
  const side = column === "left" ? "start" : column === "right" ? "end" : "center";

  return (
    <div
      className={cn(
        "absolute inset-0",
        SCRIM_VARS,
        hasArrows &&
          (hasTint ? "min-[750px]:[--hero-edge:6rem]" : "min-[750px]:[--hero-edge:3rem]"),
        hasMedia ? "bg-black" : "bg-muted",
        hasScrim ? "text-(--hero-ink)" : "text-foreground",
      )}
      style={
        {
          "--hero-scrim-opacity": `${slide.overlayOpacity}%`,
          ...(slide.overlayColor && scrimPair(slide.overlayColor)),
        } as CSSProperties
      }
    >
      <SlideMedia isFirst={isFirst} slide={slide} />
      {hasScrim && (
        <div
          aria-hidden
          className={cn("pointer-events-none absolute inset-0 z-[1]", SCRIM[side])}
        />
      )}
      {slide.media.type === "external-video" && (
        <VideoFacade
          playLabel={`Play video: ${slide.heading}`}
          title={slide.heading}
          url={slide.media.url}
        />
      )}
      <div
        className={cn("pointer-events-none relative z-20 flex size-full", POSITION[slide.position])}
      >
        <div
          className={cn(
            // Copy leaves fast and arrives late so two slides' headings never overlap mid-fade.
            "pointer-events-auto relative grid w-fit max-w-(--hero-card-width) gap-[clamp(1.5rem,calc(1.5rem+(100vw-390px)*8/810),2rem)] px-4 opacity-0 group-data-[active=true]/slide:opacity-100 min-[641px]:px-12 motion-safe:transition-opacity motion-safe:duration-200 group-data-[active=true]/slide:motion-safe:delay-500 group-data-[active=true]/slide:motion-safe:duration-500",
            CARD_PADDING[row],
            CARD_EDGE[side],
            ALIGN[slide.alignment],
            hasTint && "overflow-hidden rounded-lg",
          )}
        >
          {hasTint && (
            <div
              aria-hidden
              className="absolute inset-0 -z-10 bg-[color-mix(in_srgb,var(--background)_var(--hero-scrim-opacity),transparent)]"
            />
          )}
          {(slide.eyebrow || slide.heading || slide.text) && (
            <div className="grid justify-items-[inherit] gap-[clamp(0.625rem,calc(0.625rem+(100vw-390px)*10/810),1.25rem)]">
              {slide.eyebrow && (
                <p className="text-xs leading-[1.6] font-medium tracking-[0.15em] uppercase [text-box:trim-both_cap_alphabetic]">
                  {slide.eyebrow}
                </p>
              )}
              {(slide.heading || slide.text) && (
                <div className="grid justify-items-[inherit] gap-[clamp(0.875rem,calc(0.875rem+(100vw-390px)*10/810),1.5rem)]">
                  {slide.heading && (
                    <HeadingTag className="max-w-170 font-heading text-[clamp(2.25rem,10vw,2.5rem)] leading-[1.08] font-normal tracking-[-0.01em] text-balance [text-box:trim-both_cap_alphabetic] min-[641px]:text-[clamp(2.5rem,5vw,4.5rem)]">
                      {slide.heading}
                    </HeadingTag>
                  )}
                  {slide.text && (
                    <p className="max-w-130 text-sm leading-[1.65] text-pretty [text-box:trim-both_cap_alphabetic] min-[641px]:text-lg">
                      {slide.text}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
          {slide.buttons.length > 0 && (
            <div className="flex flex-wrap gap-4 in-[.text-center]:justify-center in-[.text-end]:justify-end">
              {slide.buttons.map((button, index) => (
                <Link
                  key={button.href + button.label}
                  className={cn(
                    "inline-flex min-h-12 items-center justify-center rounded-lg border px-8 py-3 text-center text-sm leading-[1.25] font-medium text-balance button-type transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-current",
                    !hasScrim
                      ? index === 0
                        ? "border-button bg-button text-button-foreground hover:border-button-hover hover:bg-button-hover"
                        : "border-[1.5px] border-current hover:bg-current/5 motion-safe:hover:-translate-y-px"
                      : index === 0
                        ? "border-(--hero-ink) bg-(--hero-ink) text-(--hero-scrim) hover:border-[color-mix(in_oklab,var(--hero-ink)_88%,var(--hero-scrim))] hover:bg-[color-mix(in_oklab,var(--hero-ink)_88%,var(--hero-scrim))]"
                        : "border-[1.5px] border-(--hero-ink) hover:bg-(--hero-ink)/5 motion-safe:hover:-translate-y-px",
                  )}
                  href={button.href}
                >
                  {button.label}
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function HeroSlideshow({ section }: { section: HeroSection }) {
  const carousel = (
    <HeroCarousel
      autoplay={section.autoplay}
      autoplayInterval={section.autoplayInterval}
      className={cn(MOBILE_HEIGHT[section.mobileHeight], DESKTOP_HEIGHT[section.height])}
      labels={LABELS}
      pauseOnHover={section.pauseOnHover}
      showArrows={section.showArrows}
      showPagination={section.showPagination}
      slides={section.slides.map((slide, index) => (
        <Slide
          key={slide.id}
          hasArrows={section.showArrows && section.slides.length > 1}
          isFirst={index === 0}
          slide={slide}
        />
      ))}
      transition={section.transition}
    />
  );
  // The scheme colours the scrim, the slide text and a slide without media; Liquid's hero follows it the same way.
  if (!section.overlayHeader) {
    return (
      <div className="bg-background text-foreground" data-scheme={section.scheme}>
        {carousel}
      </div>
    );
  }
  // Pulled up under the sticky header and its hairline; corbel-theme.css turns the header transparent while this is on the page.
  return (
    <div className={HERO_UNDER_HEADER_CLASS} data-header-overlay data-scheme={section.scheme}>
      {carousel}
    </div>
  );
}
