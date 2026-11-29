import { View, type StyleProp, type ViewStyle } from "react-native";

import { useTheme } from "@/theme/use-theme";

import { Text } from "./text";
import { TextLink } from "./text-link";

type SectionHeaderProps = {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
  variant?: "headline" | "overline";
  actionAccessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
};

export function SectionHeader({
  title,
  actionLabel,
  onAction,
  variant = "headline",
  actionAccessibilityLabel,
  style,
}: SectionHeaderProps) {
  const theme = useTheme();
  return (
    <View style={[{ minHeight: theme.size.hitTarget, flexDirection: "row", alignItems: "center" }, style]}>
      <Text
        variant={variant}
        color={variant === "overline" ? "subtle" : "ink"}
        accessibilityRole="header"
        style={{ flex: 1 }}
      >
        {title}
      </Text>
      {actionLabel && onAction ? (
        <TextLink
          label={actionLabel}
          onPress={onAction}
          underline={false}
          accessibilityLabel={actionAccessibilityLabel}
        />
      ) : null}
    </View>
  );
}
