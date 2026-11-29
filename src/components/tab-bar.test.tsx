import { fireEvent, screen } from "@testing-library/react-native";
import type { BottomTabEmitter } from "expo-router/js-tabs";

import { renderWithTheme } from "@/test/render";

import { TabBar } from "./tab-bar";

const ROUTES = ["index", "browse", "saved", "cart", "account"].map((name) => ({ key: `${name}-key`, name }));

type Setup = { index?: number; badges?: Record<string, number>; prevented?: boolean };

async function renderTabBar({ index = 0, badges = {}, prevented = false }: Setup = {}) {
  const emit = jest.fn();
  emit.mockImplementation(() => ({ defaultPrevented: prevented, preventDefault: jest.fn() }));
  const emitter: BottomTabEmitter = { emit };
  const navigateToTab = jest.fn();
  await renderWithTheme(
    <TabBar
      state={{ index, routes: ROUTES }}
      descriptors={{}}
      emitter={emitter}
      navigateToTab={navigateToTab}
      insets={{ top: 0, right: 0, bottom: 34, left: 0 }}
      badges={badges}
    />
  );
  return { emit, navigateToTab };
}

describe("TabBar", () => {
  it("renders the five tabs with the focused one selected", async () => {
    await renderTabBar({ index: 3 });

    const labels = screen.getAllByRole("tab").map((tab) => tab.props.accessibilityLabel);
    expect(labels).toEqual(["Home", "Browse", "Saved", "Cart", "Account"]);
    expect(screen.getByRole("tab", { name: "Cart" })).toBeSelected();
    expect(screen.getByRole("tab", { name: "Home" })).not.toBeSelected();
  });

  it("reads badge counts in the tab label and hides empty badges", async () => {
    await renderTabBar({ badges: { cart: 2, saved: 0 } });

    expect(screen.getByRole("tab", { name: "Cart, 2 items" })).toBeOnTheScreen();
    expect(screen.getByRole("tab", { name: "Saved" })).toBeOnTheScreen();
    expect(screen.queryByRole("tab", { name: /^Saved, / })).toBeNull();
    expect(screen.getByText("2", { includeHiddenElements: true })).toBeOnTheScreen();
    expect(screen.queryByText("0", { includeHiddenElements: true })).toBeNull();
  });

  it("reads a single item without a plural", async () => {
    await renderTabBar({ badges: { saved: 1 } });

    expect(screen.getByRole("tab", { name: "Saved, 1 item" })).toBeOnTheScreen();
  });

  it("emits tabPress and navigates to an unfocused tab", async () => {
    const { emit, navigateToTab } = await renderTabBar({ index: 0 });

    await fireEvent.press(screen.getByRole("tab", { name: "Browse" }));

    expect(emit).toHaveBeenCalledWith({ type: "tabPress", target: "browse-key", canPreventDefault: true });
    expect(navigateToTab).toHaveBeenCalledWith("browse-key");
  });

  it("emits tabPress without navigating when the tab is already focused", async () => {
    const { emit, navigateToTab } = await renderTabBar({ index: 1 });

    await fireEvent.press(screen.getByRole("tab", { name: "Browse" }));

    expect(emit).toHaveBeenCalledWith({ type: "tabPress", target: "browse-key", canPreventDefault: true });
    expect(navigateToTab).not.toHaveBeenCalled();
  });

  it("does not navigate when a listener prevents the press", async () => {
    const { navigateToTab } = await renderTabBar({ index: 0, prevented: true });

    await fireEvent.press(screen.getByRole("tab", { name: "Account" }));

    expect(navigateToTab).not.toHaveBeenCalled();
  });

  it("emits tabLongPress", async () => {
    const { emit } = await renderTabBar();

    await fireEvent(screen.getByRole("tab", { name: "Saved" }), "longPress");

    expect(emit).toHaveBeenCalledWith({ type: "tabLongPress", target: "saved-key" });
  });
});
