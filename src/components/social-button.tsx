import {
  AppleAuthenticationButton,
  AppleAuthenticationButtonStyle,
  AppleAuthenticationButtonType,
} from "expo-apple-authentication";
import { Platform, View } from "react-native";

import { useTheme } from "@/theme/use-theme";

import { Button } from "./button";
import { GoogleMark } from "./google-mark";

type SocialButtonProps = {
  provider: "apple" | "google";
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  testID?: string;
};

export function SocialButton({ provider, onPress, loading = false, disabled = false, testID }: SocialButtonProps) {
  const theme = useTheme();

  if (provider === "google") {
    return (
      <Button
        variant="secondary"
        label="Continue with Google"
        loadingLabel="Connecting to Google…"
        leading={<GoogleMark />}
        loading={loading}
        disabled={disabled}
        onPress={onPress}
        testID={testID}
      />
    );
  }

  if (Platform.OS !== "ios") return null;

  const blocked = loading || disabled;
  return (
    <View testID={testID} style={{ opacity: blocked ? 0.5 : 1, pointerEvents: blocked ? "none" : "auto" }}>
      <AppleAuthenticationButton
        buttonType={AppleAuthenticationButtonType.CONTINUE}
        buttonStyle={
          theme.mode === "dark" ? AppleAuthenticationButtonStyle.WHITE : AppleAuthenticationButtonStyle.BLACK
        }
        cornerRadius={theme.radius.button}
        onPress={onPress}
        style={{ width: "100%", height: theme.size.control }}
      />
    </View>
  );
}
