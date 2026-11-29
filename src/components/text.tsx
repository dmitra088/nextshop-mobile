import { Text as NativeText, type TextProps as NativeTextProps } from "react-native";

import type { ColorName, TypeVariant, fonts } from "@/theme/tokens";
import { useTheme } from "@/theme/use-theme";

export type TextProps = NativeTextProps & {
  variant?: TypeVariant;
  color?: ColorName;
  font?: keyof typeof fonts;
};

export function Text({ variant = "body", color = "ink", font, style, ...rest }: TextProps) {
  const theme = useTheme();
  return (
    <NativeText
      style={[theme.type[variant], { color: theme.c[color] }, font && { fontFamily: theme.fonts[font] }, style]}
      {...rest}
    />
  );
}
