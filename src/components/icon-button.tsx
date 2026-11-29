import type { LucideIcon } from "lucide-react-native";
import { Pressable, type AccessibilityState, type Insets, type StyleProp, type ViewStyle } from "react-native";

import type { ColorName } from "@/theme/tokens";
import { useTheme } from "@/theme/use-theme";

import { Icon } from "./icon";

export type IconButtonProps = {
  icon: LucideIcon;
  accessibilityLabel: string;
  onPress: () => void;
  size?: number;
  color?: ColorName;
  fill?: ColorName;
  disabled?: boolean;
  accessibilityHint?: string;
  accessibilityState?: AccessibilityState;
  hitSlop?: Insets;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

export function IconButton({
  icon,
  accessibilityLabel,
  onPress,
  size,
  color = "ink",
  fill,
  disabled = false,
  accessibilityHint,
  accessibilityState,
  hitSlop,
  style,
  testID,
}: IconButtonProps) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ ...accessibilityState, disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={hitSlop}
      testID={testID}
      style={({ pressed }) => [
        {
          width: theme.size.hitTarget,
          height: theme.size.hitTarget,
          borderRadius: theme.size.hitTarget / 2,
          alignItems: "center",
          justifyContent: "center",
        },
        pressed && { backgroundColor: theme.c.wash },
        style,
      ]}
    >
      <Icon icon={icon} size={size} color={disabled ? "faint" : color} fill={fill} />
    </Pressable>
  );
}
