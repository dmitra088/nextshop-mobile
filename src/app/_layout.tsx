import { Stack } from "expo-router";
import { getFocusedRouteNameFromRoute } from "expo-router/react-navigation";
import * as SplashScreen from "expo-splash-screen";

import { AuthRedirector } from "@/features/shell/auth-redirector";
import { RootProviders } from "@/features/shell/root-providers";
import { tabTitle } from "@/features/shell/routes";
import { SplashGate } from "@/features/shell/splash-gate";
import { useStackScreenOptions } from "@/features/shell/stack-options";
import { ToastHost } from "@/features/shell/toast-host";
import { selectIsSignedIn, useSession } from "@/store/session";

SplashScreen.preventAutoHideAsync().catch(() => undefined);

export { AppErrorBoundary as ErrorBoundary } from "@/features/shell/app-error-boundary";

export const unstable_settings = { anchor: "(tabs)" };

function RootStack() {
  const isSignedIn = useSession(selectIsSignedIn);
  const screenOptions = useStackScreenOptions();

  return (
    <Stack screenOptions={{ ...screenOptions, headerShown: false }}>
      <Stack.Screen name="(tabs)" options={({ route }) => ({ title: tabTitle(getFocusedRouteNameFromRoute(route)) })} />
      <Stack.Screen name="products/[id]" options={{ headerShown: true, title: "" }} />
      <Stack.Screen name="search" options={{ animation: "fade" }} />
      <Stack.Screen name="track" options={{ headerShown: true, title: "Track an order" }} />
      <Stack.Protected guard={!isSignedIn}>
        <Stack.Screen name="(auth)" options={{ presentation: "modal" }} />
      </Stack.Protected>
      <Stack.Protected guard={isSignedIn} redirectTo="/cart">
        <Stack.Screen name="checkout" options={{ presentation: "fullScreenModal", gestureEnabled: false }} />
      </Stack.Protected>
      <Stack.Protected guard={isSignedIn}>
        <Stack.Screen
          name="order/[id]"
          options={{ headerShown: true, title: "", headerBackVisible: false, gestureEnabled: false }}
        />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SplashGate>
      <RootProviders>
        <RootStack />
        <ToastHost />
        <AuthRedirector />
      </RootProviders>
    </SplashGate>
  );
}
