import { act, fireEvent, screen, waitFor, within } from "expo-router/testing-library";

import { api } from "@/data/api";
import { AppError } from "@/data/errors";
import { DEMO_ADDRESS } from "@/data/mock/orders";
import type { Address } from "@/domain/types";
import { useCart } from "@/store/cart";
import { useCheckout } from "@/store/checkout";
import { changeProducts } from "@/test/catalog";
import { navigate, renderApp, resetApp, routeTree, settle, signInLocally, visibleScreen } from "@/test/router";

const shipping = () => within(visibleScreen("D1"));

async function openShipping() {
  const app = await renderApp({ initialUrl: "/cart" });
  await navigate("/checkout/shipping");
  return app;
}

async function openShippingForm() {
  const app = await openShipping();
  await waitFor(() => expect(shipping().getByLabelText("Full name")).toBeOnTheScreen());
  return app;
}

describe("ShippingScreen", () => {
  beforeEach(async () => {
    await resetApp();
    signInLocally();
    useCart.getState().add("1", "Matte black");
    useCart.getState().add("15");
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("prefills the account's most recent address and summarises the order", async () => {
    await openShippingForm();

    expect(shipping().getByRole("header", { name: "Shipping" })).toBeOnTheScreen();
    expect(shipping().getByLabelText("Full name")).toHaveDisplayValue("Priya Nair");
    expect(shipping().getByLabelText("Address")).toHaveDisplayValue("41 Residency Rd");
    expect(shipping().getByLabelText("City")).toHaveDisplayValue("Bengaluru");
    expect(shipping().getByLabelText("Postcode")).toHaveDisplayValue("560025");
    expect(shipping().getByLabelText("Phone")).toHaveDisplayValue("+91 98450 01234");
    expect(shipping().getByRole("button", { name: "Order summary, 2 items, $287.28" })).toBeOnTheScreen();
    expect(shipping().getByText("Order summary · 2 items")).toBeOnTheScreen();
    expect(shipping().getByText("Free delivery on every order, usually within 5 days.")).toBeOnTheScreen();
    expect(shipping().getByRole("button", { name: "Continue to payment" })).toBeOnTheScreen();
  });

  it("prefills the checkout draft before the account's address", async () => {
    const draft: Address = {
      name: "Asha Rao",
      line1: "7 Lake View Rd",
      city: "Pune",
      postcode: "411001",
      phone: "+91 90000 11111",
    };
    useCheckout.getState().setAddress(draft);
    await openShippingForm();

    expect(shipping().getByLabelText("Full name")).toHaveDisplayValue("Asha Rao");
    expect(shipping().getByLabelText("Address")).toHaveDisplayValue("7 Lake View Rd");
    expect(shipping().getByLabelText("City")).toHaveDisplayValue("Pune");
    expect(shipping().getByLabelText("Postcode")).toHaveDisplayValue("411001");
    expect(shipping().getByLabelText("Phone")).toHaveDisplayValue("+91 90000 11111");
  });

  it("prefills the account's own name with the most recent address", async () => {
    signInLocally({ id: "user-asha", name: "Asha Rao", email: "asha.rao@example.com", firstName: "Asha" });
    await openShippingForm();

    expect(shipping().getByLabelText("Full name")).toHaveDisplayValue("Asha Rao");
    expect(shipping().getByLabelText("Address")).toHaveDisplayValue("41 Residency Rd");
  });

  it("offers a retry when the cart can't be priced", async () => {
    const getProducts = jest.spyOn(api, "getProducts").mockRejectedValue(new AppError("unknown"));
    await openShipping();

    await waitFor(() => expect(shipping().getByText("Something went wrong. Please try again.")).toBeOnTheScreen());

    getProducts.mockRestore();
    await fireEvent.press(shipping().getByRole("button", { name: "Try again" }));

    await waitFor(() => expect(shipping().getByLabelText("Full name")).toBeOnTheScreen());
  });

  it("expands the order summary to the lines and totals", async () => {
    await openShippingForm();

    await fireEvent.press(shipping().getByRole("button", { name: "Order summary, 2 items, $287.28" }));

    expect(shipping().getByRole("button", { name: "Order summary, 2 items, $287.28" })).toBeExpanded();
    expect(shipping().getByLabelText("Studio Over-Ear Monitor, Matte black · Qty 1, $248.00")).toBeOnTheScreen();
    expect(shipping().getByLabelText("Braided USB-C Cable, Qty 1, $18.00")).toBeOnTheScreen();
    expect(shipping().getByLabelText("Total, $287.28")).toBeOnTheScreen();
  });

  it("asks for every field before payment", async () => {
    await openShippingForm();

    await fireEvent.changeText(shipping().getByLabelText("City"), "   ");
    await fireEvent.press(shipping().getByRole("button", { name: "Continue to payment" }));
    await settle();

    expect(shipping().getByRole("alert", { name: "Every field is required before payment." })).toBeOnTheScreen();
    expect(screen).toHavePathname("/checkout/shipping");
    expect(useCheckout.getState().draft.address).toBeUndefined();
  });

  it("stores the address and continues to payment", async () => {
    const app = await openShippingForm();

    await fireEvent.changeText(shipping().getByLabelText("Phone"), " +91 98450 01234 ");
    await fireEvent.press(shipping().getByRole("button", { name: "Continue to payment" }));
    await settle();

    expect(useCheckout.getState().draft.address).toEqual(DEMO_ADDRESS);
    expect(screen).toHavePathname("/checkout/payment");
    expect(routeTree(app)).toBe("(tabs){cart},checkout{shipping,payment}");
  });

  it("submits from the last field", async () => {
    await openShippingForm();

    await fireEvent(shipping().getByLabelText("Phone"), "submitEditing");
    await settle();

    expect(useCheckout.getState().draft.address).toEqual(DEMO_ADDRESS);
    expect(screen).toHavePathname("/checkout/payment");
  });

  it("keeps what the shopper typed when they leave checkout and come back", async () => {
    const app = await openShippingForm();

    await fireEvent.changeText(shipping().getByLabelText("Address"), "12 MG Road");
    await fireEvent.changeText(shipping().getByLabelText("City"), "Mumbai");
    await fireEvent.changeText(shipping().getByLabelText("Postcode"), "");
    await fireEvent.press(screen.getByRole("button", { name: "Leave checkout, back to cart" }));
    await settle();

    expect(routeTree(app)).toBe("(tabs){cart}");

    await fireEvent.press(within(visibleScreen("B4")).getByRole("button", { name: "Proceed to checkout" }));
    await waitFor(() => expect(shipping().getByLabelText("Full name")).toBeOnTheScreen());

    expect(shipping().getByLabelText("Full name")).toHaveDisplayValue("Priya Nair");
    expect(shipping().getByLabelText("Address")).toHaveDisplayValue("12 MG Road");
    expect(shipping().getByLabelText("City")).toHaveDisplayValue("Mumbai");
    expect(shipping().getByLabelText("Postcode")).toHaveDisplayValue("");
    expect(shipping().getByLabelText("Phone")).toHaveDisplayValue("+91 98450 01234");
    expect(useCheckout.getState().draft.address).toBeUndefined();
  });

  it("sends the shopper back to the cart while an item can't be ordered", async () => {
    changeProducts({ "1": { status: "archived" } });
    const app = await openShipping();

    expect(shipping().getByText("Some items can't be ordered right now. Remove them to check out.")).toBeOnTheScreen();
    expect(shipping().queryByLabelText("Full name")).toBeNull();

    await fireEvent.press(shipping().getByRole("button", { name: "Back to cart" }));
    await settle();

    expect(screen).toHavePathname("/cart");
    expect(routeTree(app)).toBe("(tabs){cart}");
  });

  it("waits for a newly added item instead of calling the cart blocked", async () => {
    await openShippingForm();
    const getProducts = api.getProducts.bind(api);
    let release: () => void = () => undefined;
    jest.spyOn(api, "getProducts").mockImplementationOnce(
      (ids, options) =>
        new Promise((resolve, reject) => {
          release = () => {
            getProducts(ids, options).then(resolve, reject);
          };
        })
    );

    await act(async () => {
      useCart.getState().add("3");
    });

    expect(shipping().getByLabelText("Loading your cart")).toBeOnTheScreen();
    expect(shipping().queryByText("Some items can't be ordered right now. Remove them to check out.")).toBeNull();

    await act(async () => release());

    await waitFor(() =>
      expect(shipping().getByRole("button", { name: "Order summary, 3 items, $783.00" })).toBeOnTheScreen()
    );
  });

  it("shows a calm empty state that returns to the cart", async () => {
    useCart.getState().clear();
    const app = await openShipping();

    expect(shipping().getByText("Your cart is empty.")).toBeOnTheScreen();
    expect(shipping().queryByLabelText("Full name")).toBeNull();

    await fireEvent.press(shipping().getByRole("button", { name: "Back to cart" }));
    await settle();

    expect(screen).toHavePathname("/cart");
    expect(routeTree(app)).toBe("(tabs){cart}");
  });
});
