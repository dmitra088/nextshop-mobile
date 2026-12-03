import * as WebBrowser from "expo-web-browser";
import { fireEvent, screen, within } from "expo-router/testing-library";

import { webPage } from "@/data/config";
import { useSettings } from "@/store/settings";
import { goBack, renderApp, resetApp, settle, visibleScreen } from "@/test/router";

jest.mock("expo-web-browser", () => ({ openBrowserAsync: jest.fn(async () => ({ type: "opened" })) }));
jest.mock("expo-application", () => ({ nativeApplicationVersion: "1.0.0", nativeBuildVersion: "1" }));

async function openAccount() {
  await renderApp({ initialUrl: "/account" });
  await settle();
  return within(visibleScreen("B5"));
}

describe("SignedOutAccount", () => {
  beforeEach(resetApp);

  it("lists what an account unlocks", async () => {
    const account = await openAccount();

    expect(account.getByRole("header", { name: "Account" })).toBeOnTheScreen();
    expect(account.getByRole("header", { name: "Your orders, addresses and returns" })).toBeOnTheScreen();
    expect(account.getByLabelText("Order history and reorder in one click")).toBeOnTheScreen();
    expect(account.getByLabelText("Saved addresses and payment methods")).toBeOnTheScreen();
    expect(account.getByLabelText("Self-serve returns without contacting support")).toBeOnTheScreen();
    expect(account.getByRole("button", { name: "Sign in" })).toBeOnTheScreen();
    expect(account.getByRole("button", { name: "Create account" })).toBeOnTheScreen();
  });

  it("shows the help rows, the appearance setting and the version", async () => {
    const account = await openAccount();

    expect(
      account.getByRole("button", { name: "Track an order, Guest tracking, no sign-in needed" })
    ).toBeOnTheScreen();
    expect(account.getByRole("button", { name: "Help centre, Delivery, returns and payments" })).toBeOnTheScreen();
    expect(account.getByRole("button", { name: "Appearance, System" })).toBeOnTheScreen();
    expect(account.getByText("NextShop 1.0.0 (1)")).toBeOnTheScreen();
  });

  it("opens the sign-in sheet with next=/account", async () => {
    const account = await openAccount();

    await fireEvent.press(account.getByRole("button", { name: "Sign in" }));
    await settle();

    expect(screen).toHavePathname("/login");
    expect(screen).toHaveSearchParams({ next: "/account" });
  });

  it("opens Create account inside the sheet with sign-in underneath", async () => {
    const account = await openAccount();

    await fireEvent.press(account.getByRole("button", { name: "Create account" }));
    await settle();

    expect(screen).toHavePathname("/register");
    expect(screen).toHaveSearchParams({ next: "/account" });

    await goBack();

    expect(screen).toHavePathname("/login");
  });

  it("opens guest tracking", async () => {
    const account = await openAccount();

    await fireEvent.press(account.getByRole("button", { name: "Track an order, Guest tracking, no sign-in needed" }));
    await settle();

    expect(screen).toHavePathname("/track");
  });

  it("opens the help centre on the web", async () => {
    const account = await openAccount();

    await fireEvent.press(account.getByRole("button", { name: "Help centre, Delivery, returns and payments" }));

    expect(WebBrowser.openBrowserAsync).toHaveBeenCalledWith(webPage("/help"));
  });

  it("switches the appearance from its row", async () => {
    const account = await openAccount();

    await fireEvent.press(account.getByRole("button", { name: "Appearance, System" }));
    await fireEvent.press(screen.getByRole("radio", { name: "Dark" }));

    expect(useSettings.getState().appearance).toBe("dark");
  });
});
