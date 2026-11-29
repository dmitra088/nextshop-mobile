import type { LucideIcon } from "lucide-react-native";
import { Pressable, type StyleProp, type ViewStyle } from "react-native";

import { useTheme } from "@/theme/use-theme";

import { Icon } from "./icon";
import { Text } from "./text";

type SmallButtonProps = {
  label: string;
  onPress: () => void;
  icon?: LucideIcon;
  disabled?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

export function SmallButton({
  label,
  onPress,
  icon,
  disabled = false,
  accessibilityLabel,
  accessibilityHint,
  style,
  testID,
}: SmallButtonProps) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [
        {
          minHeight: theme.size.hitTarget,
          paddingHorizontal: theme.space[3.5],
          borderWidth: 1,
          borderColor: theme.c.line3,
          borderRadius: theme.radius.button,
          backgroundColor: pressed ? theme.c.wash : theme.c.card,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: theme.space[2],
        },
        disabled && { opacity: 0.5 },
        style,
      ]}
    >
      {icon ? <Icon icon={icon} size={18} /> : null}
      <Text font="semibold" numberOfLines={1} style={{ fontSize: 13.5, lineHeight: 18 }}>
        {label}
      </Text>
    </Pressable>
  );
}
