import { act, fireEvent, screen, within } from "expo-router/testing-library";

import { api } from "@/data/api";
import type { NextRoute } from "@/lib/next";
import { useCart } from "@/store/cart";
import { useCheckout } from "@/store/checkout";
import { useSaved } from "@/store/saved";
import { expireSession, useSession } from "@/store/session";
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

const DEMO_ADDRESS = {
  name: "Priya Nair",
  line1: "41 Residency Rd",
  city: "Bengaluru",
  postcode: "560025",
  phone: "+91 98450 01234",
};

const BASKET = [{ productId: "1", colour: "Matte black", qty: 1 }];

async function openCart() {
  useCart.setState({ lines: BASKET });
  const app = await renderApp({ initialUrl: "/cart" });
  await settle();
  return app;
}

async function pressCheckoutGate() {
  await fireEvent.press(within(visibleScreen("B4")).getByRole("button", { name: "Sign in to check out" }));
  await settle();
}

async function signIn(next?: NextRoute) {
  await act(() => useSession.getState().signInWithEmail(PRIYA.email, PRIYA_PASSWORD, { next }));
  await settle();
}

async function openSheet(next: NextRoute) {
  await navigate({ pathname: "/login", params: { next } });
  expect(visibleScreen("A1")).toBeOnTheScreen();
}

describe("sign-in sheet", () => {
  beforeEach(resetApp);
  afterEach(() => jest.restoreAllMocks());

  it("opens from the cart gate with next and continues to shipping after sign-in", async () => {
    const app = await openCart();

    await pressCheckoutGate();

    expect(screen).toHavePathname("/login");
    expect(screen).toHaveSearchParams({ next: "/checkout/shipping" });
    expect(visibleScreen("A1")).toBeOnTheScreen();

    await signIn("/checkout/shipping");

    expect(screen).toHavePathname("/checkout/shipping");
    expect(visibleScreen("D1")).toBeOnTheScreen();
    expect(routeTree(app)).toBe("(tabs){cart},checkout{shipping}");
    expect(useSession.getState().pendingNext).toBeUndefined();

    await goBack();

    expect(screen).toHavePathname("/cart");
    expect(useCart.getState().lines).toEqual(BASKET);
  });

  it("resumes checkout at the first incomplete step after signing in from the gate", async () => {
    useCheckout.getState().setAddress(DEMO_ADDRESS);
    const app = await openCart();

    await pressCheckoutGate();
    await signIn("/checkout/shipping");

    expect(screen).toHavePathname("/checkout/payment");
    expect(routeTree(app)).toBe("(tabs){cart},checkout{shipping,payment}");
  });

  it("continues to shipping after creating an account from the gate", async () => {
    const app = await openCart();
    await pressCheckoutGate();
    await navigate({ pathname: "/register", params: { next: "/checkout/shipping" } });
    expect(visibleScreen("A4")).toBeOnTheScreen();

    await act(() =>
      useSession.getState().register("Asha Rao", "asha@example.com", "long-password", { next: "/checkout/shipping" })
    );
    await settle();

    expect(screen).toHavePathname("/checkout/shipping");
    expect(routeTree(app)).toBe("(tabs){cart},checkout{shipping}");
  });

  it("closes with ✕ and leaves the cart and session untouched", async () => {
    const app = await openCart();
    await pressCheckoutGate();

    await fireEvent.press(within(visibleScreen("A1")).getByRole("button", { name: "Close and return to cart" }));
    await settle();

    expect(screen).toHavePathname("/cart");
    expect(routeTree(app)).toBe("(tabs){cart}");
    expect(useCart.getState().lines).toEqual(BASKET);
    expect(useSession.getState()).toMatchObject({ status: "signedOut", pendingNext: undefined });
  });

  it("doesn't open checkout later when the sheet was closed while signing in", async () => {
    const realSignIn = api.signInWithEmail.bind(api);
    let release: () => void = () => undefined;
    jest.spyOn(api, "signInWithEmail").mockImplementationOnce(
      (email, password) =>
        new Promise((resolve, reject) => {
          release = () => {
            realSignIn(email, password).then(resolve, reject);
          };
        })
    );
    const app = await openCart();
    await pressCheckoutGate();
    const a1 = within(visibleScreen("A1"));
    await fireEvent.changeText(a1.getByLabelText("Email"), PRIYA.email);
    await fireEvent.changeText(a1.getByLabelText("Password"), PRIYA_PASSWORD);
    let pressing: Promise<void> = Promise.resolve();
    await act(async () => {
      pressing = fireEvent.press(a1.getByRole("button", { name: "Sign in" }));
    });
    expect(a1.getByRole("button", { name: "Signing in…" })).toBeOnTheScreen();

    await fireEvent.press(a1.getByRole("button", { name: "Close and return to cart" }));
    await settle();
    expect(routeTree(app)).toBe("(tabs){cart}");

    await act(async () => {
      release();
      await pressing;
    });
    await settle();

    expect(useSession.getState()).toMatchObject({ status: "signedIn", pendingNext: undefined });
    expect(screen).toHavePathname("/cart");
    expect(routeTree(app)).toBe("(tabs){cart}");
    expect(within(visibleScreen("B4")).getByRole("button", { name: "Proceed to checkout" })).toBeOnTheScreen();
  });

  it("stays on Saved after signing in from Saved, with the device list kept", async () => {
    useSaved.setState({ items: [{ productId: "3", savedAt: "2026-11-01T10:00:00.000Z" }] });
    const app = await renderApp({ initialUrl: "/saved" });
    await openSheet("/saved");

    await signIn("/saved");

    expect(screen).toHavePathname("/saved");
    expect(visibleScreen("B3")).toBeOnTheScreen();
    expect(routeTree(app)).toBe("(tabs){saved}");
    expect(useSaved.getState().items.map(({ productId }) => productId)).toContain("3");
  });

  it("shows the Account overview after signing in from Account", async () => {
    const app = await renderApp({ initialUrl: "/account" });
    expect(visibleScreen("B5")).toBeOnTheScreen();
    await openSheet("/account");

    await signIn("/account");

    expect(screen).toHavePathname("/account");
    expect(visibleScreen("E1")).toBeOnTheScreen();
    expect(routeTree(app)).toBe("(tabs){account{index}}");
  });

  it("drops the pushed screen that opened the sheet when next lives in a tab", async () => {
    const app = await renderApp();
    await navigate("/track");
    await openSheet("/account/orders");

    await signIn("/account/orders");

    expect(screen).toHavePathname("/account/orders");
    expect(visibleScreen("E2")).toBeOnTheScreen();
    expect(routeTree(app)).toBe("(tabs){index,account{index,orders/index}}");
  });

  it("never shows the sheet to a signed-in shopper", async () => {
    signInLocally();
    await renderApp({ initialUrl: "/saved" });

    await navigate("/login");

    expect(screen.queryByTestId("screen-A1")).toBeNull();
    expect(screen).not.toHavePathname("/login");
  });

  it("forgets a next that was left behind when the sheet closes without signing in", async () => {
    await renderApp({ initialUrl: "/saved" });
    await openSheet("/saved");
    await act(() => useSession.getState().setPendingNext("/account/orders"));

    await goBack();

    expect(useSession.getState().pendingNext).toBeUndefined();
    expect(screen).toHavePathname("/saved");
  });
});

describe("guards", () => {
  beforeEach(resetApp);

  it("sends signed-out visits to account sub-screens back to the Account root", async () => {
    await renderApp({ initialUrl: "/account" });

    await navigate("/account/orders");

    expect(screen).toHavePathname("/account");
    expect(visibleScreen("B5")).toBeOnTheScreen();
  });

  it("keeps checkout out of reach while signed out", async () => {
    await renderApp({ initialUrl: "/cart" });

    await navigate("/checkout/review");

    expect(screen).toHavePathname("/cart");
    expect(screen.queryByTestId("screen-D3")).toBeNull();
  });

  it("keeps order confirmations out of reach while signed out", async () => {
    await renderApp();

    await navigate("/order/1002");

    expect(screen.queryByTestId("screen-D4")).toBeNull();
  });

  it("closes checkout to the Cart when the shopper signs out", async () => {
    signInLocally();
    const app = await renderApp({ initialUrl: "/cart" });
    await navigate("/checkout/shipping");
    await navigate("/checkout/payment");
    expect(routeTree(app)).toBe("(tabs){cart},checkout{shipping,payment}");

    await act(() => useSession.getState().signOut());
    await settle();

    expect(screen).toHavePathname("/cart");
    expect(routeTree(app)).toBe("(tabs){cart}");
  });

  it("closes a deep-linked checkout to the Cart tab when the session expires", async () => {
    signInLocally();
    const app = await renderApp({ initialUrl: "/checkout/payment" });

    await act(() => expireSession());
    await settle();

    expect(screen).toHavePathname("/cart");
    expect(routeTree(app)).toBe("(tabs){index,cart}");
  });

  it("falls back to the signed-out Account when the session ends on a sub-screen", async () => {
    signInLocally();
    const app = await renderApp({ initialUrl: "/account" });
    await navigate("/account/orders");
    await navigate("/account/profile");

    await act(() => useSession.getState().signOut());
    await settle();

    expect(screen).toHavePathname("/account");
    expect(visibleScreen("B5")).toBeOnTheScreen();
    expect(routeTree(app)).toBe("(tabs){account{index}}");
  });
});
