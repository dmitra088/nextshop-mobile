import { View, type StyleProp, type ViewStyle } from "react-native";

import { useTheme } from "@/theme/use-theme";

import { Text } from "./text";

type SaleBadgeProps = {
  percent: number;
  variant?: "compact" | "save";
  accessible?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function SaleBadge({ percent, variant = "compact", accessible = true, style }: SaleBadgeProps) {
  const { c, radius } = useTheme();
  if (percent <= 0) return null;
  return (
    <View
      accessible={accessible}
      accessibilityLabel={accessible ? `${percent}% off` : undefined}
      style={[
        {
          alignSelf: "flex-start",
          paddingVertical: 5,
          paddingHorizontal: variant === "save" ? 7 : 6,
          borderRadius: radius.badge,
          backgroundColor: c.dealSoft,
        },
        style,
      ]}
    >
      <Text variant="badge" color="deal" maxFontSizeMultiplier={1.3}>
        {variant === "save" ? `SAVE ${percent}%` : `−${percent}%`}
      </Text>
    </View>
  );
}
