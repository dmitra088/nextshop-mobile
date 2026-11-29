import { QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider as NavigationThemeProvider } from "expo-router";
import { StatusBar } from "expo-status-bar";
import type { ReactNode } from "react";
import { KeyboardProvider } from "react-native-keyboard-controller";

import { useAccountCacheCleanup } from "@/data/queries/account";
import { queryClient, useQueryClientLifecycle } from "@/data/query-client";
import { useSettings } from "@/store/settings";
import { navigationTheme } from "@/theme/navigation-theme";
import { ThemeProvider } from "@/theme/theme-provider";
import { useTheme } from "@/theme/use-theme";

function QueryLifecycle() {
  useQueryClientLifecycle();
  useAccountCacheCleanup();
  return null;
}

function NavigationChrome({ children }: { children: ReactNode }) {
  const { mode } = useTheme();
  return (
    <NavigationThemeProvider value={navigationTheme(mode)}>
      <StatusBar style={mode === "dark" ? "light" : "dark"} />
      {children}
    </NavigationThemeProvider>
  );
}

export function RootProviders({ children }: { children: ReactNode }) {
  const appearance = useSettings((state) => state.appearance);
  return (
    <KeyboardProvider>
      <QueryClientProvider client={queryClient}>
        <QueryLifecycle />
        <ThemeProvider appearance={appearance}>
          <NavigationChrome>{children}</NavigationChrome>
        </ThemeProvider>
      </QueryClientProvider>
    </KeyboardProvider>
  );
}
