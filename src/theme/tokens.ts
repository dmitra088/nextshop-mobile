export const palette = {
  light: {
    card: "#ffffff",
    canvas: "#fafaf9",
    panel: "#fcfcfb",
    wash: "#f2f1f0",
    stripe: "#eeedec",
    stripeAlt: "#f7f6f5",
    ink: "#171717",
    inkPressed: "#333333",
    onInk: "#ffffff",
    onInkDim: "#c9c9c6",
    muted: "#5c5c58",
    subtle: "#6b6b67",
    faint: "#a3a39f",
    field: "#8f8e8a",
    line1: "rgba(23,23,23,0.07)",
    line2: "rgba(23,23,23,0.12)",
    line3: "rgba(23,23,23,0.18)",
    line4: "rgba(23,23,23,0.26)",
    scrim: "rgba(23,23,23,0.4)",
    accent: "#2e69b2",
    accentStrong: "#0b4c92",
    accentDim: "#4773ab",
    accentSoft: "#e7f1fe",
    deal: "#994a00",
    dealSoft: "#feece1",
    success: "#006836",
  },
  dark: {
    card: "#1a1a19",
    canvas: "#211f1e",
    panel: "#1e1e1c",
    wash: "#302f2c",
    stripe: "#262523",
    stripeAlt: "#2e2d2a",
    ink: "#f2f1ef",
    inkPressed: "#d6d5d2",
    onInk: "#17171a",
    onInkDim: "#5a5a57",
    muted: "#adaca7",
    subtle: "#97958f",
    faint: "#7d7b76",
    field: "#6e6d69",
    line1: "rgba(255,255,255,0.09)",
    line2: "rgba(255,255,255,0.15)",
    line3: "rgba(255,255,255,0.22)",
    line4: "rgba(255,255,255,0.3)",
    scrim: "rgba(0,0,0,0.6)",
    accent: "#75aef5",
    accentStrong: "#a3ceff",
    accentDim: "#5c88c1",
    accentSoft: "#1c2f46",
    deal: "#ffbb87",
    dealSoft: "#452813",
    success: "#63d18f",
  },
} as const;

export type ThemeMode = keyof typeof palette;

export type ColorName = keyof typeof palette.light;

export type Palette = Record<ColorName, string>;

export const fonts = {
  regular: "Geist_400Regular",
  medium: "Geist_500Medium",
  semibold: "Geist_600SemiBold",
  bold: "Geist_700Bold",
  mono: "GeistMono_500Medium",
} as const;

export const type = {
  display: { fontFamily: fonts.semibold, fontSize: 28, lineHeight: 32, letterSpacing: -0.7 },
  price: { fontFamily: fonts.semibold, fontSize: 26, lineHeight: 30, letterSpacing: -0.5 },
  largeTitle: { fontFamily: fonts.semibold, fontSize: 28, lineHeight: 34, letterSpacing: -0.7 },
  title: { fontFamily: fonts.semibold, fontSize: 22, lineHeight: 28, letterSpacing: -0.4 },
  productName: { fontFamily: fonts.semibold, fontSize: 20, lineHeight: 25, letterSpacing: -0.2 },
  headline: { fontFamily: fonts.semibold, fontSize: 17, lineHeight: 22, letterSpacing: -0.2 },
  navTitle: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 20 },
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22 },
  input: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 20 },
  button: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 20 },
  callout: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20 },
  cardName: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 19 },
  label: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 16 },
  footnote: { fontFamily: fonts.regular, fontSize: 12.5, lineHeight: 17 },
  caption: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 16 },
  tab: { fontFamily: fonts.medium, fontSize: 10.5, lineHeight: 12 },
  overline: { fontFamily: fonts.mono, fontSize: 11, lineHeight: 14, letterSpacing: 1.3, textTransform: "uppercase" },
  badge: { fontFamily: fonts.mono, fontSize: 10.5, lineHeight: 12, letterSpacing: 0.6 },
  wordmark: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 22, letterSpacing: -0.36 },
} as const;

export type TypeVariant = keyof typeof type;

export const space = { 0.5: 2, 1: 4, 1.5: 6, 2: 8, 2.5: 10, 3: 12, 3.5: 14, 4: 16, 5: 20, 6: 24, 8: 32 } as const;

export const radius = { badge: 3, input: 4, button: 6, card: 8, sheet: 12, chip: 22, round: 999 } as const;

export const size = {
  hitTarget: 44,
  control: 48,
  header: 52,
  tabBar: 49,
  screenX: 20,
  sheetX: 24,
  icon: 22,
  tabIcon: 24,
  thumbXs: 44,
  thumbS: 48,
  thumbM: 56,
  thumbL: 80,
  thumbXl: 88,
} as const;

export const iconStroke = 1.75;
