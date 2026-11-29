import { Stack } from "expo-router";

import { useTheme } from "@/theme/use-theme";

export const unstable_settings = { anchor: "login" };

export default function AuthLayout() {
  const { c } = useTheme();

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.card } }}>
      <Stack.Screen name="login" />
      <Stack.Screen name="register" />
      <Stack.Screen name="forgot-password" />
    </Stack>
  );
}
