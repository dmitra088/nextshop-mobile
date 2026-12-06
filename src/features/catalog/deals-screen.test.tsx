import { router } from "expo-router";
import { fireEvent, screen, within } from "expo-router/testing-library";

import { MOCK_PRODUCTS } from "@/data/mock/catalog";
import { pluralize } from "@/lib/format";
import { goBack, renderApp, resetApp, routeTree, settle, visibleScreen } from "@/test/router";

const DEALS = MOCK_PRODUCTS.filter((product) => product.compareAt !== undefined);

const DEALS_ONLY = "(tabs){browse{index,deals}}";

async function openDeals(initialUrl = "/browse/deals") {
  const app = await renderApp({ initialUrl });
  await settle();
  return app;
}

async function press(element: Parameters<typeof fireEvent.press>[0]) {
  await fireEvent.press(element);
  await settle();
}

describe("deals listing", () => {
  beforeEach(resetApp);

  it("lists today's deals with the listing template and no chip row", async () => {
    await openDeals();

    expect(screen.getByTestId("screen-C2-deals")).toBeOnTheScreen();
    expect(screen.getByRole("header", { name: "Today's deals" })).toBeOnTheScreen();
    expect(screen.getByText(pluralize(DEALS.length, "product"))).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "All" })).toBeNull();
    expect(screen.getByRole("button", { name: "Filter" })).toBeOnTheScreen();
    expect(
      screen.getByRole("button", { name: /^Studio Over-Ear Monitor, matte black, Now \$248\.00, was \$299\.00/ })
    ).toBeOnTheScreen();
    expect(screen.getByTestId("product-grid").props.data).toHaveLength(DEALS.length);
  });

  it("keeps deals on and leaves the Deals and Type facets out of the filter sheet", async () => {
    await openDeals();

    await press(screen.getByRole("button", { name: "Filter" }));
    const sheet = within(screen.getByTestId("filter-sheet"));

    expect(sheet.queryByRole("checkbox", { name: "Deals only" })).toBeNull();
    expect(sheet.queryByText("Type")).toBeNull();

    await fireEvent.changeText(sheet.getByLabelText("Min price"), "$100");
    await press(sheet.getByRole("button", { name: "Apply" }));

    expect(screen).toHavePathname("/browse/deals");
    expect(screen).toHaveSearchParams({ filters: "min:100" });
    const cheapest = DEALS.filter((product) => product.price >= 100);
    expect(screen.getByText(pluralize(cheapest.length, "product"))).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Filter, 1 active" })).toBeOnTheScreen();
  });

  it("sorts deals through the sort sheet", async () => {
    await openDeals();

    await press(screen.getByRole("button", { name: "Sort, Most relevant" }));
    await press(within(screen.getByTestId("sort-sheet")).getByRole("radio", { name: "Price: high to low" }));

    expect(screen).toHaveSearchParams({ sort: "price-desc" });
    const first = screen.getByTestId("product-grid").props.data[0];
    expect(first).toMatchObject({ name: "14-inch Ultralight Laptop" });
  });

  it("filters and sorts in place, so one back press leaves the deals", async () => {
    const app = await openDeals();
    expect(routeTree(app)).toBe(DEALS_ONLY);

    await press(screen.getByRole("button", { name: "Filter" }));
    const sheet = within(screen.getByTestId("filter-sheet"));
    await fireEvent.changeText(sheet.getByLabelText("Min price"), "100");
    await press(sheet.getByRole("button", { name: "Apply" }));

    expect(routeTree(app)).toBe(DEALS_ONLY);

    await press(screen.getByRole("button", { name: "Sort, Most relevant" }));
    await press(within(screen.getByTestId("sort-sheet")).getByRole("radio", { name: "Price: high to low" }));

    expect(routeTree(app)).toBe(DEALS_ONLY);
    expect(screen).toHaveSearchParams({ filters: "min:100", sort: "price-desc" });
    const cheapest = DEALS.filter((product) => product.price >= 100);
    expect(screen.getByText(pluralize(cheapest.length, "product"))).toBeOnTheScreen();
    expect(screen.getByTestId("product-grid").props.data[0]).toMatchObject({ name: "14-inch Ultralight Laptop" });

    await goBack();

    expect(screen).toHavePathname("/browse");
    expect(visibleScreen("B2")).toBeOnTheScreen();
    expect(router.canGoBack()).toBe(false);
  });
});
