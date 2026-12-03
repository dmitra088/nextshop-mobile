import { fireEvent, screen, within } from "expo-router/testing-library";

import { api } from "@/data/api";
import { RETURN_REASON_ERROR } from "@/domain/orders";
import { navigate, PRIYA, renderApp, resetApp, settle, signInLocally, visibleScreen } from "@/test/router";

import { NOTHING_TO_RETURN, returnRequestedCopy } from "./return-choices";
import { NOTHING_ELIGIBLE } from "./start-return-screen";

const MONITOR = "Studio Over-Ear Monitor, matte black";
const CABLE = "Braided USB-C Cable, 2 m";

async function openReturns(initialUrl = "/account/returns") {
  signInLocally();
  await renderApp({ initialUrl });
  await settle();
}

async function pressIn(code: string, name: string) {
  await fireEvent.press(within(visibleScreen(code)).getByRole("button", { name }));
  await settle();
}

async function chooseReason(reason: string) {
  await pressIn("start-return", "Reason for return");
  await fireEvent.press(screen.getByRole("radio", { name: reason }));
  await settle();
}

describe("Returns", () => {
  beforeEach(resetApp);

  it("lists every delivered item with its order and delivery date", async () => {
    await openReturns();
    const returns = within(visibleScreen("returns"));

    expect(returns.getByText("Eligible for return")).toBeOnTheScreen();
    expect(returns.getByLabelText(`${MONITOR}, Order 1001 · delivered 6 Sep`)).toBeOnTheScreen();
    expect(returns.getByLabelText(`${CABLE}, Order 1001 · delivered 6 Sep`)).toBeOnTheScreen();
    expect(returns.getByRole("button", { name: `Return this item: ${MONITOR}` })).toBeOnTheScreen();
    expect(returns.getByRole("button", { name: `Return this item: ${CABLE}` })).toBeOnTheScreen();
    expect(returns.queryByText(/Sport Clip Earphone/)).toBeNull();
  });

  it("requests a return for the chosen item and confirms it", async () => {
    await openReturns();

    await pressIn("returns", `Return this item: ${MONITOR}`);

    expect(screen).toHavePathname("/account/returns/new");
    expect(screen).toHaveSearchParams({ order: "1001", item: "1" });
    const form = within(visibleScreen("start-return"));
    expect(form.getByLabelText("Step 1 of 3, Choose an item")).toBeOnTheScreen();
    expect(form.getByText("1 · Choose an item")).toBeOnTheScreen();
    expect(form.getByText("2 · Tell us why")).toBeOnTheScreen();
    expect(form.getByText("3 · Choose a refund")).toBeOnTheScreen();
    expect(form.getByRole("radio", { name: `${MONITOR}, Order 1001` })).toBeChecked();
    expect(form.getByRole("radio", { name: `${CABLE}, Order 1001` })).not.toBeChecked();
    expect(form.getByRole("radio", { name: "Refund to original payment method, 3–5 days" })).toBeChecked();

    await pressIn("start-return", "Submit return");

    expect(form.getByText(RETURN_REASON_ERROR)).toBeOnTheScreen();
    expect(screen).toHavePathname("/account/returns/new");

    await chooseReason("Arrived damaged or faulty");
    await fireEvent.press(form.getByRole("radio", { name: "NextShop credit, Instant" }));

    expect(form.queryByText(RETURN_REASON_ERROR)).toBeNull();
    expect(form.getByRole("button", { name: "Reason for return" })).toHaveAccessibilityValue({
      text: "Arrived damaged or faulty",
    });

    await pressIn("start-return", "Submit return");

    expect(screen).toHavePathname("/account/returns");
    expect(screen).toHaveSearchParams({ started: "1001" });
    const returns = within(visibleScreen("returns"));
    expect(returns.getByText(returnRequestedCopy("1001"))).toBeOnTheScreen();
    expect(
      returns.getByText(
        "Return requested for order 1001. We've emailed you a prepaid label — drop the parcel at any courier point within 14 days."
      )
    ).toBeOnTheScreen();
    expect(returns.queryByRole("button", { name: `Return this item: ${MONITOR}` })).toBeNull();
    expect(returns.getByRole("button", { name: `Return this item: ${CABLE}` })).toBeOnTheScreen();
  });

  it("starts from an order, returns its last item and then has nothing left", async () => {
    await openReturns("/account/orders");

    await pressIn("E2", "Start a return, order 1001");
    await fireEvent.press(within(visibleScreen("start-return")).getByRole("radio", { name: `${CABLE}, Order 1001` }));
    await chooseReason("Doesn't fit");
    await pressIn("start-return", "Submit return");

    expect(screen).toHavePathname("/account/returns");
    expect(within(visibleScreen("returns")).getByText(returnRequestedCopy("1001"))).toBeOnTheScreen();

    await pressIn("returns", "Start a return");
    await chooseReason("Changed my mind");
    await pressIn("start-return", "Submit return");

    const returns = within(visibleScreen("returns"));
    expect(returns.getByText(NOTHING_TO_RETURN)).toBeOnTheScreen();
    expect(returns.queryByRole("button", { name: "Start a return" })).toBeNull();
  });

  it("cancels back to where the return started", async () => {
    await openReturns("/account/orders/1001");

    await pressIn("E3", "Start a return");
    await pressIn("start-return", "Cancel");

    expect(screen).toHavePathname("/account/orders/1001");
    expect(visibleScreen("E3")).toBeOnTheScreen();
  });

  it("explains when nothing is eligible", async () => {
    for (const productId of ["1", "15"]) {
      await api.requestReturn({
        email: PRIYA.email,
        orderId: "1001",
        productId,
        reason: "Changed my mind",
        refund: "credit",
      });
    }
    await openReturns("/account/returns");

    expect(within(visibleScreen("returns")).getByText(NOTHING_TO_RETURN)).toBeOnTheScreen();
    expect(within(visibleScreen("returns")).queryByRole("button", { name: "Start a return" })).toBeNull();

    await navigate("/account/returns/new?order=1001");
    const form = within(visibleScreen("start-return"));

    expect(form.getByText(NOTHING_ELIGIBLE)).toBeOnTheScreen();
    expect(form.queryByRole("button", { name: "Submit return" })).toBeNull();

    await fireEvent.press(form.getByRole("link", { name: "Back to your orders" }));
    await settle();

    expect(screen).toHavePathname("/account/orders");
  });

  it("stays on the form and explains when the return can't be requested", async () => {
    await openReturns("/account/returns/new?order=1001&item=1");
    await api.requestReturn({
      email: PRIYA.email,
      orderId: "1001",
      productId: "1",
      reason: "Wrong item sent",
      refund: "original",
    });

    await chooseReason("Wrong item sent");
    await pressIn("start-return", "Submit return");

    expect(
      within(visibleScreen("start-return")).getByText("A return is already in progress for this item.")
    ).toBeOnTheScreen();
    expect(screen).toHavePathname("/account/returns/new");
  });
});
