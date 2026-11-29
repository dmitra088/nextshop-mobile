import type { NativeStackNavigationOptions } from "expo-router";

import { useTheme } from "@/theme/use-theme";

export function useStackScreenOptions(): NativeStackNavigationOptions {
  const { c, type } = useTheme();
  return {
    headerStyle: { backgroundColor: c.card },
    headerTintColor: c.ink,
    headerTitleStyle: { fontFamily: type.navTitle.fontFamily, fontSize: type.navTitle.fontSize, color: c.ink },
    headerShadowVisible: false,
    contentStyle: { backgroundColor: c.card },
  };
}
