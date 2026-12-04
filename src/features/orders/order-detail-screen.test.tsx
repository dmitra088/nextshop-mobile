import { fireEvent, screen, within } from "expo-router/testing-library";

import { ORDER_NOT_FOUND } from "@/domain/orders";
import { useCart } from "@/store/cart";
import { useToast } from "@/store/toast";
import { palette } from "@/theme/tokens";
import { changeProducts } from "@/test/catalog";
import { renderApp, resetApp, settle, signInLocally, visibleScreen } from "@/test/router";

type RenderedNode = { type: unknown; props: { title?: unknown }; children?: unknown };

const isRenderedNode = (value: unknown): value is RenderedNode =>
  typeof value === "object" && value !== null && "type" in value && "props" in value;

function headerTitles(value: unknown): string[] {
  if (Array.isArray(value)) return value.flatMap(headerTitles);
  if (!isRenderedNode(value)) return [];
  const { title } = value.props;
  const own = value.type === "RNSScreenStackHeaderConfig" && typeof title === "string" ? [title] : [];
  return [...own, ...headerTitles(value.children)];
}

async function openOrder(id: string) {
  signInLocally();
  await renderApp({ initialUrl: `/account/orders/${id}` });
  await settle();
  return within(visibleScreen("E3"));
}

describe("E3 Order detail", () => {
  beforeEach(resetApp);
  afterEach(() => jest.restoreAllMocks());

  it("shows an order in transit", async () => {
    const order = await openOrder("0994");

    expect(order.getByText("In transit · arrives Thu 17 Sep")).toHaveStyle({ color: palette.light.deal });
    expect(order.getByText("Placed 24 Aug 2026 · Total $69.12")).toBeOnTheScreen();
    expect(order.getByRole("progressbar", { name: "Order progress: Shipped" })).toBeOnTheScreen();
    expect(order.getByText("Items · 1")).toBeOnTheScreen();
    expect(
      order.getByLabelText("Sport Clip Earphone, sweatproof, Slate · Qty 1 · $64.00 each, $64.00")
    ).toBeOnTheScreen();
    expect(
      order.getByLabelText("Ship to, Priya Nair, 41 Residency Rd, Bengaluru 560025, +91 98450 01234")
    ).toBeOnTheScreen();
    expect(order.getByLabelText("Payment, UPI")).toBeOnTheScreen();
    expect(order.getByLabelText("Subtotal, $64.00")).toBeOnTheScreen();
    expect(order.getByLabelText("Tax (8%), $5.12")).toBeOnTheScreen();
    expect(order.getByLabelText("Total, $69.12")).toBeOnTheScreen();
    expect(order.getByRole("button", { name: "Buy again" })).toBeOnTheScreen();
    expect(order.queryByRole("button", { name: "Start a return" })).toBeNull();
  });

  it("titles the header with the order number", async () => {
    await openOrder("0994");

    expect(headerTitles(screen.toJSON())).toContain("Order 0994");
  });

  it("shows a delivered order and starts a return from it", async () => {
    const order = await openOrder("1001");

    expect(order.getByText("Delivered 6 Sep")).toHaveStyle({ color: palette.light.success });
    expect(order.getByText("Placed 2 Sep 2026 · Total $287.28")).toBeOnTheScreen();
    expect(order.getByRole("progressbar", { name: "Order progress: Delivered" })).toBeOnTheScreen();
    expect(order.getByText("Items · 2")).toBeOnTheScreen();
    expect(
      order.getByLabelText("Studio Over-Ear Monitor, matte black, Matte black · Qty 1 · $248.00 each, $248.00")
    ).toBeOnTheScreen();
    expect(order.getByLabelText("Braided USB-C Cable, 2 m, Qty 1 · $18.00 each, $18.00")).toBeOnTheScreen();
    expect(order.getByLabelText("Payment, Card ending 4242")).toBeOnTheScreen();
    expect(order.getByLabelText("Total, $287.28")).toBeOnTheScreen();

    await fireEvent.press(order.getByRole("button", { name: "Start a return" }));
    await settle();

    expect(screen).toHavePathname("/account/returns/new");
    expect(screen).toHaveSearchParams(expect.objectContaining({ order: "1001" }));
    expect(visibleScreen("start-return")).toBeOnTheScreen();
  });

  it("buys the order again", async () => {
    const order = await openOrder("1001");

    await fireEvent.press(order.getByRole("button", { name: "Buy again" }));

    expect(useCart.getState().lines).toEqual([
      { productId: "1", colour: "Matte black", qty: 1 },
      { productId: "15", qty: 1 },
    ]);
    expect(useToast.getState().current?.text).toBe("Braided USB-C Cable added to cart");
  });

  it("buys again only what can still be bought", async () => {
    changeProducts({ "1": { status: "archived" } });
    const order = await openOrder("1001");

    await fireEvent.press(order.getByRole("button", { name: "Buy again" }));

    expect(useCart.getState().lines).toEqual([{ productId: "15", qty: 1 }]);
    expect(useToast.getState().current?.text).toBe("Braided USB-C Cable added to cart");
  });

  it("says so when nothing in the order can be bought again", async () => {
    changeProducts({ "1": { status: "archived" }, "15": { stock: 0 } });
    const order = await openOrder("1001");

    await fireEvent.press(order.getByRole("button", { name: "Buy again" }));

    expect(useCart.getState().lines).toEqual([]);
    expect(useToast.getState().current?.text).toBe("These items are no longer available.");
  });

  it("accepts an order number with a leading #", async () => {
    const order = await openOrder("%230994");

    expect(order.getByText("In transit · arrives Thu 17 Sep")).toBeOnTheScreen();
  });

  it("shows a not-found state for an order that isn't the shopper's", async () => {
    const order = await openOrder("9999");

    expect(order.getByText(ORDER_NOT_FOUND)).toBeOnTheScreen();

    await fireEvent.press(order.getByRole("button", { name: "All orders" }));
    await settle();

    expect(screen).toHavePathname("/account/orders");
    expect(visibleScreen("E2")).toBeOnTheScreen();
  });
});
