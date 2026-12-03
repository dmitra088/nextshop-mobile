import { act, fireEvent, screen, waitFor, within } from "expo-router/testing-library";
import { DeviceEventEmitter, Platform } from "react-native";

import { api } from "@/data/api";
import { DEMO_ADDRESS } from "@/data/mock/orders";
import { PRIYA, renderApp, resetApp, routeTree, settle, signInLocally, visibleScreen } from "@/test/router";

const androidIt = Platform.OS === "android" ? it : it.skip;

const placed = () => within(visibleScreen("D4"));

function placeDemoOrder() {
  return api.placeOrder({
    email: PRIYA.email,
    items: [
      { productId: "1", name: "Studio Over-Ear Monitor, matte black", colour: "Matte black", qty: 1, price: 248 },
      { productId: "15", name: "Braided USB-C Cable, 2 m", qty: 1, price: 18 },
    ],
    address: DEMO_ADDRESS,
    payment: { method: "card", last4: "4242" },
  });
}

async function openOrder(id = "1002") {
  const app = await renderApp({ initialUrl: `/order/${id}` });
  await waitFor(() => expect(placed().queryByLabelText("Loading order")).toBeNull());
  return app;
}

describe("OrderPlacedScreen", () => {
  beforeEach(async () => {
    await resetApp();
    jest.useFakeTimers({ now: new Date("2026-09-15T09:00:00Z") });
    signInLocally();
    await placeDemoOrder();
  });

  it("confirms the order from its id, so it works from a link or after a restart", async () => {
    await openOrder();

    expect(placed().getByRole("header", { name: "Order confirmed" })).toBeOnTheScreen();
    expect(placed().getByText("Thank you — order 1002 is placed.")).toBeOnTheScreen();
    expect(
      placed().getByText("A confirmation is on its way to priya@example.com. Processing · arrives Sun 20 Sep.")
    ).toBeOnTheScreen();
    expect(placed().getByRole("header", { name: "Items · 2" })).toBeOnTheScreen();
    expect(
      placed().getByLabelText("Studio Over-Ear Monitor, matte black, Matte black · Qty 1 · $248.00 each, $248.00")
    ).toBeOnTheScreen();
    expect(placed().getByLabelText("Braided USB-C Cable, 2 m, Qty 1 · $18.00 each, $18.00")).toBeOnTheScreen();
    expect(placed().getByLabelText("Total, $287.28")).toBeOnTheScreen();
  });

  it("goes to the Home tab from Done", async () => {
    const app = await openOrder();

    await fireEvent.press(screen.getByRole("button", { name: "Done" }));
    await settle();

    expect(screen).toHavePathname("/");
    expect(routeTree(app)).toBe("(tabs){index}");
  });

  it("tracks the order in Account", async () => {
    const app = await openOrder();

    await fireEvent.press(placed().getByRole("button", { name: "Track this order" }));
    await settle();

    expect(screen).toHavePathname("/account/orders/1002");
    expect(visibleScreen("E3")).toBeOnTheScreen();
    expect(routeTree(app)).toBe("(tabs){index,account{index,orders/[id]}}");
  });

  it("continues shopping in the first item's category", async () => {
    await openOrder();

    await fireEvent.press(placed().getByRole("button", { name: "Continue shopping" }));
    await settle();

    expect(screen).toHavePathname("/browse/electronics/audio");
    expect(visibleScreen("C2")).toBeOnTheScreen();
  });

  androidIt("goes Home on Android back instead of going back", async () => {
    const app = await openOrder();

    await act(() => {
      DeviceEventEmitter.emit("hardwareBackPress");
    });
    await settle();

    expect(screen).toHavePathname("/");
    expect(routeTree(app)).toBe("(tabs){index}");
  });

  it("says when the order can't be found", async () => {
    await openOrder("9999");

    expect(placed().getByText("We couldn't find that order.")).toBeOnTheScreen();

    await fireEvent.press(placed().getByRole("button", { name: "All orders" }));
    await settle();

    expect(screen).toHavePathname("/account/orders");
  });
});
