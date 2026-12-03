import { fireEvent, screen, within } from "expo-router/testing-library";

import { api } from "@/data/api";
import { AppError } from "@/data/errors";
import { useCart } from "@/store/cart";
import { useToast } from "@/store/toast";
import { palette } from "@/theme/tokens";
import { renderApp, resetApp, settle, signInLocally, visibleScreen } from "@/test/router";

import { NO_ORDERS } from "./orders-screen";

async function openOrders() {
  signInLocally();
  await renderApp({ initialUrl: "/account/orders" });
  await settle();
  return within(visibleScreen("E2"));
}

async function press(name: string) {
  await fireEvent.press(within(visibleScreen("E2")).getByRole("button", { name }));
  await settle();
}

describe("E2 Orders", () => {
  beforeEach(resetApp);
  afterEach(() => jest.restoreAllMocks());

  it("shows one card per order, newest first, with the status in its colour and the first item", async () => {
    const orders = await openOrders();

    expect(orders.getAllByLabelText(/^Order \d+, placed/).map((strip) => strip.props.accessibilityLabel)).toEqual([
      "Order 1001, placed 2 Sep 2026, total $287.28",
      "Order 0994, placed 24 Aug 2026, total $69.12",
    ]);
    expect(orders.getByText("Delivered 6 Sep")).toHaveStyle({ color: palette.light.success });
    expect(orders.getByText("In transit · arrives Thu 17 Sep")).toHaveStyle({ color: palette.light.deal });
    expect(orders.getByText("Studio Over-Ear Monitor")).toBeOnTheScreen();
    expect(orders.getByText("Matte black · Qty 1 · $248.00 · +1 more item")).toBeOnTheScreen();
    expect(orders.getByText("Sport Clip Earphone")).toBeOnTheScreen();
    expect(orders.getByText("Slate · Qty 1 · $64.00")).toBeOnTheScreen();
  });

  it("offers Buy again and Start a return on a delivered order, Track parcel and View order in flight", async () => {
    const orders = await openOrders();

    expect(orders.getByRole("button", { name: "Buy again, order 1001" })).toBeOnTheScreen();
    expect(orders.getByRole("button", { name: "Start a return, order 1001" })).toBeOnTheScreen();
    expect(orders.queryByRole("button", { name: "Track parcel, order 1001" })).toBeNull();
    expect(orders.getByRole("button", { name: "Track parcel, order 0994" })).toBeOnTheScreen();
    expect(orders.getByRole("button", { name: "View order 0994" })).toBeOnTheScreen();
    expect(orders.queryByRole("button", { name: "Buy again, order 0994" })).toBeNull();
    expect(orders.queryByRole("button", { name: "Start a return, order 0994" })).toBeNull();
  });

  it("buys every item of a delivered order again and toasts the last one added", async () => {
    await openOrders();

    await fireEvent.press(within(visibleScreen("E2")).getByRole("button", { name: "Buy again, order 1001" }));

    expect(useCart.getState().lines).toEqual([
      { productId: "1", colour: "Matte black", qty: 1 },
      { productId: "15", qty: 1 },
    ]);
    expect(useToast.getState().current).toMatchObject({
      text: "Braided USB-C Cable added to cart",
      actionLabel: "View cart",
      href: "/cart",
    });
    expect(screen.getByText("Braided USB-C Cable added to cart")).toBeOnTheScreen();
  });

  it("starts a return for a delivered order", async () => {
    await openOrders();

    await press("Start a return, order 1001");

    expect(screen).toHavePathname("/account/returns/new");
    expect(screen).toHaveSearchParams({ order: "1001" });
    expect(visibleScreen("start-return")).toBeOnTheScreen();
  });

  it.each(["Track parcel, order 0994", "View order 0994"])("opens the order from %s", async (name) => {
    await openOrders();

    await press(name);

    expect(screen).toHavePathname("/account/orders/0994");
    expect(visibleScreen("E3")).toBeOnTheScreen();
  });

  it("opens the order from its item row", async () => {
    await openOrders();

    await fireEvent.press(within(visibleScreen("E2")).getByRole("button", { name: /^View order 1001, / }));
    await settle();

    expect(screen).toHavePathname("/account/orders/1001");
  });

  it("points to the departments when there are no orders", async () => {
    jest.spyOn(api, "listOrders").mockResolvedValue([]);
    const orders = await openOrders();

    expect(orders.getByText(NO_ORDERS)).toBeOnTheScreen();

    await press("Browse departments");

    expect(screen).toHavePathname("/browse");
    expect(visibleScreen("B2")).toBeOnTheScreen();
  });

  it("offers a retry when the orders can't load", async () => {
    jest.spyOn(api, "listOrders").mockRejectedValueOnce(new AppError("unknown"));
    const orders = await openOrders();

    expect(orders.getByText("Something went wrong. Please try again.")).toBeOnTheScreen();

    await press("Try again");

    expect(orders.getByText("Delivered 6 Sep")).toBeOnTheScreen();
  });
});
