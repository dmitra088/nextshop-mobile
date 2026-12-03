import { useEffect, useState } from "react";
import { Platform } from "react-native";

import { appleSignInAvailable, googleSignInStatus } from "@/data/auth/native";
import { config } from "@/data/config";

export function useSocialAvailability() {
  const [apple, setApple] = useState(() => Platform.OS === "ios" && config.appleSignIn);
  const [google, setGoogle] = useState(true);

  useEffect(() => {
    let active = true;
    appleSignInAvailable()
      .then((available) => {
        if (active) setApple(available);
      })
      .catch(() => {
        if (active) setApple(false);
      });
    googleSignInStatus()
      .then((status) => {
        if (active) setGoogle(status !== "no_play_services");
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  return { apple, google };
}
