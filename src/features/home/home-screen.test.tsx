import { fireEvent, screen, within } from "expo-router/testing-library";

import { api } from "@/data/api";
import { AppError } from "@/data/errors";
import type { Department } from "@/domain/types";
import { useRecent } from "@/store/recent";
import { useSaved } from "@/store/saved";
import { useToast } from "@/store/toast";
import { renderApp, resetApp, settle, visibleScreen } from "@/test/router";

const FEATURED = ["Electronics", "Home", "Apparel", "Beauty", "Sports", "Grocery"];

async function openHome() {
  await renderApp({ initialUrl: "/" });
  await settle();
  return visibleScreen("B1");
}

describe("HomeScreen", () => {
  beforeEach(resetApp);
  afterEach(() => jest.restoreAllMocks());

  it("shows the wordmark, the hero and the six featured departments", async () => {
    const home = within(await openHome());

    expect(home.getByText("NextShop")).toBeOnTheScreen();
    expect(home.getByRole("header", { name: "Autumn edit" })).toBeOnTheScreen();
    expect(home.getByText("New season. Free 30-day returns on everything.")).toBeOnTheScreen();
    expect(home.getByText("SEASONAL HERO", { includeHiddenElements: true })).toBeOnTheScreen();
    expect(home.getByRole("header", { name: "Shop by department" })).toBeOnTheScreen();

    const departments = within(screen.getByTestId("home-departments"));
    expect(departments.getAllByRole("button").map((tile) => tile.props.accessibilityLabel)).toEqual(FEATURED);
  });

  it("shows today's deals as cards with their discount", async () => {
    await openHome();

    const deals = within(screen.getByTestId("home-deals"));
    expect(deals.getByRole("header", { name: "Today's deals" })).toBeOnTheScreen();
    expect(
      deals.getByRole("button", { name: "Studio Over-Ear Monitor, matte black, Now $248.00, was $299.00" })
    ).toBeOnTheScreen();
    expect(deals.getByRole("button", { name: "Bookshelf Speaker Pair, Now $389.00, was $449.00" })).toBeOnTheScreen();
    expect(deals.getByText("−17%")).toBeOnTheScreen();
  });

  it.each([
    ["button", "Search products", "/search"],
    ["button", "Shop today's deals", "/browse/deals"],
    ["link", "See all departments", "/browse"],
    ["link", "See all deals", "/browse/deals"],
  ] as const)("opens the %s %s", async (role, name, pathname) => {
    await openHome();

    await fireEvent.press(screen.getByRole(role, { name }));
    await settle();

    expect(screen).toHavePathname(pathname);
  });

  it("opens Browse with the tapped department selected", async () => {
    await openHome();

    await fireEvent.press(within(screen.getByTestId("home-departments")).getByRole("button", { name: "Sports" }));
    await settle();

    expect(screen).toHavePathname("/browse");
    expect(screen).toHaveSearchParams({ dept: "sports" });
    expect(within(visibleScreen("B2")).getByRole("button", { name: "Sports" })).toBeSelected();
  });

  it("opens a deal's product page", async () => {
    await openHome();

    await fireEvent.press(
      screen.getByRole("button", { name: "Studio Over-Ear Monitor, matte black, Now $248.00, was $299.00" })
    );
    await settle();

    expect(screen).toHavePathname("/products/1");
  });

  it("saves a deal from its heart with a toast", async () => {
    await openHome();

    await fireEvent.press(
      within(screen.getByTestId("home-deals")).getByRole("button", {
        name: "Save Studio Over-Ear Monitor, matte black",
      })
    );

    expect(useSaved.getState().items.map((item) => item.productId)).toEqual(["1"]);
    expect(useToast.getState().current).toMatchObject({ text: "Saved", actionLabel: "View saved", href: "/saved" });
    expect(
      within(screen.getByTestId("home-deals")).getByRole("button", {
        name: "Remove Studio Over-Ear Monitor, matte black from Saved",
      })
    ).toBeOnTheScreen();
  });

  it("lists the eight most reviewed products under Popular right now", async () => {
    const { items } = await api.listProducts({ sort: "reviews", pageSize: 8 });
    await openHome();

    const popular = within(screen.getByTestId("home-popular"));
    expect(popular.getByRole("header", { name: "Popular right now" })).toBeOnTheScreen();
    expect(popular.getAllByRole("button", { name: /, Rated / })).toHaveLength(8);
    for (const product of items) expect(popular.getByText(product.name)).toBeOnTheScreen();
  });

  it("hides Recently viewed until a product has been viewed", async () => {
    await openHome();

    expect(screen.queryByTestId("home-recent")).toBeNull();
    expect(screen.queryByText("Recently viewed")).toBeNull();
  });

  it("shows recently viewed products, newest first", async () => {
    useRecent.setState({ viewed: ["15", "2"] });
    await openHome();

    const recent = within(screen.getByTestId("home-recent"));
    expect(recent.getByRole("header", { name: "Recently viewed" })).toBeOnTheScreen();
    expect(
      recent
        .getAllByRole("button")
        .map((card) => String(card.props.accessibilityLabel))
        .filter((label) => !label.startsWith("Save "))
    ).toEqual(["Braided USB-C Cable, 2 m, $18.00", "Everyday Wireless Earbuds, 2nd gen, $89.00"]);
  });

  it("shows a retry when today's deals fail to load", async () => {
    const listProducts = api.listProducts;
    let failDeals = true;
    jest
      .spyOn(api, "listProducts")
      .mockImplementation((query, options) =>
        query.deals && failDeals ? Promise.reject(new AppError("unknown")) : listProducts(query, options)
      );
    await openHome();

    const deals = within(screen.getByTestId("home-deals"));
    expect(deals.getByText("Something went wrong. Please try again.")).toBeOnTheScreen();

    failDeals = false;
    await fireEvent.press(deals.getByRole("button", { name: "Try again" }));
    await settle();

    expect(
      within(screen.getByTestId("home-deals")).getByRole("button", {
        name: "Bookshelf Speaker Pair, Now $389.00, was $449.00",
      })
    ).toBeOnTheScreen();
  });

  it("keeps the departments layout while they load", async () => {
    jest.spyOn(api, "getDepartments").mockReturnValue(new Promise<Department[]>(() => undefined));
    await openHome();

    expect(within(screen.getByTestId("home-departments")).getByLabelText("Loading")).toBeOnTheScreen();
    expect(within(screen.getByTestId("home-departments")).queryByRole("button")).toBeNull();
  });
});
