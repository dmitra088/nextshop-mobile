import { fireEvent, screen } from "expo-router/testing-library";

import { navigate, renderApp, resetApp, routeTree, settle, signInLocally, visibleScreen } from "@/test/router";

jest.mock("@/features/track/track-screen", () => ({ TrackScreen: require("@/test/router").YourOrdersGateScreen }));

describe("useRequireAccount", () => {
  beforeEach(resetApp);

  it("opens a tab route inside the existing tabs when already signed in", async () => {
    signInLocally();
    const app = await renderApp();
    await navigate("/track");

    await fireEvent.press(screen.getByRole("button", { name: "Your orders" }));
    await settle();

    expect(screen).toHavePathname("/account/orders");
    expect(visibleScreen("E2")).toBeOnTheScreen();
    expect(routeTree(app)).toBe("(tabs){index,account{index,orders/index}}");
  });
});
