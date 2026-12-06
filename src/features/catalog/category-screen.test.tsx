import { router } from "expo-router";
import { act, fireEvent, screen, within } from "expo-router/testing-library";

import { api } from "@/data/api";
import type { Product } from "@/domain/types";
import { useCart } from "@/store/cart";
import { useSaved } from "@/store/saved";
import { useToast } from "@/store/toast";
import { goBack, renderApp, resetApp, routeTree, settle } from "@/test/router";

const EMPTY_PAGE = { items: [], total: 0, page: 1, pageCount: 1, typeCounts: {} };

const ONE_LISTING = "(tabs){browse{index,[...slug]}}";

const CHEAP_WELL_RATED_HEADPHONES = [
  "Sport Clip Earphone, sweatproof",
  "Everyday Wireless Earbuds, 2nd gen",
  "Compact On-Ear, four colourways",
  "Wired Studio Headphone, coiled cable",
  "Studio Over-Ear Monitor, matte black",
];

function latestScreen() {
  const screens = screen.getAllByTestId("screen-C2");
  const last = screens[screens.length - 1];
  if (!last) throw new Error("No category screen is mounted");
  return within(last);
}

const productNames = () =>
  latestScreen()
    .getByTestId("product-grid")
    .props.data.map((product: Product) => product.name);

async function openApp(initialUrl: string) {
  const app = await renderApp({ initialUrl });
  await settle();
  return app;
}

async function press(element: Parameters<typeof fireEvent.press>[0]) {
  await fireEvent.press(element);
  await settle();
}

describe("category listing", () => {
  beforeEach(resetApp);
  afterEach(() => jest.restoreAllMocks());

  it("shows the title, the product count and the next taxonomy level as chips", async () => {
    await openApp("/browse/electronics/audio");

    expect(screen.getByRole("header", { name: "Audio" })).toBeOnTheScreen();
    expect(screen.getByText("14 products")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "All" })).toBeSelected();
    for (const name of ["Headphones", "Speakers", "Turntables", "Amplifiers"]) {
      expect(screen.getByRole("button", { name })).not.toBeSelected();
    }
    expect(screen.getByRole("button", { name: "Filter" })).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Sort, Most relevant" })).toBeOnTheScreen();
    expect(screen.getByText("Studio Over-Ear Monitor, matte black")).toBeOnTheScreen();
  });

  it("serves departments and subcategories from the same template", async () => {
    await openApp("/browse/electronics");

    expect(screen.getByRole("header", { name: "Electronics" })).toBeOnTheScreen();
    expect(screen.getByText("26 products")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Audio" })).toBeOnTheScreen();

    await press(screen.getByRole("button", { name: "Audio" }));
    await press(latestScreen().getByRole("button", { name: "Headphones" }));

    expect(screen).toHavePathname("/browse/electronics/audio/headphones");
    const headphones = latestScreen();
    expect(headphones.getByRole("header", { name: "Headphones" })).toBeOnTheScreen();
    expect(headphones.getByText("8 products")).toBeOnTheScreen();
    expect(headphones.getByRole("button", { name: "Headphones" })).toBeSelected();
    expect(headphones.getByRole("button", { name: "All" })).not.toBeSelected();
  });

  it("picks subcategory chips in place, so one back press leaves the category", async () => {
    const app = await openApp("/browse/electronics/audio");

    await press(latestScreen().getByRole("button", { name: "Headphones" }));

    expect(screen).toHavePathname("/browse/electronics/audio/headphones");
    expect(routeTree(app)).toBe(ONE_LISTING);
    expect(latestScreen().getByRole("header", { name: "Headphones" })).toBeOnTheScreen();
    expect(latestScreen().getByText("8 products")).toBeOnTheScreen();
    expect(latestScreen().getByRole("button", { name: "Headphones" })).toBeSelected();

    await press(latestScreen().getByRole("button", { name: "Speakers" }));

    expect(screen).toHavePathname("/browse/electronics/audio/speakers");
    expect(routeTree(app)).toBe(ONE_LISTING);
    expect(latestScreen().getByRole("header", { name: "Speakers" })).toBeOnTheScreen();
    expect(latestScreen().getByText("3 products")).toBeOnTheScreen();

    await press(latestScreen().getByRole("button", { name: "All" }));

    expect(screen).toHavePathname("/browse/electronics/audio");
    expect(routeTree(app)).toBe(ONE_LISTING);
    expect(latestScreen().getByRole("header", { name: "Audio" })).toBeOnTheScreen();
    expect(latestScreen().getByRole("button", { name: "All" })).toBeSelected();

    await goBack();

    expect(screen).toHavePathname("/browse");
    expect(router.canGoBack()).toBe(false);
  });

  it("opens a category that has its own chips as a new screen and picks leaf categories in place", async () => {
    const app = await openApp("/browse/electronics");

    await press(latestScreen().getByRole("button", { name: "Cameras" }));

    expect(screen).toHavePathname("/browse/electronics/cameras");
    expect(routeTree(app)).toBe(ONE_LISTING);
    expect(latestScreen().getByRole("button", { name: "Cameras" })).toBeSelected();
    expect(latestScreen().getByText("2 products")).toBeOnTheScreen();

    await press(latestScreen().getByRole("button", { name: "Audio" }));

    expect(screen).toHavePathname("/browse/electronics/audio");
    expect(routeTree(app)).toBe("(tabs){browse{index,[...slug],[...slug]}}");

    await press(latestScreen().getByRole("button", { name: "Headphones" }));

    expect(routeTree(app)).toBe("(tabs){browse{index,[...slug],[...slug]}}");

    await goBack();

    expect(screen).toHavePathname("/browse/electronics/cameras");
    expect(latestScreen().getByRole("header", { name: "Cameras" })).toBeOnTheScreen();
  });

  it("keeps the sort and filters but drops the type facet when a chip changes the listing", async () => {
    const app = await openApp("/browse/electronics/audio?sort=price-asc&filters=rating:4,max:300,type:speakers");

    expect(latestScreen().getByRole("button", { name: "Filter, 3 active" })).toBeOnTheScreen();
    expect(productNames()).toEqual(["Smart Speaker Mini", "Portable Waterproof Speaker"]);

    await press(latestScreen().getByRole("button", { name: "Headphones" }));

    expect(screen).toHavePathname("/browse/electronics/audio/headphones");
    expect(screen).toHaveSearchParams(expect.objectContaining({ sort: "price-asc", filters: "rating:4,max:300" }));
    expect(routeTree(app)).toBe(ONE_LISTING);
    expect(latestScreen().getByRole("button", { name: "Filter, 2 active" })).toBeOnTheScreen();
    expect(latestScreen().getByRole("button", { name: "Sort, Price: low to high" })).toBeOnTheScreen();
    expect(productNames()).toEqual(CHEAP_WELL_RATED_HEADPHONES);
  });

  it.each([
    "/browse/electronics/audio/headphones?sort=price-asc&filters=rating:4,max:300",
    "/c/electronics/audio/headphones?sort=price-asc&filters=rating:4,max:300",
  ])("opens %s with its sort and filters", async (initialUrl) => {
    const app = await openApp(initialUrl);

    expect(screen).toHavePathname("/browse/electronics/audio/headphones");
    expect(screen).toHaveSearchParams(expect.objectContaining({ sort: "price-asc", filters: "rating:4,max:300" }));
    expect(routeTree(app)).toBe(ONE_LISTING);
    expect(latestScreen().getByRole("header", { name: "Headphones" })).toBeOnTheScreen();
    expect(latestScreen().getByText("5 products")).toBeOnTheScreen();
    expect(latestScreen().getByRole("button", { name: "Filter, 2 active" })).toBeOnTheScreen();
    expect(latestScreen().getByRole("button", { name: "Sort, Price: low to high" })).toBeOnTheScreen();
    expect(productNames()).toEqual(CHEAP_WELL_RATED_HEADPHONES);
  });

  it("changes the sort in place, so back leaves the listing", async () => {
    const app = await openApp("/browse/electronics/audio");

    await press(screen.getByRole("button", { name: "Sort, Most relevant" }));
    expect(screen.getByRole("radio", { name: "Most relevant" })).toBeChecked();
    await press(screen.getByRole("radio", { name: "Price: low to high" }));

    expect(screen).toHaveSearchParams(expect.objectContaining({ sort: "price-asc" }));
    expect(routeTree(app)).toBe(ONE_LISTING);
    expect(latestScreen().getByRole("button", { name: "Sort, Price: low to high" })).toBeOnTheScreen();
    expect(productNames()[0]).toBe("Smart Speaker Mini");

    await press(latestScreen().getByRole("button", { name: "Sort, Price: low to high" }));
    await press(screen.getByRole("radio", { name: "Most relevant" }));

    expect(app.getSearchParams().sort).toBeUndefined();
    expect(routeTree(app)).toBe(ONE_LISTING);
    expect(latestScreen().getByRole("button", { name: "Sort, Most relevant" })).toBeOnTheScreen();

    await goBack();

    expect(screen).toHavePathname("/browse");
    expect(router.canGoBack()).toBe(false);
  });

  it("applies the filter sheet in place", async () => {
    const app = await openApp("/browse/electronics/audio");

    await press(screen.getByRole("button", { name: "Filter" }));
    const sheet = within(screen.getByTestId("filter-sheet"));
    expect(sheet.getByRole("checkbox", { name: "Headphones, 8 products" })).not.toBeChecked();
    expect(sheet.getByRole("radio", { name: "Any rating" })).toBeChecked();

    await press(sheet.getByRole("checkbox", { name: "Headphones, 8 products" }));
    await press(sheet.getByRole("radio", { name: "4 stars & up" }));
    await fireEvent.changeText(sheet.getByLabelText("Max price"), "200");
    await press(sheet.getByRole("button", { name: "Apply" }));

    expect(screen).toHaveSearchParams(expect.objectContaining({ filters: "rating:4,max:200,type:headphones" }));
    expect(routeTree(app)).toBe(ONE_LISTING);
    const filtered = latestScreen();
    expect(filtered.getByRole("button", { name: "Filter, 3 active" })).toBeOnTheScreen();
    expect(filtered.getByText("4 products")).toBeOnTheScreen();
  });

  it("stays on the same listing when Apply changes nothing", async () => {
    const app = await openApp("/browse/electronics/audio?filters=type:headphones,type:speakers");

    await press(screen.getByRole("button", { name: "Filter, 2 active" }));
    await press(within(screen.getByTestId("filter-sheet")).getByRole("button", { name: "Apply" }));

    expect(routeTree(app)).toBe("(tabs){browse{index,[...slug]}}");

    await press(screen.getByRole("button", { name: "Filter, 2 active" }));
    const sheet = within(screen.getByTestId("filter-sheet"));
    await press(sheet.getByRole("checkbox", { name: /^Headphones, / }));
    await press(sheet.getByRole("checkbox", { name: /^Headphones, / }));
    await press(sheet.getByRole("button", { name: "Apply" }));

    expect(routeTree(app)).toBe("(tabs){browse{index,[...slug]}}");
    expect(screen).toHaveSearchParams(expect.objectContaining({ filters: "type:headphones,type:speakers" }));
  });

  it("offers Deals in the filter sheet and clears the draft", async () => {
    const app = await openApp("/browse/electronics?filters=deals,rating:4");

    expect(screen.getByRole("button", { name: "Filter, 2 active" })).toBeOnTheScreen();
    await press(screen.getByRole("button", { name: "Filter, 2 active" }));
    const sheet = within(screen.getByTestId("filter-sheet"));
    expect(sheet.queryByText("Type")).toBeNull();
    expect(sheet.getByRole("checkbox", { name: "Deals only" })).toBeChecked();

    await press(sheet.getByRole("button", { name: "Clear all" }));
    expect(sheet.getByRole("checkbox", { name: "Deals only" })).not.toBeChecked();
    await press(sheet.getByRole("button", { name: "Apply" }));

    expect(app.getSearchParams().filters).toBeUndefined();
    expect(latestScreen().getByRole("button", { name: "Filter" })).toBeOnTheScreen();
    expect(latestScreen().getByText("26 products")).toBeOnTheScreen();
  });

  it("toggles Saved from a card's heart with the spec toasts", async () => {
    await openApp("/browse/electronics/audio");

    await fireEvent.press(screen.getByRole("button", { name: "Save Studio Over-Ear Monitor, matte black" }));

    expect(useSaved.getState().items.map((item) => item.productId)).toEqual(["1"]);
    expect(useToast.getState().current).toMatchObject({ text: "Saved", actionLabel: "View saved", href: "/saved" });
    expect(within(screen.getByTestId("toast")).getByText("Saved")).toBeOnTheScreen();

    await fireEvent.press(
      screen.getByRole("button", { name: "Remove Studio Over-Ear Monitor, matte black from Saved" })
    );

    expect(useSaved.getState().items).toEqual([]);
    expect(useToast.getState().current).toMatchObject({ text: "Removed from Saved" });
    expect(screen.getByRole("button", { name: "Save Studio Over-Ear Monitor, matte black" })).toBeOnTheScreen();
  });

  it("opens a product from its card", async () => {
    await openApp("/browse/electronics/audio");

    await press(screen.getByRole("button", { name: /^Open-Back Reference Headphone/ }));

    expect(screen).toHavePathname("/products/3");
  });

  it("loads 12 products at a time as the list scrolls", async () => {
    await openApp("/browse/electronics");
    const listed = () => screen.getByTestId("product-grid").props.data;
    expect(listed()).toHaveLength(12);

    await fireEvent(screen.getByTestId("product-grid"), "endReached");
    await settle();

    expect(listed()).toHaveLength(24);

    await fireEvent(screen.getByTestId("product-grid"), "endReached");
    await settle();

    expect(listed()).toHaveLength(26);
    expect(screen.getByText("26 products")).toBeOnTheScreen();
  });

  it("says when nothing matches and clears the filters in place", async () => {
    const app = await openApp("/browse/electronics/audio?filters=rating:5");

    expect(screen.getByText("No products match these filters.")).toBeOnTheScreen();
    expect(
      screen.getByText(
        "Loosen the price range or clear a facet. Browsing is always available: every department is one click away."
      )
    ).toBeOnTheScreen();

    await press(screen.getByRole("button", { name: "Clear all filters" }));

    expect(screen).toHavePathname("/browse/electronics/audio");
    expect(app.getSearchParams().filters).toBeUndefined();
    expect(routeTree(app)).toBe(ONE_LISTING);
    expect(latestScreen().getByText("14 products")).toBeOnTheScreen();
  });

  it("shows the empty state without a clear button when no filter is on", async () => {
    const listProducts = api.listProducts;
    jest
      .spyOn(api, "listProducts")
      .mockImplementation((query, options) =>
        query.path?.[1] === "cameras" ? Promise.resolve(EMPTY_PAGE) : listProducts(query, options)
      );
    const app = await openApp("/browse/electronics/cameras");

    expect(screen.getByText("No products match these filters.")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Clear all filters" })).toBeNull();

    await press(screen.getByRole("button", { name: "Browse departments" }));

    expect(screen).toHavePathname("/browse");
    expect(routeTree(app)).toBe("(tabs){browse{index}}");
  });

  it("shows the not-found state for an unknown path", async () => {
    await openApp("/browse/electronics/no-such-category");

    expect(screen.getByTestId("screen-C2")).toBeOnTheScreen();
    expect(screen.getByText("We couldn't find that page.")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Filter" })).toBeNull();
  });

  it("opens Search and the Cart tab from the header", async () => {
    await openApp("/browse/electronics/audio");
    expect(screen.getByTestId("header-search")).toHaveAccessibleName("Search");

    await press(screen.getByTestId("header-search"));
    expect(screen).toHavePathname("/search");

    await goBack();
    await act(() => {
      useCart.getState().add("1", "Matte black", 2);
    });
    expect(screen.getByTestId("header-cart")).toHaveAccessibleName("Cart, 2 items");

    await press(screen.getByTestId("header-cart"));
    expect(screen).toHavePathname("/cart");
  });
});
