import { CHECKOUT_STEPS, firstIncompleteStep, stepNumber, type CheckoutStep, type StepNumber } from "@/domain/checkout";
import type { CheckoutDraft } from "@/domain/types";

export const CHECKOUT_ENTRY = "/checkout";

export const STEP_PATHS = {
  1: "/checkout/shipping",
  2: "/checkout/payment",
  3: "/checkout/review",
} as const satisfies Record<StepNumber, CheckoutStep>;

export const checkoutStepsFor = (draft: CheckoutDraft): CheckoutStep[] =>
  CHECKOUT_STEPS.slice(0, stepNumber(firstIncompleteStep(draft)));

export function stepAt(pathname: string): StepNumber | undefined {
  const step = CHECKOUT_STEPS.find((path) => path === pathname);
  return step ? stepNumber(step) : undefined;
}
