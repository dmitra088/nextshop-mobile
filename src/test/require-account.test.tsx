import { fireEvent, screen, within } from "expo-router/testing-library";

import { navigate, renderApp, resetApp, routeTree, settle, signInLocally, visibleScreen } from "@/test/router";

async function pressYourOrders() {
  await fireEvent.press(within(visibleScreen("A6")).getByRole("link", { name: "Your orders" }));
  await settle();
}

describe("useRequireAccount", () => {
  beforeEach(resetApp);

  it("opens a tab route inside the existing tabs when already signed in", async () => {
    signInLocally();
    const app = await renderApp();
    await navigate("/track");

    await pressYourOrders();

    expect(screen).toHavePathname("/account/orders");
    expect(visibleScreen("E2")).toBeOnTheScreen();
    expect(routeTree(app)).toBe("(tabs){index,account{index,orders/index}}");
  });

  it("opens the sign-in sheet with next when signed out", async () => {
    const app = await renderApp();
    await navigate("/track");

    await pressYourOrders();

    expect(screen).toHavePathname("/login");
    expect(screen).toHaveSearchParams({ next: "/account/orders" });
    expect(routeTree(app)).toBe("(tabs){index},track,(auth){login}");
  });
});
