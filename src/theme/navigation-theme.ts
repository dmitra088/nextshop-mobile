import { DarkTheme, DefaultTheme, type Theme } from "expo-router";

import { fonts, palette, type ThemeMode } from "./tokens";

function createNavigationTheme(mode: ThemeMode): Theme {
  const base = mode === "dark" ? DarkTheme : DefaultTheme;
  const c = palette[mode];
  return {
    ...base,
    dark: mode === "dark",
    colors: {
      ...base.colors,
      primary: c.ink,
      background: c.card,
      card: c.card,
      text: c.ink,
      border: c.line2,
      notification: c.ink,
    },
    fonts: {
      regular: { fontFamily: fonts.regular, fontWeight: "normal" },
      medium: { fontFamily: fonts.medium, fontWeight: "normal" },
      bold: { fontFamily: fonts.semibold, fontWeight: "normal" },
      heavy: { fontFamily: fonts.bold, fontWeight: "normal" },
    },
  };
}

const navigationThemes: Record<ThemeMode, Theme> = {
  light: createNavigationTheme("light"),
  dark: createNavigationTheme("dark"),
};

export const navigationTheme = (mode: ThemeMode): Theme => navigationThemes[mode];
