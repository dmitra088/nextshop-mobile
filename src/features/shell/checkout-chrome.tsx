import { usePathname, useRouter } from "expo-router";
import { useState } from "react";

import { CheckoutHeader } from "@/components/checkout-header";
import { StepMeter } from "@/components/step-meter";
import type { StepNumber } from "@/domain/checkout";

import { STEP_PATHS, stepAt } from "./checkout-flow";

function useLastCheckoutStep(pathname: string): StepNumber {
  const current = stepAt(pathname);
  const [last, setLast] = useState<StepNumber>(current ?? 1);
  if (current !== undefined && current !== last) setLast(current);
  return current ?? last;
}

export function CheckoutChrome() {
  const router = useRouter();
  const step = useLastCheckoutStep(usePathname());

  return (
    <>
      <CheckoutHeader onClose={() => router.dismissTo("/cart")} />
      <StepMeter current={step} onStepPress={(target) => router.dismissTo(STEP_PATHS[target])} />
    </>
  );
}
