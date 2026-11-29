import { Pressable, Text as NativeText, type StyleProp, type TextStyle, type ViewStyle } from "react-native";

import type { ColorName } from "@/theme/tokens";
import { useTheme } from "@/theme/use-theme";

import { Text } from "./text";

type LinkSize = 13 | 13.5 | 14;

type TextLinkProps = {
  label: string;
  onPress: () => void;
  size?: LinkSize;
  weight?: "medium" | "semibold";
  color?: ColorName;
  underline?: boolean;
  inline?: boolean;
  accessibilityRole?: "link" | "button";
  accessibilityLabel?: string;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  testID?: string;
};

const LINE_HEIGHTS: Record<LinkSize, number> = { 13: 16, 13.5: 19, 14: 20 };

export function TextLink({
  label,
  onPress,
  size = 14,
  weight = "medium",
  color = "accent",
  underline = true,
  inline = false,
  accessibilityRole = "link",
  accessibilityLabel,
  accessibilityHint,
  style,
  textStyle,
  testID,
}: TextLinkProps) {
  const theme = useTheme();
  const decoration: TextStyle = underline ? { textDecorationLine: "underline" } : {};

  if (inline) {
    return (
      <NativeText
        accessibilityRole={accessibilityRole}
        accessibilityLabel={accessibilityLabel}
        accessibilityHint={accessibilityHint}
        onPress={onPress}
        suppressHighlighting
        testID={testID}
        style={[{ color: theme.c[color], fontFamily: theme.fonts[weight] }, decoration, textStyle]}
      >
        {label}
      </NativeText>
    );
  }

  const lineHeight = LINE_HEIGHTS[size];
  const slop = Math.max(0, (theme.size.hitTarget - lineHeight) / 2);

  return (
    <Pressable
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      onPress={onPress}
      hitSlop={{ top: slop, bottom: slop, left: theme.space[1], right: theme.space[1] }}
      testID={testID}
      style={({ pressed }) => [{ alignSelf: "flex-start" }, pressed && { opacity: 0.6 }, style]}
    >
      <Text color={color} font={weight} style={[{ fontSize: size, lineHeight }, decoration, textStyle]}>
        {label}
      </Text>
    </Pressable>
  );
}
