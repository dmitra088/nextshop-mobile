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
const BANNER = "Saved on this phone. Sign in to keep your list on every device.";

function saveDeviceList() {
  useSaved.setState({
    items: [
      { productId: "1", savedAt: "2026-09-03T10:00:00.000Z" },
      { productId: "15", savedAt: "2026-09-02T10:00:00.000Z" },
    ],
  });
}

async function openSaved() {
  await renderApp({ initialUrl: "/saved" });
  await settle();
  return within(visibleScreen("B3"));
}

describe("SavedScreen", () => {
  beforeEach(resetApp);
  afterEach(() => jest.restoreAllMocks());

  it("lists the device's saved products under the sign-in banner while signed out", async () => {
    saveDeviceList();
    const saved = await openSaved();

    expect(saved.getByRole("header", { name: "Saved" })).toBeOnTheScreen();
    expect(saved.getByText("2 items")).toBeOnTheScreen();
    expect(saved.getByText(BANNER)).toBeOnTheScreen();
    expect(saved.getByText("Aurelis Audio")).toBeOnTheScreen();
    expect(saved.getByRole("link", { name: MONITOR })).toBeOnTheScreen();
    expect(saved.getByLabelText("Now $248.00, was $299.00")).toBeOnTheScreen();
    expect(saved.getByRole("link", { name: CABLE })).toBeOnTheScreen();
    expect(saved.getByLabelText("$18.00")).toBeOnTheScreen();
    expect(saved.getAllByRole("link").map((link) => link.props.accessibilityLabel)).toEqual([MONITOR, CABLE]);
  });

  it("opens the sign-in sheet with next=/saved from the banner", async () => {
    saveDeviceList();
    const saved = await openSaved();

    await fireEvent.press(saved.getByRole("button", { name: "Sign in" }));
    await settle();

    expect(screen).toHavePathname("/login");
    expect(screen).toHaveSearchParams({ next: "/saved" });
  });

  it("drops the banner once signed in", async () => {
    saveDeviceList();
    signInLocally();
    const saved = await openSaved();

    expect(saved.queryByText(BANNER)).toBeNull();
    expect(saved.getByRole("link", { name: MONITOR })).toBeOnTheScreen();
  });

  it("adds the default colour to the cart and confirms with a toast", async () => {
    saveDeviceList();
    const saved = await openSaved();

    await fireEvent.press(saved.getByRole("button", { name: `Add ${MONITOR} to cart` }));

    expect(useCart.getState().lines).toEqual([{ productId: "1", colour: "Matte black", qty: 1 }]);
    expect(useToast.getState().current).toMatchObject({
      text: "Studio Over-Ear Monitor added to cart",
      actionLabel: "View cart",
      href: "/cart",
    });
    expect(screen.getByText("Studio Over-Ear Monitor added to cart")).toBeOnTheScreen();
    expect(saved.getByRole("link", { name: MONITOR })).toBeOnTheScreen();
  });

  it("removes a product with its filled heart", async () => {
    saveDeviceList();
    const saved = await openSaved();

    await fireEvent.press(saved.getByRole("button", { name: `Remove ${MONITOR} from Saved` }));

    expect(useSaved.getState().items.map((item) => item.productId)).toEqual(["15"]);
    expect(useToast.getState().current).toMatchObject({ text: "Removed from Saved" });
    expect(saved.queryByRole("link", { name: MONITOR })).toBeNull();
    expect(saved.getByText("1 item")).toBeOnTheScreen();
  });

  it("opens a product from its name", async () => {
    saveDeviceList();
    const saved = await openSaved();

    await fireEvent.press(saved.getByRole("link", { name: CABLE }));
    await settle();

    expect(screen).toHavePathname("/products/15");
  });

  it("shows the empty state and leads to Browse", async () => {
    const saved = await openSaved();

    expect(saved.getByText("Nothing saved yet. Tap the heart on any product to keep it here.")).toBeOnTheScreen();
    expect(saved.queryByText("0 items")).toBeNull();
    expect(saved.getByText(BANNER)).toBeOnTheScreen();

    await fireEvent.press(saved.getByRole("button", { name: "Browse departments" }));
    await settle();

    expect(screen).toHavePathname("/browse");
  });

  it("lets a product that left the catalog be removed", async () => {
    saveDeviceList();
    const cable = await api.getProducts(["15"]);
    jest.spyOn(api, "getProducts").mockResolvedValue(cable);
    const saved = await openSaved();

    expect(saved.getByText("This product is no longer available.")).toBeOnTheScreen();
    expect(saved.getByRole("link", { name: CABLE })).toBeOnTheScreen();

    await fireEvent.press(saved.getByRole("button", { name: "Remove unavailable product from Saved" }));
    await settle();

    expect(useSaved.getState().items.map((item) => item.productId)).toEqual(["15"]);
    expect(saved.queryByText("This product is no longer available.")).toBeNull();
  });

  it("says why a sold-out or archived product can't be added, and keeps it removable", async () => {
    saveDeviceList();
    changeProducts({ "1": { status: "archived" }, "15": { stock: 0 } });
    const saved = await openSaved();

    expect(saved.getByRole("link", { name: MONITOR })).toBeOnTheScreen();
    expect(saved.getByText("No longer available")).toBeOnTheScreen();
    expect(saved.getByRole("link", { name: CABLE })).toBeOnTheScreen();
    expect(saved.getByText("Out of stock")).toBeOnTheScreen();
    expect(saved.queryByRole("button", { name: /^Add .* to cart$/ })).toBeNull();

    await fireEvent.press(saved.getByRole("button", { name: `Remove ${MONITOR} from Saved` }));

    expect(useSaved.getState().items.map((item) => item.productId)).toEqual(["15"]);
    expect(useCart.getState().lines).toEqual([]);
  });

  it("offers a retry when the saved products fail to load", async () => {
    saveDeviceList();
    jest.spyOn(api, "getProducts").mockRejectedValueOnce(new AppError("unknown"));
    const saved = await openSaved();

    expect(saved.getByText("Something went wrong. Please try again.")).toBeOnTheScreen();

    await fireEvent.press(saved.getByRole("button", { name: "Try again" }));
    await settle();

    expect(within(visibleScreen("B3")).getByRole("link", { name: MONITOR })).toBeOnTheScreen();
  });
});
