import { useRouter } from "expo-router";
import Truck from "lucide-react-native/icons/truck";
import { useEffect, useRef, useState } from "react";
import { Keyboard, View, type TextInputInstance } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";

import { Icon } from "@/components/icon";
import { SummaryToggle } from "@/components/summary-toggle";
import { Text } from "@/components/text";
import { TextField } from "@/components/text-field";
import type { PricedCart } from "@/domain/cart";
import { isCompleteAddress } from "@/domain/checkout";
import type { Address } from "@/domain/types";
import { useCheckout } from "@/store/checkout";
import { useTheme } from "@/theme/use-theme";

import { CheckoutBottomBar, useBottomBarOffset } from "./checkout-bottom-bar";
import { summaryLines } from "./checkout-lines";

const SHIPPING_REQUIRED = "Every field is required before payment.";

const NOTE_TEXT = { fontSize: 13.5, lineHeight: 20 } as const;

type ShippingFormProps = { cart: PricedCart; initial: Address };

export function ShippingForm({ cart, initial }: ShippingFormProps) {
  const theme = useTheme();
  const router = useRouter();
  const setAddress = useCheckout((state) => state.setAddress);
  const setAddressInput = useCheckout((state) => state.setAddressInput);
  const [values, setValues] = useState(initial);
  const [error, setError] = useState<string>();
  const { bottomOffset, onBarLayout } = useBottomBarOffset();
  const line1Field = useRef<TextInputInstance>(null);
  const cityField = useRef<TextInputInstance>(null);
  const postcodeField = useRef<TextInputInstance>(null);
  const phoneField = useRef<TextInputInstance>(null);

  useEffect(() => {
    setAddressInput(values);
  }, [values, setAddressInput]);

  const bind = (key: keyof Address) => ({
    value: values[key],
    onChangeText: (text: string) => setValues((current) => ({ ...current, [key]: text })),
  });

  const submit = () => {
    if (!isCompleteAddress(values)) {
      setError(SHIPPING_REQUIRED);
      return;
    }
    setError(undefined);
    setAddress(values);
    Keyboard.dismiss();
    router.push("/checkout/payment");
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
            Shipping
          </Text>
          <TextField
            label="Full name"
            {...bind("name")}
            autoComplete="name"
            textContentType="name"
            autoCapitalize="words"
            autoCorrect={false}
            maxLength={80}
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => line1Field.current?.focus()}
          />
          <TextField
            ref={line1Field}
            label="Address"
            {...bind("line1")}
            autoComplete="address-line1"
            textContentType="streetAddressLine1"
            autoCapitalize="words"
            autoCorrect={false}
            maxLength={120}
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => cityField.current?.focus()}
          />
          <View style={{ flexDirection: "row", gap: theme.space[3] }}>
            <TextField
              ref={cityField}
              label="City"
              {...bind("city")}
              autoComplete="postal-address-locality"
              textContentType="addressCity"
              autoCapitalize="words"
              autoCorrect={false}
              maxLength={60}
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => postcodeField.current?.focus()}
              style={{ flex: 1 }}
            />
            <TextField
              ref={postcodeField}
              label="Postcode"
              {...bind("postcode")}
              autoComplete="postal-code"
              textContentType="postalCode"
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={12}
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => phoneField.current?.focus()}
              style={{ flex: 1 }}
            />
          </View>
          <TextField
            ref={phoneField}
            label="Phone"
            {...bind("phone")}
            keyboardType="phone-pad"
            autoComplete="tel"
            textContentType="telephoneNumber"
            maxLength={24}
            returnKeyType="done"
            onSubmitEditing={submit}
          />
          <View style={{ flexDirection: "row", gap: theme.space[2.5] }}>
            <Icon icon={Truck} size={18} style={{ marginTop: 1 }} />
            <Text color="muted" style={[NOTE_TEXT, { flex: 1 }]}>
              <Text font="semibold" style={NOTE_TEXT}>
                Free delivery
              </Text>
              {" on every order, usually within 5 days."}
            </Text>
          </View>
        </View>
      </KeyboardAwareScrollView>
      <CheckoutBottomBar label="Continue to payment" onPress={submit} error={error} onLayout={onBarLayout} />
    </>
  );
}
