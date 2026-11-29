import * as SystemUI from "expo-system-ui";
import { useEffect, type ReactNode } from "react";
import { Appearance as AppearanceModule, useColorScheme } from "react-native";

import type { Appearance } from "@/domain/types";

import type { ThemeMode } from "./tokens";
import { ThemeContext, themes } from "./use-theme";

type ThemeProviderProps = { appearance: Appearance; children: ReactNode };

export function ThemeProvider({ appearance, children }: ThemeProviderProps) {
  const systemScheme = useColorScheme();
  const mode: ThemeMode = appearance === "system" ? (systemScheme ?? "light") : appearance;
  const theme = themes[mode];

  useEffect(() => {
    AppearanceModule.setColorScheme(appearance === "system" ? "auto" : appearance);
  }, [appearance]);

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(theme.c.card).catch(() => undefined);
  }, [theme]);

  return <ThemeContext value={theme}>{children}</ThemeContext>;
}
