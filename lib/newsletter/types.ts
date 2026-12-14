export type NewsletterState =
  | { status: "error"; message: string }
  | { status: "idle" }
  | { status: "subscribed" };
