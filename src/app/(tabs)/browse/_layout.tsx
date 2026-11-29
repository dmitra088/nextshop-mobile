import { Stack } from "expo-router";

import { TAB_TITLES } from "@/features/shell/routes";
import { useStackScreenOptions } from "@/features/shell/stack-options";

export const unstable_settings = { anchor: "index" };

export default function BrowseLayout() {
  const screenOptions = useStackScreenOptions();

  return (
    <Stack screenOptions={screenOptions}>
      <Stack.Screen name="index" options={{ headerShown: false, title: TAB_TITLES.browse }} />
      <Stack.Screen name="deals" options={{ title: "" }} />
      <Stack.Screen name="[...slug]" options={{ title: "" }} />
    </Stack>
  );
}
