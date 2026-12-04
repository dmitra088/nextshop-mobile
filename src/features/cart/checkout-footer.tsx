import { View, type LayoutChangeEvent } from "react-native";

import { Button } from "@/components/button";
import { Text } from "@/components/text";
import { CART_BLOCKED } from "@/domain/cart";
import { useTheme } from "@/theme/use-theme";

const CHECKOUT_COPY = {
  signedOut: {
    label: "Sign in to check out",
    note: "Checkout requires an account — you'll come straight back to shipping.",
  },
  signedIn: {
    label: "Proceed to checkout",
    note: "Next: shipping, payment, then a review step before anything is charged.",
  },
} as const;

type CheckoutFooterProps = {
  signedIn: boolean;
  blocked: boolean;
  disabled: boolean;
  onCheckout: () => void;
  onHeight: (height: number) => void;
};

export function CheckoutFooter({ signedIn, blocked, disabled, onCheckout, onHeight }: CheckoutFooterProps) {
  const theme = useTheme();
  const copy = signedIn ? CHECKOUT_COPY.signedIn : CHECKOUT_COPY.signedOut;
  const measure = (event: LayoutChangeEvent) => onHeight(Math.ceil(event.nativeEvent.layout.height));

  return (
    <View
      onLayout={measure}
      testID="checkout-footer"
      style={{
        gap: theme.space[2],
        paddingVertical: theme.space[3],
        paddingHorizontal: theme.size.screenX,
        borderTopWidth: 1,
        borderTopColor: theme.c.line2,
        backgroundColor: theme.c.card,
      }}
    >
      <Button label={copy.label} disabled={disabled || blocked} onPress={onCheckout} />
      <Text variant="footnote" color={blocked ? "deal" : "subtle"} style={{ textAlign: "center" }}>
        {blocked ? CART_BLOCKED : copy.note}
      </Text>
    </View>
  );
}
