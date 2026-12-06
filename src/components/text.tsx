import { Children, isValidElement, type ReactNode } from "react";
import { Platform, Text as NativeText, type TextProps as NativeTextProps } from "react-native";

import type { ColorName, TypeVariant, fonts } from "@/theme/tokens";
import { useTheme } from "@/theme/use-theme";

export type TextDecoration = "underline" | "line-through";

export type TextProps = NativeTextProps & {
  variant?: TypeVariant;
  color?: ColorName;
  font?: keyof typeof fonts;
  decoration?: TextDecoration;
};

type NestedTextProps = { children?: ReactNode; decoration?: TextDecoration };

const REMOUNT_DECORATED_TEXT = Platform.OS === "android";

function drawnValue(key: string, value: unknown) {
  return key === "children" || typeof value === "function" ? undefined : value;
}

function hasNestedDecoration(children: ReactNode): boolean {
  return Children.toArray(children).some(
    (child) =>
      isValidElement<NestedTextProps>(child) &&
      (child.props.decoration !== undefined || hasNestedDecoration(child.props.children))
  );
}

function drawnContent(children: ReactNode): string {
  return Children.toArray(children)
    .map((child) => {
      if (typeof child === "string" || typeof child === "number") return String(child);
      if (!isValidElement<NestedTextProps>(child)) return "";
      return `${JSON.stringify(child.props, drawnValue)}(${drawnContent(child.props.children)})`;
    })
    .join("");
}

export function Text({ variant = "body", color = "ink", font, decoration, style, ...rest }: TextProps) {
  const theme = useTheme();
  const redrawKey =
    REMOUNT_DECORATED_TEXT && (decoration !== undefined || hasNestedDecoration(rest.children))
      ? [theme.mode, variant, color, font, decoration, JSON.stringify(style), drawnContent(rest.children)].join("|")
      : undefined;
  return (
    <NativeText
      key={redrawKey}
      style={[
        theme.type[variant],
        { color: theme.c[color] },
        font && { fontFamily: theme.fonts[font] },
        decoration && { textDecorationLine: decoration },
        style,
      ]}
      {...rest}
    />
  );
}
