import AsyncStorage from "@react-native-async-storage/async-storage";

import { commerceApi } from "@/data/commerce/api";
import { selectIsSaved, selectSavedCount, useSaved } from "@/store/saved";

beforeEach(async () => {
  jest.useFakeTimers({ now: new Date("2026-09-15T10:00:00.000Z") });
  await useSaved.persist.rehydrate();
  useSaved.setState({ items: [], accountEmail: undefined });
  await AsyncStorage.clear();
});

afterEach(() => {
  jest.useRealTimers();
});

describe("saved store", () => {
  it("toggles a product in and out, newest first", () => {
    const { toggle } = useSaved.getState();
    expect(toggle("1")).toBe("saved");
    jest.advanceTimersByTime(60_000);
    expect(toggle("15")).toBe("saved");

    expect(useSaved.getState().items).toEqual([
      { productId: "15", savedAt: "2026-09-15T10:01:00.000Z" },
      { productId: "1", savedAt: "2026-09-15T10:00:00.000Z" },
    ]);
    expect(useSaved.getState().has("1")).toBe(true);
    expect(selectIsSaved("15")(useSaved.getState())).toBe(true);
    expect(selectSavedCount(useSaved.getState())).toBe(2);

    expect(toggle("1")).toBe("removed");
    expect(useSaved.getState().has("1")).toBe(false);
  });

  it("saves a product once, keeping an item that is already saved", () => {
    useSaved.getState().save("1");
    jest.advanceTimersByTime(60_000);
    useSaved.getState().save("1");

    expect(useSaved.getState().items).toEqual([{ productId: "1", savedAt: "2026-09-15T10:00:00.000Z" }]);
  });

  it("removes an item and replaces the list with a de-duplicated, newest-first copy", () => {
    useSaved.getState().replaceAll([
      { productId: "2", savedAt: "2026-08-01T00:00:00.000Z" },
      { productId: "3", savedAt: "2026-09-01T00:00:00.000Z" },
      { productId: "2", savedAt: "2026-07-01T00:00:00.000Z" },
    ]);
    expect(useSaved.getState().items.map((item) => item.productId)).toEqual(["3", "2"]);
    useSaved.getState().remove("3");
    expect(useSaved.getState().items.map((item) => item.productId)).toEqual(["2"]);
  });

  it("writes changes through to the account list only while an account is linked", async () => {
    const write = jest.spyOn(commerceApi, "setAccountSaved");
    useSaved.getState().toggle("4");
    expect(write).not.toHaveBeenCalled();

    useSaved.getState().linkAccount("priya@example.com");
    useSaved.getState().toggle("5");
    expect(write).toHaveBeenLastCalledWith("priya@example.com", useSaved.getState().items);
    await expect(write.mock.results[0]?.value).resolves.toBeUndefined();
    expect(await commerceApi.getAccountSaved("priya@example.com")).toEqual(useSaved.getState().items);

    useSaved.getState().linkAccount(undefined);
    useSaved.getState().toggle("5");
    expect(write).toHaveBeenCalledTimes(1);
    write.mockRestore();
  });

  it("persists only the items and drops invalid ones on rehydrate", async () => {
    useSaved.getState().linkAccount("priya@example.com");
    useSaved.getState().toggle("7");
    const stored: unknown = JSON.parse((await AsyncStorage.getItem("nextshop.saved")) ?? "null");
    expect(stored).toEqual({ state: { items: [{ productId: "7", savedAt: "2026-09-15T10:00:00.000Z" }] }, version: 1 });

    await AsyncStorage.setItem(
      "nextshop.saved",
      JSON.stringify({ state: { items: [{ productId: "8", savedAt: "2026-09-01T00:00:00.000Z" }, { id: 9 }] } })
    );
    await useSaved.persist.rehydrate();
    expect(useSaved.getState().items).toEqual([{ productId: "8", savedAt: "2026-09-01T00:00:00.000Z" }]);
    expect(useSaved.getState().accountEmail).toBe("priya@example.com");
  });
});
