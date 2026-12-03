import AsyncStorage from "@react-native-async-storage/async-storage";
import { fireEvent, screen, waitFor, within } from "expo-router/testing-library";

import { DEMO_ADDRESS } from "@/data/mock/orders";
import { useCart } from "@/store/cart";
import { useCheckout } from "@/store/checkout";
import { storeKey } from "@/store/persist";
import { navigate, renderApp, resetApp, routeTree, settle, signInLocally, visibleScreen } from "@/test/router";

const CARD = "Card, Visa · Mastercard · Amex · RuPay";

const payment = () => within(visibleScreen("D2"));

async function openPayment() {
  const app = await renderApp({ initialUrl: "/cart" });
  await navigate("/checkout");
  await waitFor(() => expect(payment().getByRole("header", { name: "Payment" })).toBeOnTheScreen());
  return app;
}

async function enterCard(number: string, expiry: string, cvc: string) {
  await fireEvent.changeText(payment().getByLabelText("Card number"), number);
  await fireEvent.changeText(payment().getByLabelText("Expiry"), expiry);
  await fireEvent.changeText(payment().getByLabelText("CVC"), cvc);
}

async function reviewOrder() {
  await fireEvent.press(payment().getByRole("button", { name: "Review order" }));
  await settle();
}

describe("PaymentScreen", () => {
  beforeEach(async () => {
    await resetApp();
    signInLocally();
    useCart.getState().add("1", "Matte black");
    useCart.getState().add("15");
    useCheckout.getState().setAddress(DEMO_ADDRESS);
  });

  it("shows where the order ships and goes back to change it", async () => {
    const app = await openPayment();

    expect(payment().getByLabelText("Ship to, Priya Nair · 41 Residency Rd, Bengaluru 560025")).toBeOnTheScreen();
    expect(payment().getByText("Priya Nair · 41 Residency Rd, Bengaluru 560025")).toBeOnTheScreen();
    expect(payment().getByRole("button", { name: "Order summary, 2 items, $287.28" })).toBeOnTheScreen();

    await fireEvent.press(payment().getByRole("link", { name: "Change ship to" }));
    await settle();

    expect(screen).toHavePathname("/checkout/shipping");
    expect(routeTree(app)).toBe("(tabs){cart},checkout{shipping}");
  });

  it("offers card, UPI and net banking with the card chosen and expanded", async () => {
    await openPayment();

    expect(payment().getByText("Payment method")).toBeOnTheScreen();
    expect(payment().getByRole("radio", { name: CARD })).toBeChecked();
    expect(payment().getByRole("radio", { name: "UPI" })).not.toBeChecked();
    expect(payment().getByRole("radio", { name: "Net banking" })).not.toBeChecked();
    expect(payment().getByLabelText("Card number")).toBeOnTheScreen();
    expect(payment().getByLabelText("Expiry")).toBeOnTheScreen();
    expect(payment().getByLabelText("CVC")).toBeOnTheScreen();
  });

  it("asks for a card number, expiry and CVC", async () => {
    await openPayment();

    await reviewOrder();

    expect(payment().getByRole("alert", { name: "Enter a card number, expiry and CVC." })).toBeOnTheScreen();
    expect(screen).toHavePathname("/checkout/payment");
    expect(useCheckout.getState().draft.payment).toBeUndefined();

    await enterCard("4242424242424242", "13", "123");
    await reviewOrder();

    expect(payment().getByRole("alert", { name: "Enter a card number, expiry and CVC." })).toBeOnTheScreen();
    expect(useCheckout.getState().draft.payment).toBeUndefined();
  });

  it("formats the card number in fours and the expiry as MM / YY", async () => {
    await openPayment();

    await enterCard("4242424242424242", "0929", "12a3");

    expect(payment().getByLabelText("Card number")).toHaveDisplayValue("4242 4242 4242 4242");
    expect(payment().getByLabelText("Expiry")).toHaveDisplayValue("09 / 29");
    expect(payment().getByLabelText("CVC")).toHaveDisplayValue("123");
  });

  it("keeps only the method and the last four digits", async () => {
    const app = await openPayment();

    await enterCard("4242 4242 4242 4242", "0929", "987");
    await reviewOrder();

    expect(useCheckout.getState().draft.payment).toEqual({ method: "card", last4: "4242" });
    const stored = await AsyncStorage.getItem(storeKey("checkout"));
    expect(stored).toContain('"payment":{"method":"card","last4":"4242"}');
    expect(stored).not.toContain("4242 4242");
    expect(stored).not.toContain("42424242");
    expect(stored).not.toContain("987");
    expect(stored).not.toContain("09 / 29");
    expect(screen).toHavePathname("/checkout/review");
    expect(routeTree(app)).toBe("(tabs){cart},checkout{shipping,payment,review}");
  });

  it("switches the method, hides the card fields and stores just the method", async () => {
    await openPayment();

    await reviewOrder();
    await fireEvent.press(payment().getByRole("radio", { name: "UPI" }));

    expect(payment().getByRole("radio", { name: "UPI" })).toBeChecked();
    expect(payment().getByRole("radio", { name: CARD })).not.toBeChecked();
    expect(payment().queryByLabelText("Card number")).toBeNull();
    expect(payment().queryByRole("alert")).toBeNull();

    await reviewOrder();

    expect(useCheckout.getState().draft.payment).toEqual({ method: "upi" });
    expect(screen).toHavePathname("/checkout/review");
  });

  it("starts from the method chosen earlier", async () => {
    useCheckout.getState().setPayment({ method: "netbanking" });
    await renderApp({ initialUrl: "/cart" });
    await navigate("/checkout/shipping");
    await navigate("/checkout/payment");

    expect(payment().getByRole("radio", { name: "Net banking" })).toBeChecked();
    expect(payment().queryByLabelText("Card number")).toBeNull();
  });

  it("shows a calm empty state when the cart is empty", async () => {
    useCart.getState().clear();
    await renderApp({ initialUrl: "/cart" });
    await navigate("/checkout/payment");

    expect(payment().getByText("Your cart is empty.")).toBeOnTheScreen();
    expect(payment().getByRole("button", { name: "Back to cart" })).toBeOnTheScreen();
  });
});
