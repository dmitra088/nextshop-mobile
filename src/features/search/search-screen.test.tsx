import { router } from "expo-router";
import { act, fireEvent, screen } from "expo-router/testing-library";

import { useRecent } from "@/store/recent";
import { goBack, navigate, renderApp, resetApp, routeTree, settle } from "@/test/router";

async function openSearch(initialUrl = "/search") {
  const app = await renderApp({ initialUrl });
  await settle();
  return app;
}

async function type(text: string) {
  await fireEvent.changeText(screen.getByLabelText("Search products"), text);
  await act(() => jest.advanceTimersByTimeAsync(250));
  await settle();
}

async function press(element: Parameters<typeof fireEvent.press>[0]) {
  await fireEvent.press(element);
  await settle();
}

describe("search", () => {
  beforeEach(resetApp);

  it("shows recent searches with Clear and popular products while the query is empty", async () => {
    useRecent.setState({ searches: ["lamp", "Kettle"] });
    await openSearch();

    expect(screen.getByTestId("screen-C1")).toBeOnTheScreen();
    expect(screen.getByLabelText("Search products")).toHaveDisplayValue("");
    expect(screen.getByRole("header", { name: "Recent" })).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "lamp" })).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Kettle" })).toBeOnTheScreen();
    expect(screen.getByRole("header", { name: "Popular" })).toBeOnTheScreen();
    expect(
      screen.getByRole("button", { name: "Everyday Wireless Earbuds, 2nd gen, Aurelis Audio · $89.00" })
    ).toBeOnTheScreen();

    await press(screen.getByRole("link", { name: "Clear recent searches" }));

    expect(useRecent.getState().searches).toEqual([]);
    expect(screen.queryByRole("header", { name: "Recent" })).toBeNull();
    expect(screen.getByRole("header", { name: "Popular" })).toBeOnTheScreen();
  });

  it("suggests categories and up to four products once typing pauses", async () => {
    await openSearch();

    await fireEvent.changeText(screen.getByLabelText("Search products"), "head");
    expect(screen.queryByRole("header", { name: "Categories" })).toBeNull();
    expect(screen.getByRole("button", { name: "See all results for “head”" })).toBeOnTheScreen();

    await act(() => jest.advanceTimersByTimeAsync(250));
    await settle();

    expect(screen.getByRole("header", { name: "Categories" })).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Headphones, in Electronics › Audio · 8 products" })).toBeOnTheScreen();
    expect(screen.getByText("in Electronics › Audio · 8 products")).toBeOnTheScreen();
    expect(screen.getByRole("header", { name: "Products" })).toBeOnTheScreen();
    expect(screen.getAllByRole("button", { name: /^.+, .+ · \$\d+\.\d\d$/ })).toHaveLength(4);
    expect(screen.getByRole("button", { name: "Open-Back Reference Headphone, Harlow · $459.00" })).toBeTruthy();
    expect(screen.getByText("Aurelis Audio · $248.00")).toBeOnTheScreen();
  });

  it("opens a suggested category inside the Browse tab", async () => {
    const app = await openSearch();
    await type("head");

    await press(screen.getByRole("button", { name: "Headphones, in Electronics › Audio · 8 products" }));

    expect(screen).toHavePathname("/browse/electronics/audio/headphones");
    expect(routeTree(app)).toBe("(tabs){index,browse{index,[...slug]}}");
  });

  it("opens a suggested product", async () => {
    await openSearch();
    await type("head");

    await press(screen.getByRole("button", { name: "Open-Back Reference Headphone, Harlow · $459.00" }));

    expect(screen).toHavePathname("/products/3");
  });

  it("shows all results in place and records the search", async () => {
    await openSearch();
    await type("head");

    await press(screen.getByRole("button", { name: "See all results for “head”" }));

    expect(screen).toHavePathname("/search");
    expect(screen.getByTestId("search-results")).toBeOnTheScreen();
    expect(screen.getByText("9 results")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: /^Open-Back Reference Headphone, \$459\.00, Rated/ })).toBeTruthy();
    expect(screen.queryByRole("header", { name: "Categories" })).toBeNull();
    expect(useRecent.getState().searches).toEqual(["head"]);
  });

  it("submits from the return key", async () => {
    await openSearch();
    await fireEvent.changeText(screen.getByLabelText("Search products"), "  lamp ");

    await fireEvent(screen.getByLabelText("Search products"), "submitEditing");
    await settle();

    expect(screen.getByLabelText("Search products")).toHaveDisplayValue("lamp");
    expect(screen.getByText("1 result")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: /^Ceramic Table Lamp/ })).toBeOnTheScreen();
    expect(useRecent.getState().searches).toEqual(["lamp"]);
  });

  it("runs a recent search again", async () => {
    useRecent.setState({ searches: ["lamp"] });
    await openSearch();

    await press(screen.getByRole("button", { name: "lamp" }));

    expect(screen.getByLabelText("Search products")).toHaveDisplayValue("lamp");
    expect(screen.getByText("1 result")).toBeOnTheScreen();
  });

  it("refines within the department most results share", async () => {
    await openSearch();
    await type("wireless");
    await fireEvent(screen.getByLabelText("Search products"), "submitEditing");
    await settle();

    expect(screen.getByText("3 results")).toBeOnTheScreen();
    const chip = screen.getByRole("button", { name: "Refine within Electronics" });
    expect(chip).not.toBeSelected();

    await press(chip);

    expect(screen.getByRole("button", { name: "Refine within Electronics" })).toBeSelected();
    expect(screen.getByText("2 results")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: /^Compact Wireless Printer/ })).toBeNull();
  });

  it("shows and refines results in place, so one back press leaves search", async () => {
    const app = await renderApp({ initialUrl: "/" });
    await navigate("/search");
    await type("wireless");
    await fireEvent(screen.getByLabelText("Search products"), "submitEditing");
    await settle();
    await press(screen.getByRole("button", { name: "Refine within Electronics" }));

    expect(screen.getByText("2 results")).toBeOnTheScreen();
    expect(routeTree(app)).toBe("(tabs){index},search");

    await goBack();

    expect(screen).toHavePathname("/");
    expect(router.canGoBack()).toBe(false);
  });

  it("leaves the refine chip out when the results don't lean on one department", async () => {
    await openSearch("/search?q=head");

    expect(screen.getByText("9 results")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: /^Refine within/ })).toBeNull();
  });

  it("pre-fills the q param, shows its results and records it", async () => {
    await openSearch("/search?q=lamp");

    expect(screen.getByLabelText("Search products")).toHaveDisplayValue("lamp");
    expect(screen.getByText("1 result")).toBeOnTheScreen();
    expect(useRecent.getState().searches).toEqual(["lamp"]);
  });

  it("says when nothing matched and offers the departments", async () => {
    await openSearch("/search?q=zzzz");

    expect(screen.getByRole("header", { name: "Nothing matched “zzzz”." })).toBeOnTheScreen();
    expect(screen.getByText("Check the spelling, try a more general term, or browse a department.")).toBeTruthy();

    await press(screen.getByRole("button", { name: "Browse departments" }));

    expect(screen).toHavePathname("/browse");
  });

  it("goes back to the empty state when the field is cleared", async () => {
    await openSearch("/search?q=lamp");

    await press(screen.getByRole("button", { name: "Clear search" }));

    expect(screen.getByLabelText("Search products")).toHaveDisplayValue("");
    expect(screen.getByRole("header", { name: "Popular" })).toBeOnTheScreen();
  });

  it("cancels back to where search was opened", async () => {
    await renderApp({ initialUrl: "/" });
    await navigate("/search");

    await press(screen.getByRole("button", { name: "Cancel" }));

    expect(screen).toHavePathname("/");
  });
});
