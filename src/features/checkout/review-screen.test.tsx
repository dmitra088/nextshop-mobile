import { fireEvent, screen, waitFor, within } from "expo-router/testing-library";

import { api } from "@/data/api";
import { AppError } from "@/data/errors";
import { DEMO_ADDRESS } from "@/data/mock/orders";
import type { Order } from "@/domain/types";
import { useCart } from "@/store/cart";
import { useCheckout } from "@/store/checkout";
import { changeProducts } from "@/test/catalog";
import { goBack, navigate, renderApp, resetApp, routeTree, settle, signInLocally, visibleScreen } from "@/test/router";

const PLACE_ORDER = "Place order · $287.28";

const review = () => within(visibleScreen("D3"));

async function openReview() {
  const app = await renderApp({ initialUrl: "/cart" });
  await navigate("/checkout");
  await waitFor(() => expect(review().getByRole("header", { name: "Review your order" })).toBeOnTheScreen());
  return app;
}

async function placeOrder() {
  await fireEvent.press(review().getByRole("button", { name: PLACE_ORDER }));
  await settle();
}

describe("ReviewScreen", () => {
  beforeEach(async () => {
    await resetApp();
    jest.useFakeTimers({ now: new Date(2026, 8, 15, 9, 0) });
    signInLocally();
    useCart.getState().add("1", "Matte black");
    useCart.getState().add("15");
    useCheckout.getState().setAddress(DEMO_ADDRESS);
    useCheckout.getState().setPayment({ method: "card", last4: "4242" });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("shows the address, payment, delivery date, items and totals", async () => {
    await openReview();

    expect(review().getByLabelText("Ship to, Priya Nair · 41 Residency Rd, Bengaluru 560025")).toBeOnTheScreen();
    expect(review().getByLabelText("Payment, Card ending 4242")).toBeOnTheScreen();
    expect(review().getByLabelText("Delivery, Free · arrives by Sun 20 Sep")).toBeOnTheScreen();
    expect(review().getByRole("header", { name: "Items · 2" })).toBeOnTheScreen();
    expect(review().getByLabelText("Studio Over-Ear Monitor, Matte black · Qty 1, $248.00")).toBeOnTheScreen();
    expect(review().getByLabelText("Braided USB-C Cable, Qty 1, $18.00")).toBeOnTheScreen();
    expect(review().getByLabelText("Subtotal, $266.00")).toBeOnTheScreen();
    expect(review().getByLabelText("Delivery, Free")).toBeOnTheScreen();
    expect(review().getByLabelText("Tax (8%), $21.28")).toBeOnTheScreen();
    expect(review().getByLabelText("Total, $287.28")).toBeOnTheScreen();
    expect(review().getByText("Anything you order can be returned free within 30 days.")).toBeOnTheScreen();
    expect(review().getByRole("button", { name: PLACE_ORDER })).toBeOnTheScreen();
  });

  it.each([
    { moment: "just after midnight", hour: 0, minute: 5 },
    { moment: "late in the evening", hour: 22, minute: 30 },
  ])("dates the delivery and the order from the phone's own today, $moment", async ({ hour, minute }) => {
    jest.setSystemTime(new Date(2026, 8, 15, hour, minute));
    await openReview();

    expect(review().getByLabelText("Delivery, Free · arrives by Sun 20 Sep")).toBeOnTheScreen();

    await placeOrder();

    await waitFor(() => expect(screen).toHavePathname("/order/1002"));
    expect(await api.getOrder("priya@example.com", "1002")).toMatchObject({
      placedAt: "2026-09-15",
      deliveryDate: "2026-09-20",
    });
  });

  it("goes back to shipping to change the address", async () => {
    const app = await openReview();

    await fireEvent.press(review().getByRole("link", { name: "Change ship to" }));
    await settle();

    expect(screen).toHavePathname("/checkout/shipping");
    expect(routeTree(app)).toBe("(tabs){cart},checkout{shipping}");
  });

  it("goes back to payment to change how to pay", async () => {
    const app = await openReview();

    await fireEvent.press(review().getByRole("link", { name: "Change payment" }));
    await settle();

    expect(screen).toHavePathname("/checkout/payment");
    expect(routeTree(app)).toBe("(tabs){cart},checkout{shipping,payment}");
  });

  it("places the order, empties the cart and leaves checkout for good", async () => {
    const app = await openReview();

    await placeOrder();

    await waitFor(() => expect(screen).toHavePathname("/order/1002"));
    expect(routeTree(app)).toBe("(tabs){cart},order/[id]");
    expect(useCart.getState().lines).toEqual([]);
    expect(useCheckout.getState()).toMatchObject({ draft: {}, addressInput: undefined });
    expect(await api.getOrder("priya@example.com", "1002")).toMatchObject({
      id: "1002",
      status: "processing",
      total: 287.28,
      payment: "Card ending 4242",
      shipTo: DEMO_ADDRESS,
    });
    await waitFor(() =>
      expect(within(visibleScreen("D4")).getByText("Thank you — order 1002 is placed.")).toBeTruthy()
    );
    expect(screen.queryByTestId("screen-D3")).toBeNull();

    await goBack();

    expect(screen).toHavePathname("/cart");
    expect(routeTree(app)).toBe("(tabs){cart}");
    expect(screen.queryByTestId("screen-D3")).toBeNull();
  });

  it("stays on review with the error when the order fails", async () => {
    jest.spyOn(api, "placeOrder").mockRejectedValueOnce(new AppError("network"));
    await openReview();

    await placeOrder();

    expect(
      review().getByRole("alert", { name: "Can't reach NextShop. Check your connection and try again." })
    ).toBeOnTheScreen();
    expect(screen).toHavePathname("/checkout/review");
    expect(useCart.getState().lines).toHaveLength(2);
    expect(useCheckout.getState().draft.payment).toEqual({ method: "card", last4: "4242" });

    await placeOrder();

    await waitFor(() => expect(screen).toHavePathname("/order/1002"));
  });

  it("places one order however many times the button is tapped", async () => {
    const place = jest.spyOn(api, "placeOrder");
    await openReview();

    const button = review().getByRole("button", { name: PLACE_ORDER });
    await fireEvent.press(button);
    await fireEvent.press(button);
    await settle();

    await waitFor(() => expect(screen).toHavePathname("/order/1002"));
    expect(place).toHaveBeenCalledTimes(1);
  });

  it("shows progress while the order is being placed", async () => {
    jest.spyOn(api, "placeOrder").mockImplementationOnce(() => new Promise<Order>(() => undefined));
    await openReview();

    await placeOrder();

    expect(review().getByRole("button", { name: "Placing order…" })).toBeBusy();
    expect(screen).toHavePathname("/checkout/review");
  });

  it("keeps the shopper on review until the order has been placed", async () => {
    jest.spyOn(api, "placeOrder").mockImplementationOnce(() => new Promise<Order>(() => undefined));
    const app = await openReview();

    await placeOrder();
    await fireEvent.press(screen.getByRole("button", { name: "Leave checkout, back to cart" }));
    await settle();
    await fireEvent.press(review().getByRole("link", { name: "Change ship to" }));
    await settle();

    expect(screen).toHavePathname("/checkout/review");
    expect(routeTree(app)).toBe("(tabs){cart},checkout{shipping,payment,review}");
  });

  it("sends the shopper back to a step that is missing", async () => {
    useCheckout.setState({ draft: { address: DEMO_ADDRESS } });
    const app = await renderApp({ initialUrl: "/cart" });
    await navigate("/checkout/shipping");
    await navigate("/checkout/review");

    expect(review().getByText("Choose a payment method before you review your order.")).toBeOnTheScreen();

    await fireEvent.press(review().getByRole("button", { name: "Go to payment" }));
    await settle();

    expect(screen).toHavePathname("/checkout/payment");
    expect(routeTree(app)).toBe("(tabs){cart},checkout{shipping,payment}");
  });

  it("won't place an order while an item can't be ordered", async () => {
    changeProducts({ "15": { stock: 0 } });
    const place = jest.spyOn(api, "placeOrder");
    await renderApp({ initialUrl: "/cart" });
    await navigate("/checkout/review");

    expect(review().getByText("Some items can't be ordered right now. Remove them to check out.")).toBeOnTheScreen();
    expect(review().queryByRole("button", { name: /^Place order/ })).toBeNull();
    expect(place).not.toHaveBeenCalled();
  });

  it("shows a calm empty state when the cart is empty", async () => {
    useCart.getState().clear();
    await renderApp({ initialUrl: "/cart" });
    await navigate("/checkout/review");

    expect(review().getByText("Your cart is empty.")).toBeOnTheScreen();
  });
});
