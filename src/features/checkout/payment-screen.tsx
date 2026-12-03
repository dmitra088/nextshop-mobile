import { Screen } from "@/components/screen";

import { CheckoutFallback } from "./checkout-fallback";
import { PaymentForm } from "./payment-form";
import { usePricedCart } from "./use-priced-cart";

export function PaymentScreen() {
  const state = usePricedCart();

  return (
    <Screen edges={[]} testID="screen-D2">
      {state.status === "ready" ? <PaymentForm cart={state.cart} /> : <CheckoutFallback state={state} />}
    </Screen>
  );
}
