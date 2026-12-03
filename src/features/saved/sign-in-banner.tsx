import { View } from "react-native";

import { SmallButton } from "@/components/small-button";
import { Text } from "@/components/text";
import { useTheme } from "@/theme/use-theme";

const SAVED_ON_DEVICE = "Saved on this phone. Sign in to keep your list on every device.";

type SignInBannerProps = { onSignIn: () => void };

export function SignInBanner({ onSignIn }: SignInBannerProps) {
  const theme = useTheme();
  return (
    <View
      style={{
        marginTop: theme.space[1],
        marginHorizontal: theme.size.screenX,
        marginBottom: theme.space[2],
        flexDirection: "row",
        alignItems: "center",
        gap: theme.space[3],
        paddingVertical: theme.space[3],
        paddingRight: theme.space[3],
        paddingLeft: theme.space[4],
        borderWidth: 1,
        borderColor: theme.c.line2,
        borderRadius: theme.radius.card,
        backgroundColor: theme.c.canvas,
      }}
    >
      <Text variant="callout" color="muted" style={{ flex: 1, fontSize: 13.5 }}>
        {SAVED_ON_DEVICE}
      </Text>
      <SmallButton label="Sign in" accessibilityHint="Keeps your saved list on every device" onPress={onSignIn} />
    </View>
  );
}
