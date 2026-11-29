import { fireEvent, screen } from "expo-router/testing-library";

import { PlaceholderScreen } from "@/features/shell/placeholder-screen";
import { renderApp, resetApp, settle, visibleScreen } from "@/test/router";

let mockHomeBroken = true;

function MockHomeScreen() {
  if (mockHomeBroken) throw new Error("Home failed to render");
  return <PlaceholderScreen code="B1" title="Home" />;
}

jest.mock("@/features/home/home-screen", () => ({ HomeScreen: MockHomeScreen }));

describe("error boundary", () => {
  beforeEach(resetApp);

  it("shows a recoverable error screen instead of crashing when a screen throws", async () => {
    const consoleError = jest.spyOn(console, "error").mockImplementation(() => undefined);
    await renderApp();

    expect(visibleScreen("error")).toBeOnTheScreen();
    expect(screen.getByText("Something went wrong.")).toBeOnTheScreen();

    mockHomeBroken = false;
    await fireEvent.press(screen.getByRole("button", { name: "Try again" }));
    await settle();

    expect(visibleScreen("B1")).toBeOnTheScreen();
    consoleError.mockRestore();
  });
});
