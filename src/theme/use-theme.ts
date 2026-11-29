import { createContext, use } from "react";

import * as tokens from "./tokens";

export type Theme = {
  mode: tokens.ThemeMode;
  c: tokens.Palette;
  type: typeof tokens.type;
  fonts: typeof tokens.fonts;
  space: typeof tokens.space;
  radius: typeof tokens.radius;
  size: typeof tokens.size;
};

function createTheme(mode: tokens.ThemeMode): Theme {
  return {
    mode,
    c: tokens.palette[mode],
    type: tokens.type,
    fonts: tokens.fonts,
    space: tokens.space,
    radius: tokens.radius,
    size: tokens.size,
  };
}

export const themes: Record<tokens.ThemeMode, Theme> = {
  light: createTheme("light"),
  dark: createTheme("dark"),
};

export const ThemeContext = createContext<Theme | null>(null);

export function useTheme(): Theme {
  const theme = use(ThemeContext);
  if (!theme) throw new Error("useTheme() needs a <ThemeProvider> above it in the tree.");
  return theme;
}
