import { act, fireEvent, screen, waitFor, within } from "expo-router/testing-library";
import { DeviceEventEmitter, Platform } from "react-native";

import { api } from "@/data/api";
import { appleSignInAvailable } from "@/data/auth/native";
import type { CartLine } from "@/domain/types";
import { useCart } from "@/store/cart";
import { useSaved } from "@/store/saved";
import { palette } from "@/theme/tokens";
import { expectFocusRequested } from "@/test/focus";
import {
  goBack,
  navigate,
  PRIYA,
  PRIYA_PASSWORD,
  renderApp,
  resetApp,
  routeTree,
  settle,
  signInLocally,
  visibleScreen,
} from "@/test/router";

jest.mock("@/data/auth/native", () => ({
  ...jest.requireActual<typeof import("@/data/auth/native")>("@/data/auth/native"),
  appleSignInAvailable: jest.fn(async () => false),
}));

const BASKET: CartLine[] = [
  { productId: "1", colour: "Matte black", qty: 1 },
  { productId: "15", qty: 1 },
];

const MONITOR = "Studio Over-Ear Monitor, matte black";

const androidIt = Platform.OS === "android" ? it : it.skip;

const on = (code: string) => within(visibleScreen(code));

type HostNode = { type: unknown; props: { testID?: unknown }; children: unknown };

const isHostNode = (value: unknown): value is HostNode =>
  typeof value === "object" && value !== null && "type" in value && "props" in value;

const NATIVE_SCREENS: readonly unknown[] = ["RNSScreen", "RNSModalScreen"];

function nativeScreens(value: unknown): HostNode[] {
  if (Array.isArray(value)) return value.flatMap(nativeScreens);
  if (!isHostNode(value)) return [];
  return [...(NATIVE_SCREENS.includes(value.type) ? [value] : []), ...nativeScreens(value.children)];
}

function holds(value: unknown, testID: string): boolean {
  if (Array.isArray(value)) return value.some((child) => holds(child, testID));
  return isHostNode(value) && (value.props.testID === testID || holds(value.children, testID));
}

const nativeScreensAround = (code: string) =>
  nativeScreens(screen.toJSON())
    .filter((host) => holds(host.children, `screen-${code}`))
    .map((host) => host.props);

async function openApp(initialUrl = "/") {
  const app = await renderApp({ initialUrl });
  await settle();
  return app;
}

async function press(code: string, role: "button" | "link" | "radio", name: string) {
  await fireEvent.press(on(code).getByRole(role, { name }));
  await settle();
}

async function pressTab(name: string) {
  await fireEvent.press(screen.getByRole("tab", { name }));
  await settle();
}

async function typeInto(code: string, label: string, text: string) {
  await fireEvent.changeText(on(code).getByLabelText(label), text);
}

async function signInWithForm(password = PRIYA_PASSWORD) {
  await typeInto("A1", "Email", PRIYA.email);
  await typeInto("A1", "Password", password);
  await press("A1", "button", "Sign in");
}

async function pressAndroidBack() {
  await act(() => {
    DeviceEventEmitter.emit("hardwareBackPress");
  });
  await settle();
}

describe("spec §11 acceptance checklist", () => {
  beforeEach(async () => {
    await resetApp();
    jest.mocked(appleSignInAvailable).mockResolvedValue(false);
  });

  it("cold starts on Home with no sign-in prompt", async () => {
    const app = await openApp();

    expect(screen).toHavePathname("/");
    expect(on("B1").getByRole("header", { name: "Shop by department" })).toBeOnTheScreen();
    expect(screen.getByRole("tab", { name: "Home" })).toBeSelected();
    expect(screen.queryByTestId("screen-A1")).toBeNull();
    expect(routeTree(app)).toBe("(tabs){index}");
  });

  it("opens the checkout gate from the Cart and ✕ returns to the Cart with the lines intact", async () => {
    useCart.setState({ lines: BASKET });
    const app = await openApp("/cart");
    expect(on("B4").getByLabelText("Total, $287.28")).toBeOnTheScreen();

    await press("B4", "button", "Sign in to check out");

    expect(screen).toHavePathname("/login");
    expect(screen).toHaveSearchParams({ next: "/checkout/shipping" });
    expect(on("A1").getByText("RETURNING TO CHECKOUT · STEP 1 OF 3")).toBeOnTheScreen();
    expect(on("A1").getByRole("header", { name: "Sign in to check out" })).toBeOnTheScreen();

    await press("A1", "button", "Close and return to cart");

    expect(screen).toHavePathname("/cart");
    expect(routeTree(app)).toBe("(tabs){cart}");
    expect(useCart.getState().lines).toEqual(BASKET);
    expect(on("B4").getByRole("link", { name: MONITOR })).toBeOnTheScreen();
  });

  it("lands on shipping after signing in from the checkout gate", async () => {
    useCart.setState({ lines: BASKET });
    const app = await openApp("/cart");
    await press("B4", "button", "Sign in to check out");

    await signInWithForm();

    expect(screen).toHavePathname("/checkout/shipping");
    expect(visibleScreen("D1")).toBeOnTheScreen();
    expect(routeTree(app)).toBe("(tabs){cart},checkout{shipping}");
  });

  it("lands on the Account overview after signing in from Account", async () => {
    const app = await openApp("/account");
    await press("B5", "button", "Sign in");
    expect(screen).toHaveSearchParams({ next: "/account" });

    await signInWithForm();

    expect(screen).toHavePathname("/account");
    expect(on("E1").getByText("Hello, Priya")).toBeOnTheScreen();
    expect(routeTree(app)).toBe("(tabs){account{index}}");
  });

  it("returns to Saved after signing in from Saved, with the phone's items merged into the account", async () => {
    await api.setAccountSaved(PRIYA.email, [{ productId: "4", savedAt: "2026-10-01T10:00:00.000Z" }]);
    useSaved.setState({ items: [{ productId: "3", savedAt: "2026-11-01T10:00:00.000Z" }] });
    const app = await openApp("/saved");
    await press("B3", "button", "Sign in");
    expect(screen).toHaveSearchParams({ next: "/saved" });

    await signInWithForm();

    expect(screen).toHavePathname("/saved");
    expect(routeTree(app)).toBe("(tabs){saved}");
    expect(on("B3").getByRole("link", { name: "Open-Back Reference Headphone" })).toBeOnTheScreen();
    expect(on("B3").getByRole("link", { name: "Noise-Cancelling Travel Set" })).toBeOnTheScreen();
    expect(on("B3").getByText("2 items")).toBeOnTheScreen();
    expect(on("B3").queryByRole("button", { name: "Sign in" })).toBeNull();
    const accountSaved = await api.getAccountSaved(PRIYA.email);
    expect(accountSaved.map((item) => item.productId)).toEqual(["3", "4"]);
  });

  it("keeps next through Forgot? and Create an account, and continues to shipping after registering", async () => {
    useCart.setState({ lines: BASKET });
    const app = await openApp("/cart");
    await press("B4", "button", "Sign in to check out");
    await typeInto("A1", "Email", "asha@example.com");

    await press("A1", "link", "Forgot password?");

    expect(screen).toHavePathname("/forgot-password");
    expect(screen).toHaveSearchParams({ email: "asha@example.com", next: "/checkout/shipping" });
    expect(on("A5").getByLabelText("Email")).toHaveProp("value", "asha@example.com");

    await goBack();
    await press("A1", "link", "Create an account");

    expect(screen).toHavePathname("/register");
    expect(screen).toHaveSearchParams({ next: "/checkout/shipping" });

    await typeInto("A4", "Full name", "Asha Rao");
    await typeInto("A4", "Email", "asha@example.com");
    await typeInto("A4", "Password", "long-password");
    await press("A4", "button", "Create account");

    expect(screen).toHavePathname("/checkout/shipping");
    expect(routeTree(app)).toBe("(tabs){cart},checkout{shipping}");
  });

  it("opens a signed-out order link in the sheet and continues to that order after sign-in", async () => {
    const app = await openApp("/account/orders/0994");

    expect(screen).toHavePathname("/login");
    expect(screen).toHaveSearchParams({ next: "/account/orders/0994" });
    expect(routeTree(app)).toBe("(tabs){index},(auth){login}");

    await signInWithForm();

    expect(screen).toHavePathname("/account/orders/0994");
    expect(on("E3").getByText("In transit · arrives Thu 17 Sep")).toBeOnTheScreen();
    expect(routeTree(app)).toBe("(tabs){index,account{index,orders/[id]}}");
  });

  it("never shows the sheet for a sign-in link while signed in", async () => {
    signInLocally();
    await openApp("/login");

    expect(screen.queryByTestId("screen-A1")).toBeNull();
    expect(screen).toHavePathname("/account");
    expect(visibleScreen("E1")).toBeOnTheScreen();
  });

  it("falls back to the Account overview when a sign-in link carries an unsafe next", async () => {
    await openApp("/login?next=%2F%2Fevil.com");
    expect(on("A1").getByRole("header", { name: "Sign in to NextShop" })).toBeOnTheScreen();

    await signInWithForm();

    expect(screen).toHavePathname("/account");
    expect(visibleScreen("E1")).toBeOnTheScreen();
  });

  it("keeps the email, clears and focuses the password after a wrong password", async () => {
    await openApp("/account");
    await press("B5", "button", "Sign in");

    await signInWithForm("wrong");

    expect(screen).toHavePathname("/login");
    expect(on("A1").getByText("That email and password don't match.")).toBeOnTheScreen();
    expect(on("A1").getByLabelText("Email")).toHaveProp("value", PRIYA.email);
    expect(on("A1").getByLabelText("Password")).toHaveProp("value", "");
    await waitFor(() => expectFocusRequested(on("A1").getByLabelText("Password")));
    expect(on("A1").getByLabelText("Password")).toBeEnabled();
  });

  it("offers Apple sign-in only on iOS", async () => {
    jest.mocked(appleSignInAvailable).mockResolvedValue(true);
    await openApp("/login?next=%2Fsaved");
    await settle();

    expect(on("A1").queryByTestId("apple-sign-in") !== null).toBe(Platform.OS === "ios");
    expect(on("A1").getByRole("button", { name: "Continue with Google" })).toBeOnTheScreen();
  });

  it("hides the tab bar on a product, and Add to cart stays on the page and updates the badge", async () => {
    await openApp();
    await navigate("/products/1");

    expect(screen.queryByRole("tab", { name: "Home" })).toBeNull();

    await press("C3", "button", "Add to cart · $248.00");

    expect(screen).toHavePathname("/products/1");
    expect(screen.getByTestId("header-cart")).toHaveAccessibleName("Cart, 1 item");
    expect(within(screen.getByTestId("toast")).getByText("Studio Over-Ear Monitor added to cart")).toBeOnTheScreen();

    await goBack();

    expect(screen.getByRole("tab", { name: "Cart, 1 item" })).toBeOnTheScreen();
  });

  it("keeps checkout from being swiped away, closes it from ‹ Cart, steps back from the meter, and replaces it with the placed order", async () => {
    jest.useFakeTimers({ now: new Date(2026, 8, 15, 9, 0) });
    signInLocally();
    useCart.setState({ lines: BASKET });
    const app = await openApp("/cart");

    await press("B4", "button", "Proceed to checkout");
    expect(routeTree(app)).toBe("(tabs){cart},checkout{shipping}");
    expect(nativeScreensAround("D1")).toContainEqual(
      expect.objectContaining({ stackPresentation: "fullScreenModal", gestureEnabled: false })
    );
    await fireEvent.press(screen.getByRole("button", { name: "Leave checkout, back to cart" }));
    await settle();
    expect(routeTree(app)).toBe("(tabs){cart}");

    await press("B4", "button", "Proceed to checkout");
    await waitFor(() => expect(on("D1").getByLabelText("Full name")).toHaveProp("value", "Priya Nair"));
    await press("D1", "button", "Continue to payment");
    expect(screen).toHavePathname("/checkout/payment");

    await fireEvent.press(screen.getByRole("button", { name: "Back to Shipping" }));
    await settle();
    expect(screen).toHavePathname("/checkout/shipping");

    await press("D1", "button", "Continue to payment");
    await press("D2", "radio", "UPI");
    await press("D2", "button", "Review order");
    expect(on("D3").getByText("Free · arrives by Sun 20 Sep")).toBeOnTheScreen();

    await press("D3", "button", "Place order · $287.28");

    expect(screen).toHavePathname("/order/1002");
    expect(on("D4").getByText("Thank you — order 1002 is placed.")).toBeOnTheScreen();
    expect(routeTree(app)).toBe("(tabs){cart},order/[id]");
    expect(nativeScreensAround("D4")).toEqual([expect.objectContaining({ gestureEnabled: false })]);
    expect(useCart.getState().lines).toEqual([]);

    await goBack();

    expect(screen).toHavePathname("/cart");
    expect(routeTree(app)).toBe("(tabs){cart}");
    expect(on("B4").getByText("Your cart is empty.")).toBeOnTheScreen();
  });

  androidIt("steps back one checkout step at a time with Android back", async () => {
    signInLocally();
    useCart.setState({ lines: BASKET });
    const app = await openApp("/cart");
    await navigate("/checkout/shipping");
    await navigate("/checkout/payment");

    await pressAndroidBack();
    expect(screen).toHavePathname("/checkout/shipping");

    await pressAndroidBack();
    expect(screen).toHavePathname("/cart");
    expect(routeTree(app)).toBe("(tabs){cart}");
  });

  it("pops a tab back to its root when the active tab is tapped again", async () => {
    const app = await openApp("/browse");
    await press("B2", "button", "Shop all Electronics");
    expect(screen).toHavePathname("/browse/electronics");

    await pressTab("Browse");

    expect(screen).toHavePathname("/browse");
    expect(routeTree(app)).toBe("(tabs){browse{index}}");
  });

  it("switches the palette from the Appearance setting", async () => {
    await openApp("/account");

    await press("B5", "button", "Appearance, System");
    await fireEvent.press(screen.getByRole("radio", { name: "Dark" }));
    await settle();

    expect(visibleScreen("B5")).toHaveStyle({ backgroundColor: palette.dark.card });
    expect(on("B5").getByRole("button", { name: "Appearance, Dark" })).toBeOnTheScreen();

    await press("B5", "button", "Appearance, Dark");
    await fireEvent.press(screen.getByRole("radio", { name: "Light" }));
    await settle();

    expect(visibleScreen("B5")).toHaveStyle({ backgroundColor: palette.light.card });
  });

  it("writes money and dates like the web app", async () => {
    signInLocally();
    await openApp("/account/orders/1001");

    expect(on("E3").getByText("Delivered 6 Sep")).toBeOnTheScreen();
    expect(on("E3").getByText("Placed 2 Sep 2026 · Total $287.28")).toBeOnTheScreen();
    expect(on("E3").getByText("Matte black · Qty 1 · $248.00 each")).toBeOnTheScreen();

    await navigate("/account/orders/0994");

    expect(on("E3").getByText("In transit · arrives Thu 17 Sep")).toBeOnTheScreen();
    expect(on("E3").getByText("Placed 24 Aug 2026 · Total $69.12")).toBeOnTheScreen();
  });
});
