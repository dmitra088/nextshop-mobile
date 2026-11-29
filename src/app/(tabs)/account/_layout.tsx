import { Stack } from "expo-router";

import { ACCOUNT_SCREENS } from "@/features/shell/protected-routes";
import { TAB_TITLES } from "@/features/shell/routes";
import { useStackScreenOptions } from "@/features/shell/stack-options";
import { selectIsSignedIn, useSession } from "@/store/session";

export const unstable_settings = { anchor: "index" };

export default function AccountLayout() {
  const isSignedIn = useSession(selectIsSignedIn);
  const screenOptions = useStackScreenOptions();

  return (
    <Stack screenOptions={screenOptions}>
      <Stack.Screen name="index" options={{ headerShown: false, title: TAB_TITLES.account }} />
      <Stack.Protected guard={isSignedIn} redirectTo="/account">
        {ACCOUNT_SCREENS.map(({ name, title }) => (
          <Stack.Screen key={name} name={name} options={{ title }} />
        ))}
      </Stack.Protected>
    </Stack>
  );
}
