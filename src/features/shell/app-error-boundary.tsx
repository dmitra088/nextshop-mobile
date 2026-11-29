import type { ErrorBoundaryProps } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";

import { ErrorState } from "@/components/error-state";
import { Screen } from "@/components/screen";
import { useSettings } from "@/store/settings";
import { ThemeProvider } from "@/theme/theme-provider";

export function AppErrorBoundary({ retry }: ErrorBoundaryProps) {
  const appearance = useSettings((state) => state.appearance);

  useEffect(() => {
    SplashScreen.hideAsync().catch(() => undefined);
  }, []);

  return (
    <ThemeProvider appearance={appearance}>
      <Screen edges={["top", "bottom"]} testID="screen-error">
        <ErrorState onRetry={retry} style={{ flex: 1, justifyContent: "center" }} />
      </Screen>
    </ThemeProvider>
  );
}
