import { View } from "react-native";

import { Button } from "@/components/button";
import { Text } from "@/components/text";
import { useTheme } from "@/theme/use-theme";

const BENEFITS_TITLE = "Your orders, addresses and returns";

const BENEFITS = [
  "Order history and reorder in one click",
  "Saved addresses and payment methods",
  "Self-serve returns without contacting support",
] as const;

type AccountBenefitsProps = { onSignIn: () => void; onCreateAccount: () => void };

export function AccountBenefits({ onSignIn, onCreateAccount }: AccountBenefitsProps) {
  const theme = useTheme();
  return (
    <View
      style={{
        marginTop: theme.space[1],
        marginHorizontal: theme.size.screenX,
        gap: theme.space[3.5],
        padding: theme.space[5],
        borderWidth: 1,
        borderColor: theme.c.line2,
        borderRadius: theme.radius.card,
      }}
    >
      <Text variant="headline" accessibilityRole="header">
        {BENEFITS_TITLE}
      </Text>
      <View style={{ gap: theme.space[2] }}>
        {BENEFITS.map((benefit) => (
          <View
            key={benefit}
            accessible
            accessibilityLabel={benefit}
            style={{ flexDirection: "row", gap: theme.space[2.5] }}
          >
            <Text variant="callout" font="semibold" style={{ fontSize: 13.5 }}>
              ✓
            </Text>
            <Text variant="callout" color="muted" style={{ flex: 1, fontSize: 13.5 }}>
              {benefit}
            </Text>
          </View>
        ))}
      </View>
      <View style={{ gap: theme.space[2.5], marginTop: theme.space[1] }}>
        <Button label="Sign in" onPress={onSignIn} />
        <Button variant="secondary" label="Create account" onPress={onCreateAccount} />
      </View>
    </View>
  );
}
