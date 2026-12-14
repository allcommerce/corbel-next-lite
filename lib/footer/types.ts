export interface FooterLink {
  href: string;
  label: string;
}

/** Free-text footer column, such as the studio address and opening hours. */
export interface FooterVisit {
  heading: string;
  lines: string[];
  link: FooterLink | null;
}

export interface FooterSettings {
  /** Template with `{year}` and `{shop}` placeholders. */
  copyright: string;
  description: string;
  showNewsletter: boolean;
  visit: FooterVisit | null;
}
