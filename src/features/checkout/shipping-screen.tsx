import { LoadingState } from "@/components/loading-state";
import { Screen } from "@/components/screen";
import type { PricedCart } from "@/domain/cart";

import { CheckoutFallback } from "./checkout-fallback";
import { ShippingForm } from "./shipping-form";
import { usePricedCart } from "./use-priced-cart";
import { useShippingPrefill } from "./use-shipping-prefill";

function ShippingStep({ cart }: { cart: PricedCart }) {
  const initial = useShippingPrefill();
  return initial ? <ShippingForm cart={cart} initial={initial} /> : <LoadingState label="Loading your address" />;
}

export function ShippingScreen() {
  const state = usePricedCart();

  return (
    <Screen edges={[]} testID="screen-D1">
      {state.status === "ready" ? <ShippingStep cart={state.cart} /> : <CheckoutFallback state={state} />}
    </Screen>
  );
}
