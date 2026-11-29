import AsyncStorage from "@react-native-async-storage/async-storage";
import { act, renderHook } from "@testing-library/react-native";

import { useCart } from "@/store/cart";
import { storesHydrated, useStoresHydrated } from "@/store/hydration";
import { useSettings } from "@/store/settings";

describe("store hydration", () => {
  it("reports true once every persisted store has rehydrated", async () => {
    await storesHydrated();
    const { result } = await renderHook(() => useStoresHydrated());
    expect(result.current).toBe(true);
  });

  it("waits for a store that is still rehydrating", async () => {
    await storesHydrated();
    let release: (value: string | null) => void = () => undefined;
    jest.mocked(AsyncStorage.getItem).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          release = resolve;
        })
    );
    const rehydrating = useSettings.persist.rehydrate();
    const { result } = await renderHook(() => useStoresHydrated());
    expect(result.current).toBe(false);

    await act(async () => {
      release(JSON.stringify({ state: { appearance: "dark" }, version: 1 }));
      await rehydrating;
    });
    expect(result.current).toBe(true);
    expect(useSettings.getState().appearance).toBe("dark");
  });

  it("still finishes when a stored value is unreadable", async () => {
    jest.mocked(AsyncStorage.getItem).mockRejectedValueOnce(new Error("disk unavailable"));
    await useCart.persist.rehydrate();
    await expect(storesHydrated()).resolves.toBeUndefined();
    expect(useCart.persist.hasHydrated()).toBe(true);
  });
});
