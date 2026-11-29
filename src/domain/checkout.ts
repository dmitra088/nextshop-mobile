import { z } from "zod";

import { addDays, isoDate } from "@/lib/format";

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

export const deliveryDateFor = (placedAt: string) => isoDate(addDays(new Date(placedAt), DELIVERY_DAYS));

export const PAYMENT_METHODS = ["card", "upi", "netbanking"] as const satisfies readonly PaymentMethod[];

const requiredText = z.string().trim().min(1).max(200);

export const addressSchema = z.object({
  name: requiredText,
  line1: requiredText,
  city: requiredText,
  postcode: requiredText,
  phone: requiredText,
});

export function parseAddress(value: unknown): Address | undefined {
  const parsed = addressSchema.safeParse(value);
  return parsed.success ? parsed.data : undefined;
}

const paymentSchema = z.object({
  method: z.enum(PAYMENT_METHODS),
  last4: z
    .string()
    .regex(/^\d{4}$/)
    .optional()
    .catch(undefined),
});

export function parsePayment(value: unknown): Payment | undefined {
  const parsed = paymentSchema.safeParse(value);
  if (!parsed.success) return undefined;
  const { method, last4 } = parsed.data;
  return method === "card" && last4 ? { method, last4 } : { method };
}

const draftSchema = z.object({ address: z.unknown(), payment: z.unknown() });

export function parseCheckoutDraft(value: unknown): CheckoutDraft {
  const parsed = draftSchema.safeParse(value);
  if (!parsed.success) return {};
  const address = parseAddress(parsed.data.address);
  const payment = parsePayment(parsed.data.payment);
  return { ...(address ? { address } : {}), ...(payment ? { payment } : {}) };
}

export const addressKey = (address: Address) =>
  ADDRESS_FIELDS.map((field) => address[field].trim())
    .join("|")
    .toLowerCase();

export const uniqueAddresses = (addresses: readonly Address[]) =>
  addresses.filter(
    (address, index) => addresses.findIndex((other) => addressKey(other) === addressKey(address)) === index
  );
