import { Geist_400Regular } from "@expo-google-fonts/geist/400Regular";
import { Geist_500Medium } from "@expo-google-fonts/geist/500Medium";
import { Geist_600SemiBold } from "@expo-google-fonts/geist/600SemiBold";
import { Geist_700Bold } from "@expo-google-fonts/geist/700Bold";
import { GeistMono_500Medium } from "@expo-google-fonts/geist-mono/500Medium";
import { useFonts } from "expo-font";
import * as SplashScreen from "expo-splash-screen";
import { useEffect, type ReactNode } from "react";

import { useStoresHydrated } from "@/store/hydration";
import { restoreSession, useSession } from "@/store/session";

const APP_FONTS = {
  Geist_400Regular,
  Geist_500Medium,
  Geist_600SemiBold,
  Geist_700Bold,
  GeistMono_500Medium,
};

function useAppReady() {
  const [fontsLoaded, fontError] = useFonts(APP_FONTS);
  const storesHydrated = useStoresHydrated();
  const sessionKnown = useSession((state) => state.status !== "unknown");

  useEffect(() => {
    restoreSession().catch(() => useSession.setState({ status: "signedOut" }));
  }, []);

  return (fontsLoaded || fontError !== null) && storesHydrated && sessionKnown;
}

export function SplashGate({ children }: { children: ReactNode }) {
  const ready = useAppReady();

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => undefined);
  }, [ready]);

  return ready ? children : null;
}
