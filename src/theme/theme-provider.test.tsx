import { render, screen } from "@testing-library/react-native";
import { Appearance, Text, useColorScheme } from "react-native";

import { renderWithTheme } from "@/test/render";

import { ThemeProvider } from "./theme-provider";
import { palette } from "./tokens";
import { useTheme } from "./use-theme";

function ThemeProbe() {
  const { mode, c } = useTheme();
  return <Text testID="probe">{`${mode} ${c.card} ${c.ink}`}</Text>;
}

describe("ThemeProvider", () => {
  afterEach(() => {
    jest.mocked(useColorScheme).mockReturnValue("light");
  });

  it("applies the dark palette for the dark override and tells the native side", async () => {
    const setColorScheme = jest.spyOn(Appearance, "setColorScheme");
    await renderWithTheme(<ThemeProbe />, { appearance: "dark" });

    expect(screen.getByTestId("probe")).toHaveTextContent(`dark ${palette.dark.card} ${palette.dark.ink}`);
    expect(setColorScheme).toHaveBeenCalledWith("dark");
  });

  it("applies the light palette for the light override even when the system is dark", async () => {
    jest.mocked(useColorScheme).mockReturnValue("dark");
    await renderWithTheme(<ThemeProbe />, { appearance: "light" });

    expect(screen.getByTestId("probe")).toHaveTextContent(`light ${palette.light.card} ${palette.light.ink}`);
  });

  it("follows the system scheme and clears the override for system appearance", async () => {
    const setColorScheme = jest.spyOn(Appearance, "setColorScheme");
    jest.mocked(useColorScheme).mockReturnValue("dark");
    await renderWithTheme(<ThemeProbe />, { appearance: "system" });

    expect(screen.getByTestId("probe")).toHaveTextContent(`dark ${palette.dark.card} ${palette.dark.ink}`);
    expect(setColorScheme).toHaveBeenCalledWith("auto");
  });

  it("falls back to light when the system scheme is unknown", async () => {
    jest.mocked(useColorScheme).mockReturnValue(null);
    await renderWithTheme(<ThemeProbe />, { appearance: "system" });

    expect(screen.getByTestId("probe")).toHaveTextContent(`light ${palette.light.card} ${palette.light.ink}`);
  });

  it("explains a missing provider", async () => {
    const consoleError = jest.spyOn(console, "error").mockImplementation(() => undefined);

    await expect(render(<ThemeProbe />)).rejects.toThrow("useTheme() needs a <ThemeProvider> above it in the tree.");

    consoleError.mockRestore();
  });

  it("renders children inside the provider", async () => {
    await render(
      <ThemeProvider appearance="light">
        <ThemeProbe />
      </ThemeProvider>
    );

    expect(screen.getByTestId("probe")).toHaveTextContent(/^light /);
  });
});
