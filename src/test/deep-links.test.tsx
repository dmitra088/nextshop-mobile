import * as WebBrowser from "expo-web-browser";
import { act, screen } from "expo-router/testing-library";

import { webPage } from "@/data/config";
import { useSession } from "@/store/session";
import {
  goBack,
  PRIYA,
  PRIYA_PASSWORD,
  renderApp,
  resetApp,
  routeTree,
  settle,
  signInLocally,
  visibleScreen,
} from "@/test/router";

jest.mock("expo-web-browser", () => ({ openBrowserAsync: jest.fn(async () => ({ type: "opened" })) }));

describe("deep links", () => {
  beforeEach(resetApp);

  it("opens web category links inside the Browse tab", async () => {
    const app = await renderApp({ initialUrl: "/c/electronics/audio" });

    expect(screen).toHavePathname("/browse/electronics/audio");
    expect(visibleScreen("C2")).toBeOnTheScreen();
    expect(routeTree(app)).toBe("(tabs){browse{index,[...slug]}}");
  });

  it("opens a guarded link in the sign-in sheet and continues there after sign-in", async () => {
    const app = await renderApp({ initialUrl: "/account/orders/0994" });

    expect(screen).toHavePathname("/login");
    expect(screen).toHaveSearchParams({ next: "/account/orders/0994" });
    expect(routeTree(app)).toBe("(tabs){index},(auth){login}");

    await act(() =>
      useSession.getState().signInWithEmail(PRIYA.email, PRIYA_PASSWORD, { next: "/account/orders/0994" })
    );
    await settle();

    expect(screen).toHavePathname("/account/orders/0994");
    expect(visibleScreen("E3")).toBeOnTheScreen();
    expect(routeTree(app)).toBe("(tabs){index,account{index,orders/[id]}}");

    await goBack();

    expect(screen).toHavePathname("/account");
  });

  it("puts sign-in underneath a create-account link so back returns to it", async () => {
    const app = await renderApp({ initialUrl: "/register?next=%2Faccount" });

    expect(visibleScreen("A4")).toBeOnTheScreen();
    expect(routeTree(app)).toBe("(tabs){index},(auth){login,register}");

    await goBack();

    expect(screen).toHavePathname("/login");
  });

  it("skips the sheet for a signed-in shopper", async () => {
    signInLocally();
    await renderApp({ initialUrl: "/login" });

    expect(screen).toHavePathname("/account");
    expect(visibleScreen("E1")).toBeOnTheScreen();
    expect(screen.queryByTestId("screen-A1")).toBeNull();
  });

  it("follows next on a sign-in link when already signed in", async () => {
    signInLocally();
    await renderApp({ initialUrl: "/login?next=%2Fsaved" });

    expect(screen).toHavePathname("/saved");
  });

  it("keeps the query string of tracking links", async () => {
    await renderApp({ initialUrl: "/track?id=0994&email=priya%40example.com" });

    expect(screen).toHavePathname("/track");
    expect(screen).toHaveSearchParams({ id: "0994", email: "priya@example.com" });
    expect(visibleScreen("A6")).toBeOnTheScreen();
  });

  it("hands password reset links to the web and opens on Home", async () => {
    await renderApp({ initialUrl: "/reset-password?token=abc123" });

    expect(screen).toHavePathname("/");
    expect(WebBrowser.openBrowserAsync).toHaveBeenCalledWith(webPage("/reset-password?token=abc123"));
  });

  it("resumes checkout from a checkout link", async () => {
    signInLocally();
    await renderApp({ initialUrl: "/checkout" });

    expect(screen).toHavePathname("/checkout/shipping");
  });
});
