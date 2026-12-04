import { fireEvent, screen } from "expo-router/testing-library";

import { renderApp, resetApp, settle, visibleScreen } from "@/test/router";

const mockHome = { broken: true };

jest.mock("@/features/home/home-screen", () => {
  const { createElement } = require("react");
  const { HomeScreen } =
    jest.requireActual<typeof import("@/features/home/home-screen")>("@/features/home/home-screen");
  return {
    HomeScreen: () => {
      if (mockHome.broken) throw new Error("Home failed to render");
      return createElement(HomeScreen);
    },
  };
});

describe("error boundary", () => {
  beforeEach(resetApp);

  it("shows a recoverable error screen instead of crashing when a screen throws", async () => {
    const consoleError = jest.spyOn(console, "error").mockImplementation(() => undefined);
    await renderApp();

    expect(visibleScreen("error")).toBeOnTheScreen();
    expect(screen.getByText("Something went wrong.")).toBeOnTheScreen();

    mockHome.broken = false;
    await fireEvent.press(screen.getByRole("button", { name: "Try again" }));
    await settle();

    expect(visibleScreen("B1")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Search products" })).toBeOnTheScreen();
    consoleError.mockRestore();
  });
});
