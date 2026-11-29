import { useRouter } from "expo-router";
import { useEffect, useRef } from "react";

import { useCheckout } from "@/store/checkout";

import { checkoutStepsFor } from "./checkout-flow";

export function CheckoutResume() {
  const router = useRouter();
  const resumed = useRef(false);

  useEffect(() => {
    if (resumed.current) return;
    resumed.current = true;
    const [first, ...later] = checkoutStepsFor(useCheckout.getState().draft);
    if (!first) return;
    router.replace(first);
    later.forEach((step) => router.push(step));
  }, [router]);

  return null;
}
