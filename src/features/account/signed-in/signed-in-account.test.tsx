import { act, fireEvent, screen, within } from "expo-router/testing-library";
import { Alert, type AlertButton } from "react-native";

import { useCart } from "@/store/cart";
import { useCheckout } from "@/store/checkout";
import { useSaved } from "@/store/saved";
import { useSession } from "@/store/session";
import { renderApp, resetApp, settle, signInLocally, visibleScreen } from "@/test/router";

import { initialsOf } from "./profile-header";
import { SIGN_OUT_MESSAGE, SIGN_OUT_TITLE } from "./use-confirm-sign-out";

const DEMO_ADDRESS = {
  name: "Priya Nair",
  line1: "41 Residency Rd",
  city: "Bengaluru",
  postcode: "560025",
  phone: "+91 98450 01234",
};

async function openAccount() {
  signInLocally();
  await renderApp({ initialUrl: "/account" });
  await settle();
  return within(visibleScreen("E1"));
}

async function pressInAccount(name: string, role: "button" | "link" = "button") {
  await fireEvent.press(within(visibleScreen("E1")).getByRole(role, { name }));
  await settle();
}

const spyOnAlert = () => jest.spyOn(Alert, "alert").mockImplementation(() => undefined);

const alertButtons = (alert: ReturnType<typeof spyOnAlert>): AlertButton[] => alert.mock.calls[0]?.[2] ?? [];

describe("E1 Account, signed in", () => {
  beforeEach(resetApp);
  afterEach(() => jest.restoreAllMocks());

  it("greets the shopper and counts orders, saved items and units eligible to return", async () => {
    useSaved.setState({
      items: ["3", "5", "7", "9"].map((productId) => ({ productId, savedAt: "2026-09-10T10:00:00.000Z" })),
    });

    const account = await openAccount();

    expect(account.getByRole("header", { name: "Account" })).toBeOnTheScreen();
    expect(account.getByText("PN")).toBeOnTheScreen();
    expect(account.getByText("Hello, Priya")).toBeOnTheScreen();
    expect(account.getByText("priya@example.com")).toBeOnTheScreen();
    expect(account.getByRole("button", { name: "Orders, 2" })).toBeOnTheScreen();
    expect(account.getByRole("button", { name: "Saved items, 4" })).toBeOnTheScreen();
    expect(account.getByRole("button", { name: "Eligible to return, 2" })).toBeOnTheScreen();
  });

  it("shows the most recent order as a compact card that opens it", async () => {
    const account = await openAccount();

    expect(account.getByText("Most recent order")).toBeOnTheScreen();
    await pressInAccount(
      "Order 1001, placed 2 Sep 2026, total $287.28, Delivered 6 Sep, Studio Over-Ear Monitor, Matte black · Qty 1 · $248.00 · +1 more item"
    );

    expect(screen).toHavePathname("/account/orders/1001");
    expect(visibleScreen("E3")).toBeOnTheScreen();
  });

  it("lists the account rows with their counts and no Saved row", async () => {
    const account = await openAccount();

    for (const name of [
      "Orders, 2 orders · track, reorder, return",
      "Returns, 2 items eligible for return",
      "Addresses, 1 saved address",
      "Profile & security, Email, password, connected accounts",
      "Appearance, System",
      "Sign out, Also clears checkout progress on this phone",
    ]) {
      expect(account.getByRole("button", { name })).toBeOnTheScreen();
    }
    expect(account.queryByRole("button", { name: /^Saved(,|$)/ })).toBeNull();
  });

  it("counts a checkout draft's new address with the addresses", async () => {
    useCheckout.setState({ draft: { address: { ...DEMO_ADDRESS, line1: "7 Lavelle Rd" } } });

    const account = await openAccount();

    expect(account.getByRole("button", { name: "Addresses, 2 saved addresses" })).toBeOnTheScreen();
  });

  it.each([
    ["button", "Orders, 2", "/account/orders", "E2"],
    ["button", "Saved items, 0", "/saved", "B3"],
    ["button", "Eligible to return, 2", "/account/returns", "returns"],
    ["link", "All orders", "/account/orders", "E2"],
    ["button", "Hello, Priya, priya@example.com", "/account/profile", "profile"],
    ["button", "Orders, 2 orders · track, reorder, return", "/account/orders", "E2"],
    ["button", "Returns, 2 items eligible for return", "/account/returns", "returns"],
    ["button", "Addresses, 1 saved address", "/account/addresses", "addresses"],
    ["button", "Profile & security, Email, password, connected accounts", "/account/profile", "profile"],
  ] as const)("opens the %s %s", async (role, name, pathname, code) => {
    await openAccount();

    await pressInAccount(name, role);

    expect(screen).toHavePathname(pathname);
    expect(visibleScreen(code)).toBeOnTheScreen();
  });

  it("signs out after the native confirm, clearing checkout progress but keeping the cart", async () => {
    const alert = spyOnAlert();
    useCart.setState({ lines: [{ productId: "1", colour: "Matte black", qty: 1 }] });
    useCheckout.setState({ draft: { address: DEMO_ADDRESS } });
    await openAccount();

    await pressInAccount("Sign out, Also clears checkout progress on this phone");

    expect(alert).toHaveBeenCalledWith(SIGN_OUT_TITLE, SIGN_OUT_MESSAGE, expect.any(Array), { cancelable: true });
    expect(SIGN_OUT_TITLE).toBe("Sign out?");
    expect(SIGN_OUT_MESSAGE).toBe("Signing out also clears checkout progress on this device.");
    const buttons = alertButtons(alert);
    expect(buttons.map(({ text, style }) => [text, style])).toEqual([
      ["Cancel", "cancel"],
      ["Sign out", "destructive"],
    ]);
    expect(useSession.getState().status).toBe("signedIn");

    await act(async () => buttons[1]?.onPress?.());
    await settle();

    expect(useSession.getState().status).toBe("signedOut");
    expect(useCheckout.getState().draft).toEqual({});
    expect(useCart.getState().lines).toHaveLength(1);
    expect(screen).toHavePathname("/account");
    expect(visibleScreen("B5")).toBeOnTheScreen();
  });

  it("stays signed in when the confirm is cancelled", async () => {
    const alert = spyOnAlert();
    await openAccount();

    await pressInAccount("Sign out, Also clears checkout progress on this phone");
    await act(async () => alertButtons(alert)[0]?.onPress?.());

    expect(useSession.getState().status).toBe("signedIn");
    expect(visibleScreen("E1")).toBeOnTheScreen();
  });

  it("builds initials from the first and last name, or the email", () => {
    expect(initialsOf({ name: "Priya Nair", email: "priya@example.com" })).toBe("PN");
    expect(initialsOf({ name: "  asha  rao  kumar ", email: "asha@example.com" })).toBe("AK");
    expect(initialsOf({ name: "Priya", email: "priya@example.com" })).toBe("P");
    expect(initialsOf({ name: "", email: "zed@example.com" })).toBe("Z");
  });
});
