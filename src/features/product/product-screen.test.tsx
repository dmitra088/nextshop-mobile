import { act, fireEvent, screen, within } from "expo-router/testing-library";
import { Platform, Share } from "react-native";

import { api } from "@/data/api";
import { webPage } from "@/data/config";
import { AppError } from "@/data/errors";
import { MOCK_PRODUCTS } from "@/data/mock/catalog";
import type { Product } from "@/domain/types";
import { useCart } from "@/store/cart";
import { useRecent } from "@/store/recent";
import { useSaved } from "@/store/saved";
import { useToast } from "@/store/toast";
import { renderApp, resetApp, settle } from "@/test/router";

const MONITOR = MOCK_PRODUCTS[0];

function monitor(overrides: Partial<Product> = {}): Product {
  if (!MONITOR) throw new Error("The mock catalog is empty");
  return { ...MONITOR, ...overrides };
}

async function openProduct(initialUrl = "/products/1") {
  const app = await renderApp({ initialUrl });
  await settle();
  return app;
}

async function press(element: Parameters<typeof fireEvent.press>[0]) {
  await fireEvent.press(element);
  await settle();
}

describe("product", () => {
  beforeEach(resetApp);
  afterEach(() => jest.restoreAllMocks());

  it.each([
    { moment: "just after midnight", hour: 0, minute: 5 },
    { moment: "late in the evening", hour: 22, minute: 30 },
  ])("counts the week to delivery from the phone's own today, $moment", async ({ hour, minute }) => {
    jest.useFakeTimers({ now: new Date(2026, 8, 15, hour, minute) });
    await openProduct();

    expect(screen.getByText("Free delivery Tue 22 Sep")).toBeOnTheScreen();
  });

  it("shows the breadcrumb, price, discount and the delivery date a week out", async () => {
    jest.useFakeTimers({ now: new Date(2026, 8, 15, 8, 0) });
    await openProduct();

    expect(screen.getByTestId("screen-C3")).toBeOnTheScreen();
    for (const part of ["Electronics", "Audio", "Headphones"]) {
      expect(screen.getByRole("link", { name: part })).toBeOnTheScreen();
    }
    expect(screen.getByText("Aurelis Audio")).toBeOnTheScreen();
    expect(screen.getByRole("header", { name: "Studio Over-Ear Monitor, matte black" })).toBeOnTheScreen();
    expect(screen.getByRole("link", { name: "Rated 4.4 out of 5, 1,284 reviews" })).toBeOnTheScreen();
    expect(screen.getByText("★★★★☆ 4.4 · 1,284 reviews")).toBeOnTheScreen();
    expect(screen.getByLabelText("Now $248.00, was $299.00, save 17%")).toBeOnTheScreen();
    expect(screen.getByText("$248.00")).toBeOnTheScreen();
    expect(screen.getByText("$299.00")).toBeOnTheScreen();
    expect(screen.getByText("SAVE 17%")).toBeOnTheScreen();
    expect(screen.getByText("Colour — Matte black")).toBeOnTheScreen();
    expect(screen.getByText("Free delivery Tue 22 Sep")).toBeOnTheScreen();
    expect(screen.getByText("Free returns within 30 days")).toBeOnTheScreen();
    expect(screen.getByText("Sold by Aurelis Audio · 98% positive")).toBeOnTheScreen();
    expect(screen.getByRole("adjustable", { name: "Product photos" })).toHaveAccessibilityValue({ text: "1 of 4" });
    expect(screen.getByRole("button", { name: "Add to cart · $248.00" })).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Save Studio Over-Ear Monitor, matte black" })).toBeOnTheScreen();
  });

  it("records the product as recently viewed and lifts toasts above the buy bar", async () => {
    await openProduct();

    expect(useRecent.getState().viewed).toEqual(["1"]);
    expect(useToast.getState().offset).toBe(72);
  });

  it("adds the selected colour to the cart, toasts and stays on the page", async () => {
    await openProduct();

    await press(screen.getByRole("button", { name: "Sand" }));

    expect(screen.getByRole("button", { name: "Sand" })).toBeSelected();
    expect(screen.getByRole("button", { name: "Matte black" })).not.toBeSelected();
    expect(screen.getByText("Colour — Sand")).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: "Add to cart · $248.00" }));

    expect(useCart.getState().lines).toEqual([{ productId: "1", colour: "Sand", qty: 1 }]);
    expect(useToast.getState().current).toMatchObject({
      text: "Studio Over-Ear Monitor added to cart",
      actionLabel: "View cart",
      href: "/cart",
    });
    expect(within(screen.getByTestId("toast")).getByText("Studio Over-Ear Monitor added to cart")).toBeTruthy();
    expect(screen.getByTestId("header-cart")).toHaveAccessibleName("Cart, 1 item");
    expect(screen).toHavePathname("/products/1");
  });

  it("saves from the buy bar", async () => {
    await openProduct();

    await fireEvent.press(screen.getByRole("button", { name: "Save Studio Over-Ear Monitor, matte black" }));

    expect(useSaved.getState().items.map((item) => item.productId)).toEqual(["1"]);
    expect(useToast.getState().current).toMatchObject({ text: "Saved", href: "/saved" });
    expect(screen.getByRole("button", { name: "Remove Studio Over-Ear Monitor, matte black from Saved" })).toBeTruthy();
  });

  it("opens the overview first and toggles the other sections", async () => {
    await openProduct();

    expect(screen.getByRole("button", { name: "Overview" })).toBeExpanded();
    expect(
      screen.getByText(
        "Studio Over-Ear Monitor, matte black from Aurelis Audio. Part of our Electronics › Audio › Headphones range, rated 4.4 out of 5 by 1,284 shoppers. Every order ships free and can be returned within 30 days."
      )
    ).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Specifications" })).toBeCollapsed();

    await press(screen.getByRole("button", { name: "Specifications" }));

    expect(screen.getByRole("button", { name: "Specifications" })).toBeExpanded();
    expect(screen.getByText("Electronics / Audio / Headphones")).toBeOnTheScreen();
    expect(screen.getByText("Matte black, Sand, Slate")).toBeOnTheScreen();
    expect(screen.getByText("NS-00001")).toBeOnTheScreen();

    await press(screen.getByRole("button", { name: "Shipping & returns" }));

    expect(
      screen.getByText(
        "Free standard delivery on every order, usually within 5–7 days. Changed your mind? Returns are free within 30 days — start one from Your orders."
      )
    ).toBeOnTheScreen();

    await press(screen.getByRole("link", { name: "Your orders" }));

    expect(screen).toHavePathname("/login");
    expect(screen).toHaveSearchParams({ next: "/account/orders" });
  });

  it("opens the section named in the route", async () => {
    await openProduct("/products/1?section=reviews");

    expect(screen.getByRole("button", { name: "Reviews · 1,284" })).toBeExpanded();
    expect(screen.getByRole("button", { name: "Overview" })).toBeCollapsed();
    expect(screen.getByText("Based on 1,284 reviews from verified buyers.")).toBeOnTheScreen();
    expect(screen.getByLabelText("Rated 4.4 out of 5. Based on 1,284 reviews from verified buyers.")).toBeTruthy();
  });

  it("opens the reviews from the rating line", async () => {
    await openProduct();
    expect(screen.queryByText("Based on 1,284 reviews from verified buyers.")).toBeNull();

    await press(screen.getByRole("link", { name: "Rated 4.4 out of 5, 1,284 reviews" }));

    expect(screen.getByRole("button", { name: "Reviews · 1,284" })).toBeExpanded();
    expect(screen.getByText("Based on 1,284 reviews from verified buyers.")).toBeOnTheScreen();
  });

  it("follows the breadcrumb into the Browse tab", async () => {
    await openProduct();

    await press(screen.getByRole("link", { name: "Audio" }));

    expect(screen).toHavePathname("/browse/electronics/audio");
    expect(screen.queryByTestId("screen-C3")).toBeNull();
  });

  it("shares the product's web page", async () => {
    const share = jest.spyOn(Share, "share").mockResolvedValue({ action: "sharedAction", activityType: undefined });
    await openProduct();

    await press(screen.getByRole("button", { name: "Share" }));

    const url = webPage("/products/1");
    expect(share).toHaveBeenCalledWith(
      Platform.OS === "ios"
        ? { title: "Studio Over-Ear Monitor, matte black", url }
        : { title: "Studio Over-Ear Monitor, matte black", message: url }
    );
  });

  it("hides the colour picker for a single colourway and warns about low stock", async () => {
    await openProduct("/products/3");

    expect(screen.getByRole("header", { name: "Open-Back Reference Headphone" })).toBeOnTheScreen();
    expect(screen.queryByText(/^Colour — /)).toBeNull();
    expect(screen.getByText("Only 3 left")).toBeOnTheScreen();
    expect(screen.getByLabelText("$459.00")).toBeOnTheScreen();
    expect(screen.queryByText(/^SAVE/)).toBeNull();
  });

  it("disables adding a sold-out product but keeps saving it", async () => {
    jest.spyOn(api, "getProduct").mockResolvedValue(monitor({ stock: 0 }));
    await openProduct();

    expect(screen.getByRole("button", { name: "Out of stock" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Save Studio Over-Ear Monitor, matte black" })).toBeEnabled();

    await press(screen.getByRole("button", { name: "Out of stock" }));

    expect(useCart.getState().lines).toEqual([]);
  });

  it("shows an archived product as no longer available, without the buy bar", async () => {
    jest.spyOn(api, "getProduct").mockResolvedValue(monitor({ status: "archived" }));
    await openProduct();

    expect(screen.getByRole("header", { name: "No longer available" })).toBeOnTheScreen();
    expect(
      screen.getByText("This product can't be ordered any more. Find something similar in Headphones.")
    ).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: /^Add to cart/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /^Save Studio/ })).toBeNull();
    expect(screen.queryByText(/^Colour — /)).toBeNull();
    expect(useToast.getState().offset).toBe(0);

    const links = screen.getAllByRole("link", { name: "Headphones" });
    const shelf = links[links.length - 1];
    if (!shelf) throw new Error("The shelf link is missing");
    await press(shelf);

    expect(screen).toHavePathname("/browse/electronics/audio/headphones");
  });

  it("shows the not-found state for an unknown product", async () => {
    await openProduct("/products/999");

    expect(screen.getByTestId("screen-C3")).toBeOnTheScreen();
    expect(screen.getByText("We couldn't find that page.")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Share" })).toBeNull();

    await press(screen.getByRole("button", { name: "Search products" }));

    expect(screen).toHavePathname("/search");
  });

  it("retries after a failed load", async () => {
    jest.spyOn(api, "getProduct").mockRejectedValueOnce(new AppError("unknown"));
    await openProduct("/products/2");

    expect(screen.getByText("Something went wrong. Please try again.")).toBeOnTheScreen();

    await press(screen.getByRole("button", { name: "Try again" }));
    await act(() => jest.advanceTimersByTimeAsync(100));

    expect(screen.getByRole("header", { name: "Everyday Wireless Earbuds, 2nd gen" })).toBeOnTheScreen();
  });
});
