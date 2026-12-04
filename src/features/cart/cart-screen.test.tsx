import { fireEvent, screen, within } from "expo-router/testing-library";

import { api } from "@/data/api";
import { AppError } from "@/data/errors";
import { useCart } from "@/store/cart";
import { useSaved } from "@/store/saved";
import { useToast } from "@/store/toast";
import { changeProducts } from "@/test/catalog";
import { renderApp, resetApp, settle, signInLocally, visibleScreen } from "@/test/router";

const MONITOR = "Studio Over-Ear Monitor, matte black";
const CABLE = "Braided USB-C Cable, 2 m";
const BLOCKED = "Some items can't be ordered right now. Remove them to check out.";

function fillBasket1001() {
  useCart.setState({
    lines: [
      { productId: "1", colour: "Matte black", qty: 1 },
      { productId: "15", qty: 1 },
    ],
  });
}

async function openCart() {
  await renderApp({ initialUrl: "/cart" });
  await settle();
  return within(visibleScreen("B4"));
}

describe("CartScreen", () => {
  beforeEach(resetApp);
  afterEach(() => jest.restoreAllMocks());

  it("prices the 1001 basket", async () => {
    fillBasket1001();
    const cart = await openCart();

    expect(cart.getByRole("header", { name: "Cart" })).toBeOnTheScreen();
    expect(cart.getByText("2 items")).toBeOnTheScreen();
    expect(cart.getByRole("link", { name: MONITOR })).toBeOnTheScreen();
    expect(cart.getByText("Matte black · $248.00 each")).toBeOnTheScreen();
    expect(cart.getByLabelText("Line total $248.00")).toBeOnTheScreen();
    expect(cart.getByRole("link", { name: CABLE })).toBeOnTheScreen();
    expect(cart.getByText("$18.00 each")).toBeOnTheScreen();
    expect(cart.getByLabelText("Line total $18.00")).toBeOnTheScreen();
    expect(cart.getByLabelText("Subtotal, $266.00")).toBeOnTheScreen();
    expect(cart.getByLabelText("Delivery, Free")).toBeOnTheScreen();
    expect(cart.getByLabelText("Tax (8%), $21.28")).toBeOnTheScreen();
    expect(cart.getByLabelText("Total, $287.28")).toBeOnTheScreen();
  });

  it("changes quantities and removes a line from the stepper", async () => {
    fillBasket1001();
    const cart = await openCart();

    await fireEvent.press(cart.getByRole("button", { name: "Increase quantity of Studio Over-Ear Monitor" }));

    expect(useCart.getState().lines[0]).toEqual({ productId: "1", colour: "Matte black", qty: 2 });
    expect(cart.getByText("3 items")).toBeOnTheScreen();
    expect(cart.getByLabelText("Line total $496.00")).toBeOnTheScreen();
    expect(cart.getByLabelText("Quantity, 2")).toBeOnTheScreen();
    expect(cart.getByLabelText("Total, $555.12")).toBeOnTheScreen();

    await fireEvent.press(cart.getByRole("button", { name: "Decrease quantity of Studio Over-Ear Monitor" }));
    expect(cart.getByLabelText("Total, $287.28")).toBeOnTheScreen();

    await fireEvent.press(cart.getByRole("button", { name: "Remove Braided USB-C Cable" }));
    await settle();

    expect(useCart.getState().lines).toEqual([{ productId: "1", colour: "Matte black", qty: 1 }]);
    expect(cart.queryByRole("link", { name: CABLE })).toBeNull();
    expect(cart.getByText("1 item")).toBeOnTheScreen();
    expect(cart.getByLabelText("Total, $267.84")).toBeOnTheScreen();
  });

  it("sends a signed-out shopper to sign in with next=/checkout/shipping", async () => {
    fillBasket1001();
    const cart = await openCart();

    expect(cart.getByText("Checkout requires an account — you'll come straight back to shipping.")).toBeOnTheScreen();

    await fireEvent.press(cart.getByRole("button", { name: "Sign in to check out" }));
    await settle();

    expect(screen).toHavePathname("/login");
    expect(screen).toHaveSearchParams({ next: "/checkout/shipping" });
    expect(useCart.getState().lines).toHaveLength(2);
  });

  it("goes straight to shipping when signed in", async () => {
    fillBasket1001();
    signInLocally();
    const cart = await openCart();

    expect(cart.queryByRole("button", { name: "Sign in to check out" })).toBeNull();
    expect(cart.getByText("Next: shipping, payment, then a review step before anything is charged.")).toBeOnTheScreen();

    await fireEvent.press(cart.getByRole("button", { name: "Proceed to checkout" }));
    await settle();

    expect(screen).toHavePathname("/checkout/shipping");
  });

  it("moves a line to Saved for later with a toast", async () => {
    fillBasket1001();
    const cart = await openCart();

    await fireEvent.press(cart.getByRole("button", { name: "Save Studio Over-Ear Monitor for later" }));

    expect(useToast.getState().current).toMatchObject({
      text: "Moved to Saved",
      actionLabel: "View saved",
      href: "/saved",
    });
    expect(screen.getByText("Moved to Saved")).toBeOnTheScreen();
    await settle();

    expect(useCart.getState().lines).toEqual([{ productId: "15", qty: 1 }]);
    expect(useSaved.getState().items.map((item) => item.productId)).toEqual(["1"]);
    expect(cart.queryByRole("link", { name: MONITOR })).toBeNull();
    expect(cart.getByLabelText("Total, $19.44")).toBeOnTheScreen();
  });

  it("raises toasts above the checkout footer", async () => {
    fillBasket1001();
    const cart = await openCart();

    await fireEvent(cart.getByTestId("checkout-footer"), "layout", {
      nativeEvent: { layout: { x: 0, y: 0, width: 393, height: 113.5 } },
    });
    await settle();

    expect(useToast.getState().offset).toBe(114);
  });

  it("opens a line's product", async () => {
    fillBasket1001();
    const cart = await openCart();

    await fireEvent.press(cart.getByRole("link", { name: MONITOR }));
    await settle();

    expect(screen).toHavePathname("/products/1");
  });

  it("never leaves an empty cart a dead end", async () => {
    const cart = await openCart();

    expect(cart.getByText("Your cart is empty.")).toBeOnTheScreen();
    expect(cart.queryByText("0 items")).toBeNull();
    expect(cart.queryByTestId("checkout-footer")).toBeNull();

    await fireEvent.press(cart.getByRole("button", { name: "Browse departments" }));
    await settle();
    expect(screen).toHavePathname("/browse");
  });

  it("opens Saved from the empty cart", async () => {
    const cart = await openCart();

    await fireEvent.press(cart.getByRole("button", { name: "View saved items" }));
    await settle();

    expect(screen).toHavePathname("/saved");
  });

  it("drops a product that left the catalog from the totals and lets it be removed", async () => {
    fillBasket1001();
    const cable = await api.getProducts(["15"]);
    jest.spyOn(api, "getProducts").mockResolvedValue(cable);
    const cart = await openCart();

    expect(cart.getByText("This product is no longer available.")).toBeOnTheScreen();
    expect(cart.getByLabelText("Subtotal, $18.00")).toBeOnTheScreen();
    expect(cart.getByLabelText("Total, $19.44")).toBeOnTheScreen();
    expect(cart.getByRole("button", { name: "Sign in to check out" })).toBeDisabled();
    expect(cart.getByText(BLOCKED)).toBeOnTheScreen();

    await fireEvent.press(cart.getByRole("button", { name: "Remove unavailable product from cart" }));
    await settle();

    expect(useCart.getState().lines).toEqual([{ productId: "15", qty: 1 }]);
    expect(cart.queryByText("This product is no longer available.")).toBeNull();
    expect(cart.getByRole("button", { name: "Sign in to check out" })).toBeEnabled();
    expect(cart.queryByText(BLOCKED)).toBeNull();
  });

  it("keeps archived and sold-out lines out of the totals and checkout until they're removed", async () => {
    useCart.setState({
      lines: [
        { productId: "1", colour: "Matte black", qty: 1 },
        { productId: "15", qty: 1 },
        { productId: "3", qty: 1 },
      ],
    });
    signInLocally();
    changeProducts({ "1": { status: "archived" }, "15": { stock: 0 } });
    const cart = await openCart();

    expect(cart.getByRole("link", { name: MONITOR })).toBeOnTheScreen();
    expect(cart.getByText("Matte black")).toBeOnTheScreen();
    expect(cart.getByText("No longer available")).toBeOnTheScreen();
    expect(cart.getByRole("link", { name: CABLE })).toBeOnTheScreen();
    expect(cart.getByText("Out of stock")).toBeOnTheScreen();
    expect(cart.getByLabelText("Subtotal, $459.00")).toBeOnTheScreen();
    expect(cart.getByLabelText("Total, $495.72")).toBeOnTheScreen();
    expect(cart.getByRole("button", { name: "Proceed to checkout" })).toBeDisabled();
    expect(cart.getByText(BLOCKED)).toBeOnTheScreen();

    await fireEvent.press(cart.getByRole("button", { name: "Proceed to checkout" }));
    await settle();
    expect(screen).toHavePathname("/cart");

    await fireEvent.press(cart.getByRole("button", { name: "Remove Studio Over-Ear Monitor from cart" }));
    await fireEvent.press(cart.getByRole("button", { name: "Remove Braided USB-C Cable from cart" }));
    await settle();

    expect(useCart.getState().lines).toEqual([{ productId: "3", qty: 1 }]);
    expect(cart.getByRole("button", { name: "Proceed to checkout" })).toBeEnabled();
    expect(cart.queryByText(BLOCKED)).toBeNull();
  });

  it("offers a retry when the cart's products fail to load", async () => {
    fillBasket1001();
    jest.spyOn(api, "getProducts").mockRejectedValueOnce(new AppError("unknown"));
    const cart = await openCart();

    expect(cart.getByText("Something went wrong. Please try again.")).toBeOnTheScreen();
    expect(cart.queryByTestId("checkout-footer")).toBeNull();

    await fireEvent.press(cart.getByRole("button", { name: "Try again" }));
    await settle();

    expect(within(visibleScreen("B4")).getByLabelText("Total, $287.28")).toBeOnTheScreen();
  });
});
