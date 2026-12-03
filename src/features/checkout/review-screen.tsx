import { useRouter } from "expo-router";
import { useEffect, useState } from "react";

import { Button } from "@/components/button";
import { EmptyState } from "@/components/empty-state";
import { Screen } from "@/components/screen";
import type { CheckoutDraft } from "@/domain/types";
import { useCart } from "@/store/cart";
import { useCheckout } from "@/store/checkout";

import { CheckoutFallback } from "./checkout-fallback";
import { ReviewStep, type ReviewOrder } from "./review-step";
import { usePricedCart } from "./use-priced-cart";

const MISSING_STEPS = {
  shipping: {
    message: "Add a shipping address before you review your order.",
    action: "Go to shipping",
    href: "/checkout/shipping",
  },
  payment: {
    message: "Choose a payment method before you review your order.",
    action: "Go to payment",
    href: "/checkout/payment",
  },
} as const;

function MissingStep({ draft }: { draft: CheckoutDraft }) {
  const router = useRouter();
  const step = draft.address ? MISSING_STEPS.payment : MISSING_STEPS.shipping;
  return (
    <EmptyState
      message={step.message}
      actions={<Button label={step.action} onPress={() => router.dismissTo(step.href)} />}
    />
  );
}

type PlacedOrder = { orderId: string; review: ReviewOrder };

export function ReviewScreen() {
  const router = useRouter();
  const state = usePricedCart();
  const draft = useCheckout((current) => current.draft);
  const [placed, setPlaced] = useState<PlacedOrder>();

  useEffect(() => {
    if (!placed) return;
    useCart.getState().clear();
    useCheckout.getState().clear();
    router.replace({ pathname: "/order/[id]", params: { id: placed.orderId } });
  }, [placed, router]);

  const ready =
    state.status === "ready" && draft.address && draft.payment
      ? { cart: state.cart, address: draft.address, payment: draft.payment }
      : undefined;
  const review = placed?.review ?? ready;

  return (
    <Screen edges={[]} testID="screen-D3">
      {review ? (
        <ReviewStep
          review={review}
          leaving={placed !== undefined}
          onPlaced={(orderId) => setPlaced({ orderId, review })}
        />
      ) : state.status === "ready" ? (
        <MissingStep draft={draft} />
      ) : (
        <CheckoutFallback state={state} />
      )}
    </Screen>
  );
}
