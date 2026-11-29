import { navigationTheme } from "./navigation-theme";
import { fonts, palette } from "./tokens";

jest.mock("expo-router", () => {
  const systemFont = { fontFamily: "System", fontWeight: "400" };
  const base = {
    dark: false,
    colors: {
      primary: "system-primary",
      background: "system-background",
      card: "system-card",
      text: "system-text",
      border: "system-border",
      notification: "system-notification",
    },
    fonts: { regular: systemFont, medium: systemFont, bold: systemFont, heavy: systemFont },
  };
  return { DefaultTheme: base, DarkTheme: { ...base, dark: true } };
});

describe("navigationTheme", () => {
  it.each(["light", "dark"] as const)("maps the %s palette onto React Navigation colours", (mode) => {
    const theme = navigationTheme(mode);

    expect(theme.dark).toBe(mode === "dark");
    expect(theme.colors).toEqual({
      primary: palette[mode].ink,
      background: palette[mode].card,
      card: palette[mode].card,
      text: palette[mode].ink,
      border: palette[mode].line2,
      notification: palette[mode].ink,
    });
  });

  it("uses Geist families for every navigation font", () => {
    const { fonts: navigationFonts } = navigationTheme("light");

    expect(navigationFonts.regular.fontFamily).toBe(fonts.regular);
    expect(navigationFonts.medium.fontFamily).toBe(fonts.medium);
    expect(navigationFonts.bold.fontFamily).toBe(fonts.semibold);
    expect(navigationFonts.heavy.fontFamily).toBe(fonts.bold);
  });

  it("returns the same object for the same mode", () => {
    expect(navigationTheme("dark")).toBe(navigationTheme("dark"));
  });
});
