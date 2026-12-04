import { fireEvent, screen, within } from "expo-router/testing-library";

import { api } from "@/data/api";
import { AppError } from "@/data/errors";
import { navigate, renderApp, resetApp, routeTree, settle } from "@/test/router";

const NOT_FOUND = "We couldn't find an order with that number and email. Check both and try again.";

const a6 = () => within(screen.getByTestId("screen-A6"));

async function openTrack(params?: { id: string; email: string }) {
  await renderApp();
  await navigate(params ? { pathname: "/track", params } : "/track");
}

async function lookUp(orderNumber: string, email: string) {
  await fireEvent.changeText(a6().getByLabelText("Order number"), orderNumber);
  await fireEvent.changeText(a6().getByLabelText("Email"), email);
  await fireEvent.press(a6().getByRole("button", { name: "Track order" }));
  await settle();
}

describe("TrackScreen", () => {
  beforeEach(resetApp);

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("finds a guest order by number and email, ignoring # and case", async () => {
    await openTrack();

    expect(
      a6().getByText("No sign-in needed. Enter your order number and the email address you checked out with.")
    ).toBeOnTheScreen();

    await lookUp("#0994", "PRIYA@example.com");

    const result = within(a6().getByTestId("track-result"));
    expect(result.getByRole("header", { name: "Order 0994" })).toBeOnTheScreen();
    expect(result.getByText("Placed 24 Aug 2026")).toBeOnTheScreen();
    expect(result.getByText("In transit · arrives Thu 17 Sep")).toBeOnTheScreen();
    expect(result.getByRole("progressbar", { name: "Order progress: Shipped" })).toBeOnTheScreen();
    expect(result.getByText("Sport Clip Earphone, sweatproof")).toBeOnTheScreen();
    expect(result.getByText("Slate · Qty 1 · $64.00")).toBeOnTheScreen();
    expect(a6().queryByRole("alert")).toBeNull();
  });

  it("summarises the first item of a larger order", async () => {
    await openTrack();

    await lookUp("1001", "priya@example.com");

    const result = within(a6().getByTestId("track-result"));
    expect(result.getByText("Delivered 6 Sep")).toBeOnTheScreen();
    expect(result.getByText("Studio Over-Ear Monitor, matte black")).toBeOnTheScreen();
    expect(result.getByText("Matte black · Qty 1 · $248.00 · +1 more item")).toBeOnTheScreen();
  });

  it("says so when the number and email don't match an order", async () => {
    await openTrack();

    await lookUp("0994", "someone@example.com");

    expect(a6().getByRole("alert", { name: NOT_FOUND })).toBeOnTheScreen();
    expect(a6().queryByTestId("track-result")).toBeNull();
    expect(a6().getByLabelText("Order number")).toHaveDisplayValue("0994");
  });

  it("shows the connection banner when the lookup fails", async () => {
    jest.spyOn(api, "trackOrder").mockRejectedValueOnce(new AppError("network"));
    await openTrack();

    await lookUp("0994", "priya@example.com");

    expect(
      a6().getByRole("alert", { name: "Can't reach NextShop. Check your connection and try again." })
    ).toBeOnTheScreen();
  });

  it("prefills the order number and email from the link", async () => {
    await openTrack({ id: "0994", email: "priya@example.com" });

    expect(a6().getByLabelText("Order number")).toHaveDisplayValue("0994");
    expect(a6().getByLabelText("Email")).toHaveDisplayValue("priya@example.com");
  });

  it("sends a signed-out shopper to sign in on the way to Your orders", async () => {
    await openTrack();

    await fireEvent.press(a6().getByText("Your orders"));
    await settle();

    expect(screen).toHavePathname("/login");
    expect(screen).toHaveSearchParams({ next: "/account/orders" });
  });

  it("closes that sheet back onto this Track when the shopper picks 'track your order' instead", async () => {
    const app = await renderApp();
    await navigate("/track");
    await fireEvent.changeText(a6().getByLabelText("Order number"), "0994");
    await fireEvent.press(a6().getByText("Your orders"));
    await settle();

    await fireEvent.press(within(screen.getByTestId("screen-A1")).getByText("track your order"));
    await settle();

    expect(screen).toHavePathname("/track");
    expect(routeTree(app)).toBe("(tabs){index},track");
    expect(a6().getByLabelText("Order number")).toHaveDisplayValue("0994");
  });
});
