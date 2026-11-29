import { View, type StyleProp, type ViewStyle } from "react-native";

import { useTheme } from "@/theme/use-theme";

import { Text } from "./text";

type LargeTitleProps = {
  title: string;
  subtitle?: string;
  inline?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function LargeTitle({ title, subtitle, inline = false, style }: LargeTitleProps) {
  const theme = useTheme();
  return (
    <View
      style={[
        {
          minHeight: theme.size.header,
          flexDirection: "row",
          alignItems: inline ? "baseline" : "flex-end",
          gap: theme.space[2.5],
          paddingHorizontal: theme.size.screenX,
          paddingBottom: theme.space[2],
        },
        inline && { minHeight: 0, paddingTop: theme.space[2.5], paddingBottom: 0 },
        style,
      ]}
    >
      <Text variant="largeTitle" accessibilityRole="header" style={{ flexShrink: 1 }}>
        {title}
      </Text>
      {subtitle ? (
        <Text
          variant="label"
          color="muted"
          style={[{ lineHeight: inline ? 18 : 20 }, !inline && { marginLeft: "auto" }]}
        >
          {subtitle}
        </Text>
      ) : null}
    </View>
  );
}
