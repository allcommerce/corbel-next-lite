export type PaymentMethodId =
  | "american-express"
  | "apple-pay"
  | "diners-club"
  | "discover"
  | "google-pay"
  | "jcb"
  | "mastercard"
  | "paypal"
  | "shop-pay"
  | "visa";

export interface PaymentMethod {
  id: PaymentMethodId;
  label: string;
}
