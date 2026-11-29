import { usePathname, useRouter } from "expo-router";

import { CheckoutHeader } from "@/components/checkout-header";
import { StepMeter } from "@/components/step-meter";

import { STEP_PATHS, stepAt } from "./checkout-flow";

export function CheckoutChrome() {
  const router = useRouter();
  const pathname = usePathname();

  return (
    <>
      <CheckoutHeader onClose={() => router.dismissTo("/cart")} />
      <StepMeter current={stepAt(pathname)} onStepPress={(step) => router.dismissTo(STEP_PATHS[step])} />
    </>
  );
}
