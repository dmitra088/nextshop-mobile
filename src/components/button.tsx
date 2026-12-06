import type { LucideIcon } from "lucide-react-native";
import type { ReactNode } from "react";
import { ActivityIndicator, Pressable, type StyleProp, type ViewStyle } from "react-native";

import { useTheme } from "@/theme/use-theme";

import { Icon } from "./icon";
import { Text } from "./text";

export type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: "primary" | "secondary";
  size?: "regular" | "small";
  loading?: boolean;
  loadingLabel?: string;
  disabled?: boolean;
  icon?: LucideIcon;
  leading?: ReactNode;
  fullWidth?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

export function Button({
  label,
  onPress,
  variant = "primary",
  size = "regular",
  loading = false,
  loadingLabel,
  disabled = false,
  icon,
  leading,
  fullWidth = true,
  accessibilityLabel,
  accessibilityHint,
  style,
  testID,
}: ButtonProps) {
  const theme = useTheme();
  const { c } = theme;
  const primary = variant === "primary";
  const small = size === "small";
  const text = loading ? (loadingLabel ?? label) : label;
  const blocked = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? text}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ busy: loading, disabled: blocked }}
      disabled={blocked}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [
        {
          minHeight: small ? theme.size.hitTarget : theme.size.control,
          paddingHorizontal: small ? theme.space[3.5] : theme.space[4],
          borderRadius: theme.radius.button,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: theme.space[2.5],
          alignSelf: fullWidth ? "stretch" : "flex-start",
        },
        primary
          ? { backgroundColor: pressed ? c.inkPressed : c.ink }
          : { backgroundColor: pressed ? c.wash : c.card, borderWidth: 1.5, borderColor: c.line4 },
        loading && { opacity: 0.85 },
        disabled && !loading && { opacity: 0.5 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={primary ? c.onInk : c.ink} />
      ) : icon ? (
        <Icon icon={icon} size={18} color={primary ? "onInk" : "ink"} />
      ) : (
        leading
      )}
      <Text
        variant="button"
        color={primary ? "onInk" : "ink"}
        numberOfLines={1}
        style={small && { fontSize: 13.5, lineHeight: 18 }}
      >
        {text}
      </Text>
    </Pressable>
  );
}
