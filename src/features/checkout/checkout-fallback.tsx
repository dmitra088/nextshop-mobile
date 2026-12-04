import { useRouter } from "expo-router";
import ShoppingBag from "lucide-react-native/icons/shopping-bag";

import { Button } from "@/components/button";
import { EmptyState } from "@/components/empty-state";
import { ErrorState } from "@/components/error-state";
import { LoadingState } from "@/components/loading-state";
import { CART_BLOCKED, CART_EMPTY } from "@/domain/cart";

import type { PricedCartFallback } from "./use-priced-cart";

export function CheckoutFallback({ state }: { state: PricedCartFallback }) {
  const router = useRouter();

  if (state.status === "loading") return <LoadingState label="Loading your cart" />;
  if (state.status === "error") {
    return <ErrorState message={state.message} retrying={state.retrying} onRetry={state.retry} />;
  }
  return (
    <EmptyState
      icon={ShoppingBag}
      message={state.status === "blocked" ? CART_BLOCKED : CART_EMPTY}
      actions={<Button label="Back to cart" onPress={() => router.dismissTo("/cart")} />}
    />
  );
}
