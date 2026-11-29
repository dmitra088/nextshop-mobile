import { View, type StyleProp, type ViewStyle } from "react-native";

import { useTheme } from "@/theme/use-theme";

import { Text } from "./text";

type CountBadgeProps = { count: number; style?: StyleProp<ViewStyle> };

export function CountBadge({ count, style }: CountBadgeProps) {
  const { c, fonts } = useTheme();
  if (count <= 0) return null;
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={[
        {
          minWidth: 20,
          minHeight: 20,
          paddingHorizontal: 5,
          borderRadius: 10,
          borderWidth: 2,
          borderColor: c.card,
          backgroundColor: c.ink,
          alignItems: "center",
          justifyContent: "center",
          pointerEvents: "none",
        },
        style,
      ]}
    >
      <Text
        color="onInk"
        maxFontSizeMultiplier={1.3}
        style={{ fontFamily: fonts.semibold, fontSize: 11, lineHeight: 16, textAlign: "center" }}
      >
        {count > 99 ? "99+" : String(count)}
      </Text>
    </View>
  );
}
