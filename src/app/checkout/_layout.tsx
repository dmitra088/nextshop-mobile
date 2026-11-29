import { Stack } from "expo-router";

import { Screen } from "@/components/screen";
import { CheckoutChrome } from "@/features/shell/checkout-chrome";
import { useTheme } from "@/theme/use-theme";

export default function CheckoutLayout() {
  const { c } = useTheme();

  return (
    <Screen>
      <CheckoutChrome />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.card } }}>
        <Stack.Screen name="index" options={{ animation: "none" }} />
        <Stack.Screen name="shipping" />
        <Stack.Screen name="payment" />
        <Stack.Screen name="review" />
      </Stack>
    </Screen>
  );
}
