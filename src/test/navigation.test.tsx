import { router } from "expo-router";
import { act, fireEvent, screen, within } from "expo-router/testing-library";
import { DeviceEventEmitter, Platform } from "react-native";

import type { Product } from "@/domain/types";
import { useCart } from "@/store/cart";
import { useCheckout } from "@/store/checkout";
import { useSaved } from "@/store/saved";
import { useSettings } from "@/store/settings";
import { useToast } from "@/store/toast";
import { palette } from "@/theme/tokens";
import { navigate, renderApp, resetApp, routeTree, settle, signInLocally, visibleScreen } from "@/test/router";

const PUBLIC_ROUTES = [
  ["/", "B1"],
  ["/browse", "B2"],
  ["/browse?dept=home", "B2"],
  ["/browse/deals", "C2-deals"],
  ["/browse/electronics", "C2"],
  ["/browse/electronics/audio/headphones", "C2"],
  ["/saved", "B3"],
  ["/cart", "B4"],
  ["/account", "B5"],
  ["/products/1?section=reviews", "C3"],
  ["/search?q=head", "C1"],
  ["/track?id=0994&email=priya%40example.com", "A6"],
  ["/login?next=%2Fsaved", "A1"],
  ["/register?next=%2Faccount", "A4"],
  ["/forgot-password?email=priya%40example.com", "A5"],
  ["/no-such-page", "not-found"],
] as const;

const ACCOUNT_ROUTES = [
  ["/account", "E1"],
  ["/account/orders", "E2"],
  ["/account/orders/0994", "E3"],
  ["/account/returns", "returns"],
  ["/account/returns/new?order=1001", "start-return"],
  ["/account/addresses", "addresses"],
  ["/account/profile", "profile"],
  ["/checkout/shipping", "D1"],
  ["/order/1002", "D4"],
] as const;

const ADDRESS = { name: "Priya Nair", line1: "41 Residency Rd", city: "Bengaluru", postcode: "560025", phone: "+91 1" };

const CHECKOUT_LINKS = [
  ["/checkout/review", {}, "D1"],
  ["/checkout/review", { address: ADDRESS }, "D2"],
  ["/checkout/payment", { address: ADDRESS, payment: { method: "upi" } }, "D3"],
] as const;

const BROWSE_LISTING = "(tabs){browse{index,[...slug]}}";

async function press(element: Parameters<typeof fireEvent.press>[0]) {
  await fireEvent.press(element);
  await settle();
}

async function pressBack() {
  await act(() => {
    if (Platform.OS === "android") DeviceEventEmitter.emit("hardwareBackPress");
    else router.back();
  });
  await settle();
}

describe("app shell", () => {
  beforeEach(resetApp);

  it("opens on Home with no sign-in prompt", async () => {
    const app = await renderApp();

    expect(screen).toHavePathname("/");
    expect(visibleScreen("B1")).toBeOnTheScreen();
    expect(screen.queryByTestId("screen-A1")).toBeNull();
    expect(routeTree(app)).toBe("(tabs){index}");
  });

  it.each(PUBLIC_ROUTES)("opens %s while signed out", async (initialUrl, code) => {
    await renderApp({ initialUrl });

    expect(visibleScreen(code)).toBeOnTheScreen();
  });

  it.each(ACCOUNT_ROUTES)("opens %s while signed in", async (initialUrl, code) => {
    signInLocally();
    await renderApp({ initialUrl });

    expect(visibleScreen(code)).toBeOnTheScreen();
  });

  it.each(CHECKOUT_LINKS)("resumes a link to %s at the first incomplete step (%j)", async (initialUrl, draft, code) => {
    signInLocally();
    useCheckout.setState({ draft });
    await renderApp({ initialUrl });

    expect(visibleScreen(code)).toBeOnTheScreen();
  });

  it("follows the Appearance setting", async () => {
    useSettings.setState({ appearance: "dark" });
    await renderApp();

    expect(visibleScreen("B1")).toHaveStyle({ backgroundColor: palette.dark.card });

    await act(() => useSettings.getState().setAppearance("light"));

    expect(visibleScreen("B1")).toHaveStyle({ backgroundColor: palette.light.card });
  });

  it("keeps the tab bar off the root stack screens", async () => {
    await renderApp();
    expect(screen.getByRole("tab", { name: "Home" })).toBeOnTheScreen();

    await navigate("/products/1");

    expect(visibleScreen("C3")).toBeOnTheScreen();
    expect(screen.queryByRole("tab", { name: "Home" })).toBeNull();
  });
});

describe("tabs", () => {
  beforeEach(resetApp);

  it("pops a tab's stack back to its root when the active tab is pressed again", async () => {
    signInLocally();
    await renderApp({ initialUrl: "/account" });
    await navigate("/account/orders");
    await navigate("/account/orders/0994");
    expect(screen).toHavePathname("/account/orders/0994");

    await fireEvent.press(screen.getByRole("tab", { name: "Account" }));
    await settle();

    expect(screen).toHavePathname("/account");
    expect(visibleScreen("E1")).toBeOnTheScreen();
  });

  it("switches tabs from the tab bar", async () => {
    await renderApp();

    await fireEvent.press(screen.getByRole("tab", { name: "Browse" }));
    await settle();

    expect(screen).toHavePathname("/browse");
    expect(screen.getByRole("tab", { name: "Browse" })).toBeSelected();
  });

  it("leaves back to the system at every tab root", async () => {
    await renderApp();
    await fireEvent.press(screen.getByRole("tab", { name: "Saved" }));
    await settle();

    expect(screen).toHavePathname("/saved");
    expect(router.canGoBack()).toBe(false);
  });

  it("opens a Home department on the Browse root even with the deals list open in Browse", async () => {
    const app = await renderApp();
    await settle();
    await fireEvent.press(screen.getByRole("button", { name: "Shop today's deals" }));
    await settle();
    await fireEvent.press(screen.getByRole("tab", { name: "Home" }));
    await settle();

    await fireEvent.press(within(screen.getByTestId("home-departments")).getByRole("button", { name: "Beauty" }));
    await settle();

    expect(routeTree(app)).toBe("(tabs){index,browse{index}}");
    expect(router.canGoBack()).toBe(false);
    expect(within(visibleScreen("B2")).getByRole("button", { name: "Beauty" })).toBeSelected();

    await fireEvent.press(screen.getByRole("tab", { name: "Browse" }));
    await settle();

    expect(within(visibleScreen("B2")).getByRole("button", { name: "Beauty" })).toBeSelected();
  });

  it.each([
    ["Saved", "B3"],
    ["Cart", "B4"],
  ] as const)("goes back to the Browse root from the empty %s tab while a category is open", async (tab, code) => {
    const app = await renderApp({ initialUrl: "/browse/electronics/audio" });
    await settle();
    await fireEvent.press(screen.getByRole("tab", { name: tab }));
    await settle();

    await fireEvent.press(within(visibleScreen(code)).getByRole("button", { name: "Browse departments" }));
    await settle();

    expect(routeTree(app)).toBe(`(tabs){browse{index},${tab.toLowerCase()}}`);
    expect(router.canGoBack()).toBe(false);
    expect(within(visibleScreen("B2")).getByRole("button", { name: "Electronics" })).toBeSelected();
  });

  it("leaves a category in one back press after its chip, filter and sort changes", async () => {
    const app = await renderApp({ initialUrl: "/browse" });
    await settle();
    await press(within(visibleScreen("B2")).getByRole("button", { name: "Audio" }));
    expect(routeTree(app)).toBe(BROWSE_LISTING);

    await press(within(visibleScreen("C2")).getByRole("button", { name: "Headphones" }));
    expect(routeTree(app)).toBe(BROWSE_LISTING);

    await press(within(visibleScreen("C2")).getByRole("button", { name: "Filter" }));
    const filters = within(screen.getByTestId("filter-sheet"));
    await press(filters.getByRole("radio", { name: "4 stars & up" }));
    await fireEvent.changeText(filters.getByLabelText("Max price"), "300");
    await press(filters.getByRole("button", { name: "Apply" }));
    expect(routeTree(app)).toBe(BROWSE_LISTING);

    await press(within(visibleScreen("C2")).getByRole("button", { name: "Sort, Most relevant" }));
    await press(within(screen.getByTestId("sort-sheet")).getByRole("radio", { name: "Price: low to high" }));
    expect(routeTree(app)).toBe(BROWSE_LISTING);

    expect(screen).toHavePathname("/browse/electronics/audio/headphones");
    expect(screen).toHaveSearchParams(expect.objectContaining({ sort: "price-asc", filters: "rating:4,max:300" }));
    const listing = within(visibleScreen("C2"));
    expect(listing.getByText("5 products")).toBeOnTheScreen();
    expect(listing.getByTestId("product-grid").props.data.map((product: Product) => product.price)).toEqual([
      64, 89, 129, 179, 248,
    ]);
    expect(router.canGoBack()).toBe(true);

    await pressBack();

    expect(screen).toHavePathname("/browse");
    expect(visibleScreen("B2")).toBeOnTheScreen();
    expect(screen.queryByTestId("screen-C2")).toBeNull();
    expect(routeTree(app)).toBe("(tabs){browse{index}}");
    expect(router.canGoBack()).toBe(false);
  });

  it("counts saved items and cart units on the tab badges", async () => {
    await renderApp();

    await act(() => {
      useCart.getState().add("1", "Matte black", 2);
      useCart.getState().add("15");
      useSaved.getState().toggle("3");
    });

    expect(screen.getByRole("tab", { name: "Cart, 3 items" })).toBeOnTheScreen();
    expect(screen.getByRole("tab", { name: "Saved, 1 item" })).toBeOnTheScreen();
  });
});

describe("toasts", () => {
  beforeEach(resetApp);

  it("sits above the tab bar and opens its link", async () => {
    await renderApp({ initialUrl: "/saved" });

    await act(() =>
      useToast
        .getState()
        .show({ text: "Studio Over-Ear Monitor added to cart", actionLabel: "View cart", href: "/cart" })
    );

    expect(screen.getByTestId("toast")).toHaveStyle({ bottom: 49 + 12 });
    expect(screen.getByText("Studio Over-Ear Monitor added to cart")).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: "View cart" }));
    await settle();

    expect(screen).toHavePathname("/cart");
    expect(useToast.getState().current).toBeUndefined();
  });

  it("rises above a screen's bottom bar and returns to the tab from a pushed screen", async () => {
    const app = await renderApp();
    await navigate("/products/1");

    await act(() => {
      useToast.getState().setOffset(72);
      useToast
        .getState()
        .show({ text: "Studio Over-Ear Monitor added to cart", actionLabel: "View cart", href: "/cart" });
    });

    expect(screen.getByTestId("toast")).toHaveStyle({ bottom: 72 + 12 });

    await fireEvent.press(screen.getByRole("button", { name: "View cart" }));
    await settle();

    expect(screen).toHavePathname("/cart");
    expect(routeTree(app)).toBe("(tabs){index,cart}");
  });
});
