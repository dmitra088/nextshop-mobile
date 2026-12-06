import { Pressable, type StyleProp, type TextStyle, type ViewStyle } from "react-native";

import type { ColorName, fonts, TypeVariant } from "@/theme/tokens";
import { useTheme } from "@/theme/use-theme";

import { Text } from "./text";

type LinkSize = 12.5 | 13 | 13.5 | 14;

type TextLinkProps = {
  label: string;
  onPress: () => void;
  size?: LinkSize;
  weight?: "regular" | "medium" | "semibold";
  color?: ColorName;
  underline?: boolean;
  accessibilityRole?: "link" | "button";
  accessibilityLabel?: string;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  testID?: string;
};

const LINE_HEIGHTS: Record<LinkSize, number> = { 12.5: 18, 13: 16, 13.5: 19, 14: 20 };

export function TextLink({
  label,
  onPress,
  size = 14,
  weight = "medium",
  color = "accent",
  underline = true,
  accessibilityRole = "link",
  accessibilityLabel,
  accessibilityHint,
  style,
  textStyle,
  testID,
}: TextLinkProps) {
  const theme = useTheme();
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
      style={({ pressed }) => [pressed && { opacity: 0.6 }, style]}
    >
      <Text
        color={color}
        font={weight}
        decoration={underline ? "underline" : undefined}
        style={[{ fontSize: size, lineHeight }, textStyle]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export type LinkedTextPart =
  string | { text: string; font?: keyof typeof fonts; color?: ColorName } | { link: string; onPress: () => void };

type LinkedTextProps = {
  parts: readonly LinkedTextPart[];
  variant?: TypeVariant;
  size?: { fontSize: number; lineHeight: number };
  color?: ColorName;
  linkColor?: ColorName;
  linkWeight?: "regular" | "medium" | "semibold";
  align?: "left" | "center";
};

export function LinkedText({
  parts,
  variant = "body",
  size,
  color = "ink",
  linkColor = "accent",
  linkWeight = "medium",
  align = "left",
}: LinkedTextProps) {
  return (
    <Text variant={variant} color={color} style={[size, { textAlign: align }]}>
      {parts.map((part, index) => {
        if (typeof part === "string") return part;
        if ("text" in part) {
          return (
            <Text key={index} variant={variant} color={part.color ?? color} font={part.font} style={size}>
              {part.text}
            </Text>
          );
        }
        return (
          <Text
            key={index}
            variant={variant}
            color={linkColor}
            font={linkWeight}
            decoration="underline"
            accessibilityRole="link"
            onPress={part.onPress}
            suppressHighlighting
            style={size}
          >
            {part.link}
          </Text>
        );
      })}
    </Text>
  );
}
