import AsyncStorage from "@react-native-async-storage/async-storage";

import { MAX_RECENT_SEARCHES, MAX_RECENT_VIEWED, useRecent } from "@/store/recent";

beforeEach(async () => {
  await useRecent.persist.rehydrate();
  useRecent.setState({ searches: [], viewed: [] });
  await AsyncStorage.clear();
});

describe("recent store", () => {
  it("keeps searches newest first without case-insensitive repeats", () => {
    const { addSearch } = useRecent.getState();
    addSearch("headphones");
    addSearch("  usb-c cable ");
    addSearch("Headphones");
    addSearch("   ");
    expect(useRecent.getState().searches).toEqual(["Headphones", "usb-c cable"]);
  });

  it("keeps the last eight searches and clears them", () => {
    const { addSearch, clearSearches } = useRecent.getState();
    for (let i = 1; i <= 10; i += 1) addSearch(`query ${i}`);
    expect(useRecent.getState().searches).toHaveLength(MAX_RECENT_SEARCHES);
    expect(useRecent.getState().searches[0]).toBe("query 10");
    expect(useRecent.getState().searches.at(-1)).toBe("query 3");
    clearSearches();
    expect(useRecent.getState().searches).toEqual([]);
  });

  it("keeps the last twelve viewed products, newest first, without repeats", () => {
    const { addViewed } = useRecent.getState();
    for (let id = 1; id <= 14; id += 1) addViewed(String(id));
    addViewed("5");
    addViewed("not-an-id");
    const { viewed } = useRecent.getState();
    expect(viewed).toHaveLength(MAX_RECENT_VIEWED);
    expect(viewed.slice(0, 3)).toEqual(["5", "14", "13"]);
    expect(viewed).not.toContain("1");
  });

  it("validates what it rehydrates", async () => {
    await AsyncStorage.setItem(
      "nextshop.recent",
      JSON.stringify({ state: { searches: ["lamp", 4, "LAMP", "desk"], viewed: ["3", "x", "3", "9"] }, version: 1 })
    );
    await useRecent.persist.rehydrate();
    expect(useRecent.getState().searches).toEqual(["lamp", "desk"]);
    expect(useRecent.getState().viewed).toEqual(["3", "9"]);
  });
});
