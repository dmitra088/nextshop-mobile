import { useRouter } from "expo-router";
import { useRef, useState } from "react";
import { Keyboard, View, type TextInputInstance } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";

import { RadioCard } from "@/components/radio-card";
import { SummaryToggle } from "@/components/summary-toggle";
import { Text } from "@/components/text";
import { TextField } from "@/components/text-field";
import type { PricedCart } from "@/domain/cart";
import { cardLast4, isCardComplete, PAYMENT_METHOD_LABELS, PAYMENT_METHODS, type CardInput } from "@/domain/checkout";
import type { PaymentMethod } from "@/domain/types";
import { useCheckout } from "@/store/checkout";
import { useTheme } from "@/theme/use-theme";

import {
  CARD_NUMBER_LENGTH,
  CVC_LENGTH,
  EXPIRY_LENGTH,
  formatCardNumber,
  formatCvc,
  formatExpiry,
} from "./card-format";
import { CheckoutBottomBar, useBottomBarOffset } from "./checkout-bottom-bar";
import { summaryLines } from "./checkout-lines";
import { ShipToCard } from "./ship-to-card";

const CARD_REQUIRED = "Enter a card number, expiry and CVC.";

const CARD_NOTE = "Visa · Mastercard · Amex · RuPay";

const EMPTY_CARD: CardInput = { number: "", expiry: "", cvc: "" };

type CardFieldsProps = {
  card: CardInput;
  onChange: (patch: Partial<CardInput>) => void;
  onSubmit: () => void;
};

function CardFields({ card, onChange, onSubmit }: CardFieldsProps) {
  const theme = useTheme();
  const expiryField = useRef<TextInputInstance>(null);
  const cvcField = useRef<TextInputInstance>(null);

  return (
    <>
      <TextField
        label="Card number"
        value={card.number}
        onChangeText={(text) => onChange({ number: formatCardNumber(text) })}
        keyboardType="number-pad"
        autoComplete="cc-number"
        textContentType="creditCardNumber"
        placeholder="1234 5678 9012 3456"
        maxLength={CARD_NUMBER_LENGTH}
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => expiryField.current?.focus()}
      />
      <View style={{ flexDirection: "row", gap: theme.space[3] }}>
        <TextField
          ref={expiryField}
          label="Expiry"
          value={card.expiry}
          onChangeText={(text) => onChange({ expiry: formatExpiry(text) })}
          keyboardType="number-pad"
          autoComplete="cc-exp"
          textContentType="creditCardExpiration"
          placeholder="MM / YY"
          maxLength={EXPIRY_LENGTH}
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => cvcField.current?.focus()}
          style={{ flex: 1 }}
        />
        <TextField
          ref={cvcField}
          label="CVC"
          secure
          secureName="security code"
          value={card.cvc}
          onChangeText={(text) => onChange({ cvc: formatCvc(text) })}
          keyboardType="number-pad"
          autoComplete="cc-csc"
          textContentType="creditCardSecurityCode"
          placeholder="•••"
          maxLength={CVC_LENGTH}
          returnKeyType="done"
          onSubmitEditing={onSubmit}
          style={{ flex: 1 }}
        />
      </View>
    </>
  );
}

export function PaymentForm({ cart }: { cart: PricedCart }) {
  const theme = useTheme();
  const router = useRouter();
  const address = useCheckout((state) => state.draft.address);
  const savedMethod = useCheckout((state) => state.draft.payment?.method);
  const setPayment = useCheckout((state) => state.setPayment);
  const [method, setMethod] = useState<PaymentMethod>(savedMethod ?? "card");
  const [card, setCard] = useState(EMPTY_CARD);
  const [error, setError] = useState<string>();
  const { bottomOffset, onBarLayout } = useBottomBarOffset();

  const choose = (next: PaymentMethod) => {
    setMethod(next);
    setError(undefined);
  };

  const submit = () => {
    if (method === "card" && !isCardComplete(card)) {
      setError(CARD_REQUIRED);
      return;
    }
    setError(undefined);
    setPayment(method === "card" ? { method, last4: cardLast4(card.number) } : { method });
    Keyboard.dismiss();
    router.push("/checkout/review");
  };

  return (
    <>
      <KeyboardAwareScrollView bottomOffset={bottomOffset} keyboardShouldPersistTaps="handled" style={{ flex: 1 }}>
        <SummaryToggle
          count={cart.count}
          subtotal={cart.subtotal}
          tax={cart.tax}
          total={cart.total}
          lines={summaryLines(cart)}
        />
        <View style={{ gap: theme.space[3.5], padding: theme.size.screenX }}>
          <Text variant="title" accessibilityRole="header">
            Payment
          </Text>
          {address ? <ShipToCard address={address} onChange={() => router.dismissTo("/checkout/shipping")} /> : null}
          <View accessibilityRole="radiogroup">
            <Text variant="label" color="muted" style={{ marginBottom: theme.space[2] }}>
              Payment method
            </Text>
            <View style={{ gap: theme.space[2.5] }}>
              {PAYMENT_METHODS.map((option) => (
                <RadioCard
                  key={option}
                  title={PAYMENT_METHOD_LABELS[option]}
                  note={option === "card" ? CARD_NOTE : undefined}
                  selected={method === option}
                  onPress={() => choose(option)}
                >
                  {option === "card" ? (
                    <CardFields
                      card={card}
                      onChange={(patch) => setCard((current) => ({ ...current, ...patch }))}
                      onSubmit={submit}
                    />
                  ) : null}
                </RadioCard>
              ))}
            </View>
          </View>
        </View>
      </KeyboardAwareScrollView>
      <CheckoutBottomBar label="Review order" onPress={submit} error={error} onLayout={onBarLayout} />
    </>
  );
}
