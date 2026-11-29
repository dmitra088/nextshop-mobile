import type { Address, CheckoutDraft, Payment, PaymentMethod } from "./types";

export const CHECKOUT_STEPS = ["/checkout/shipping", "/checkout/payment", "/checkout/review"] as const;

export type CheckoutStep = (typeof CHECKOUT_STEPS)[number];

export type StepNumber = 1 | 2 | 3;

export const STEP_LABELS = ["Shipping", "Payment", "Review"] as const;

export const DELIVERY_DAYS = 5;

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  card: "Card",
  upi: "UPI",
  netbanking: "Net banking",
};

export const ADDRESS_FIELDS = [
  "name",
  "line1",
  "city",
  "postcode",
  "phone",
] as const satisfies readonly (keyof Address)[];

export function isCompleteAddress(address: Partial<Address> | undefined): address is Address {
  return !!address && ADDRESS_FIELDS.every((field) => (address[field] ?? "").trim().length > 0);
}

export function firstIncompleteStep(draft: CheckoutDraft): CheckoutStep {
  if (!isCompleteAddress(draft.address)) return "/checkout/shipping";
  if (!draft.payment) return "/checkout/payment";
  return "/checkout/review";
}

export const stepNumber = (step: CheckoutStep): StepNumber => (CHECKOUT_STEPS.indexOf(step) + 1) as StepNumber;

export const formatAddress = (address: Address) => `${address.line1}, ${address.city} ${address.postcode}`;

export const paymentSummary = (payment: Payment) =>
  payment.method === "card" && payment.last4 ? `Card ending ${payment.last4}` : PAYMENT_METHOD_LABELS[payment.method];

export type CardInput = { number: string; expiry: string; cvc: string };

const digits = (value: string) => value.replace(/\D/g, "");

export function isCardComplete(card: CardInput) {
  const number = digits(card.number);
  const expiry = /^(0[1-9]|1[0-2])\s*\/\s*\d{2}$/.test(card.expiry.trim());
  return number.length >= 12 && number.length <= 19 && expiry && /^\d{3,4}$/.test(card.cvc.trim());
}

export const cardLast4 = (number: string) => digits(number).slice(-4);
