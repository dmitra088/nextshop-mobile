import AsyncStorage from "@react-native-async-storage/async-storage";

import { useSettings } from "@/store/settings";

beforeEach(async () => {
  await useSettings.persist.rehydrate();
  useSettings.setState({ appearance: "system" });
  await AsyncStorage.clear();
});

describe("settings store", () => {
  it("defaults to the system appearance and remembers an override", async () => {
    expect(useSettings.getState().appearance).toBe("system");
    useSettings.getState().setAppearance("dark");
    expect(useSettings.getState().appearance).toBe("dark");
    const stored: unknown = JSON.parse((await AsyncStorage.getItem("nextshop.settings")) ?? "null");
    expect(stored).toEqual({ state: { appearance: "dark" }, version: 1 });
  });

  it("falls back to system for an unknown stored appearance", async () => {
    useSettings.setState({ appearance: "light" });
    await AsyncStorage.setItem("nextshop.settings", JSON.stringify({ state: { appearance: "sepia" }, version: 1 }));
    await useSettings.persist.rehydrate();
    expect(useSettings.getState().appearance).toBe("system");
  });
});
