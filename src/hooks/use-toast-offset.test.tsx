import { renderHook } from "@testing-library/react-native";

import { useToastOffset } from "@/hooks/use-toast-offset";
import { useToast } from "@/store/toast";

jest.mock("expo-router", () => {
  const { useEffect } = jest.requireActual<typeof import("react")>("react");
  return { useFocusEffect: (effect: () => void | (() => void)) => useEffect(effect, [effect]) };
});

describe("useToastOffset", () => {
  it("lifts the toast while the screen is focused and resets it on blur", async () => {
    const { rerender, unmount } = await renderHook(({ offset }: { offset: number }) => useToastOffset(offset), {
      initialProps: { offset: 72 },
    });
    expect(useToast.getState().offset).toBe(72);

    await rerender({ offset: 96 });
    expect(useToast.getState().offset).toBe(96);

    await unmount();
    expect(useToast.getState().offset).toBe(0);
  });
});
