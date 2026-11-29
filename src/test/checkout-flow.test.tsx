import { fireEvent, screen } from "expo-router/testing-library";

import type { Address } from "@/domain/types";
import { useCheckout } from "@/store/checkout";
import { goBack, navigate, renderApp, resetApp, routeTree, settle, signInLocally, visibleScreen } from "@/test/router";

const DEMO_ADDRESS: Address = {
  name: "Priya Nair",
  line1: "41 Residency Rd",
  city: "Bengaluru",
  postcode: "560025",
  phone: "+91 98450 01234",
};

async function openCheckoutFromCart() {
  const app = await renderApp({ initialUrl: "/cart" });
  await navigate("/checkout");
  return app;
}

describe("checkout", () => {
  beforeEach(async () => {
    await resetApp();
    signInLocally();
  });

  it("starts at shipping when nothing is filled in", async () => {
    const app = await openCheckoutFromCart();

    expect(screen).toHavePathname("/checkout/shipping");
    expect(routeTree(app)).toBe("(tabs){cart},checkout{shipping}");
  });

  it("resumes at payment with shipping underneath", async () => {
    useCheckout.getState().setAddress(DEMO_ADDRESS);
    const app = await openCheckoutFromCart();

    expect(screen).toHavePathname("/checkout/payment");
    expect(routeTree(app)).toBe("(tabs){cart},checkout{shipping,payment}");

    await goBack();

    expect(screen).toHavePathname("/checkout/shipping");
  });

  it("resumes at review with both earlier steps underneath", async () => {
    useCheckout.getState().setAddress(DEMO_ADDRESS);
    useCheckout.getState().setPayment({ method: "card", last4: "4242" });
    const app = await openCheckoutFromCart();

    expect(screen).toHavePathname("/checkout/review");
    expect(visibleScreen("D3")).toBeOnTheScreen();
    expect(routeTree(app)).toBe("(tabs){cart},checkout{shipping,payment,review}");
  });

  it("shows the current step in the meter and goes back to a completed one", async () => {
    await renderApp({ initialUrl: "/cart" });
    await navigate("/checkout/shipping");
    await navigate("/checkout/payment");
    await navigate("/checkout/review");

    expect(screen.getByLabelText("Review, step 3 of 3")).toBeSelected();

    await fireEvent.press(screen.getByRole("button", { name: "Back to Shipping" }));
    await settle();

    expect(screen).toHavePathname("/checkout/shipping");
    expect(screen.getByLabelText("Shipping, step 1 of 3")).toBeSelected();
    expect(screen.queryByRole("button", { name: "Back to Payment" })).toBeNull();
  });

  it("closes the whole checkout from ‹ Cart", async () => {
    const app = await renderApp({ initialUrl: "/" });
    await navigate("/checkout/shipping");
    await navigate("/checkout/payment");

    await fireEvent.press(screen.getByRole("button", { name: "Leave checkout, back to cart" }));
    await settle();

    expect(screen).toHavePathname("/cart");
    expect(routeTree(app)).toBe("(tabs){index,cart}");
  });

  it("steps back one step at a time and closes at shipping", async () => {
    const app = await renderApp({ initialUrl: "/cart" });
    await navigate("/checkout/shipping");
    await navigate("/checkout/payment");

    await goBack();
    expect(screen).toHavePathname("/checkout/shipping");

    await goBack();
    expect(screen).toHavePathname("/cart");
    expect(routeTree(app)).toBe("(tabs){cart}");
  });
});
