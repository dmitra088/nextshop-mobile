import { fireEvent, screen, within } from "expo-router/testing-library";

import { api } from "@/data/api";
import { AppError } from "@/data/errors";
import { goBack, navigate, renderApp, resetApp, settle, visibleScreen } from "@/test/router";

const DEPARTMENTS = [
  "Electronics",
  "Home",
  "Apparel",
  "Beauty",
  "Sports",
  "Grocery",
  "Toys",
  "Books",
  "Garden",
  "Pets",
  "Health",
  "Office",
];

const ELECTRONICS_ROWS = ["Shop all Electronics", "Audio", "Computers", "Phones", "Cameras", "Wearables", "Gaming"];

async function openBrowse(initialUrl = "/browse") {
  await renderApp({ initialUrl });
  await settle();
  return within(visibleScreen("B2"));
}

const paneRows = (browse: ReturnType<typeof within>) =>
  browse
    .getAllByRole("button")
    .map((row) => String(row.props.accessibilityLabel))
    .filter((label) => !DEPARTMENTS.includes(label) && label !== "Search products");

describe("BrowseScreen", () => {
  beforeEach(resetApp);
  afterEach(() => jest.restoreAllMocks());

  it("lists the twelve departments with the first one selected", async () => {
    const browse = await openBrowse();

    expect(browse.getByRole("header", { name: "Browse" })).toBeOnTheScreen();
    for (const name of DEPARTMENTS) expect(browse.getByRole("button", { name })).toBeOnTheScreen();
    expect(browse.getByRole("button", { name: "Electronics" })).toBeSelected();
    expect(browse.getByRole("button", { name: "Home" })).not.toBeSelected();
    expect(browse.getByRole("header", { name: "Electronics" })).toBeOnTheScreen();
    expect(paneRows(browse)).toEqual(ELECTRONICS_ROWS);
  });

  it("switches the department in place without navigating", async () => {
    const browse = await openBrowse();

    await fireEvent.press(browse.getByRole("button", { name: "Home" }));
    await settle();

    expect(screen).toHavePathname("/browse");
    expect(browse.getByRole("button", { name: "Home" })).toBeSelected();
    expect(browse.getByRole("button", { name: "Electronics" })).not.toBeSelected();
    expect(paneRows(browse)).toEqual(["Shop all Home", "Kitchen", "Furniture", "Bedding", "Lighting", "Storage"]);
  });

  it("preselects the department from the dept param", async () => {
    const browse = await openBrowse("/browse?dept=sports");

    expect(browse.getByRole("button", { name: "Sports" })).toBeSelected();
    expect(browse.getByRole("button", { name: "Shop all Sports" })).toBeOnTheScreen();
  });

  it("follows a new dept param while it stays open", async () => {
    await openBrowse("/browse?dept=sports");
    await fireEvent.press(within(visibleScreen("B2")).getByRole("button", { name: "Toys" }));
    await settle();

    await navigate("/browse?dept=beauty", "navigate");

    const browse = within(visibleScreen("B2"));
    expect(browse.getByRole("button", { name: "Beauty" })).toBeSelected();
    expect(browse.getByRole("button", { name: "Toys" })).not.toBeSelected();

    await navigate("/browse?dept=sports", "navigate");

    expect(within(visibleScreen("B2")).getByRole("button", { name: "Sports" })).toBeSelected();
  });

  it("falls back to the first department for an unknown dept", async () => {
    const browse = await openBrowse("/browse?dept=nope");

    expect(browse.getByRole("button", { name: "Electronics" })).toBeSelected();
  });

  it("opens the whole department and its categories", async () => {
    const browse = await openBrowse();

    await fireEvent.press(browse.getByRole("button", { name: "Shop all Electronics" }));
    await settle();
    expect(screen).toHavePathname("/browse/electronics");

    await goBack();
    expect(screen).toHavePathname("/browse");
    await fireEvent.press(within(visibleScreen("B2")).getByRole("button", { name: "Audio" }));
    await settle();
    expect(screen).toHavePathname("/browse/electronics/audio");
  });

  it("opens search from the search field", async () => {
    const browse = await openBrowse();

    await fireEvent.press(browse.getByRole("button", { name: "Search products" }));
    await settle();

    expect(screen).toHavePathname("/search");
  });

  it("offers a retry when the departments fail to load", async () => {
    jest.spyOn(api, "getDepartments").mockRejectedValueOnce(new AppError("unknown"));
    const browse = await openBrowse();

    expect(browse.getByText("Something went wrong. Please try again.")).toBeOnTheScreen();

    await fireEvent.press(browse.getByRole("button", { name: "Try again" }));
    await settle();

    expect(within(visibleScreen("B2")).getByRole("button", { name: "Electronics" })).toBeSelected();
  });
});
