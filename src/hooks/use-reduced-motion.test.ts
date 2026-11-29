import { renderHook, waitFor } from "@testing-library/react-native";
import { AccessibilityInfo } from "react-native";

import { useReducedMotion } from "./use-reduced-motion";

describe("useReducedMotion", () => {
  it("reports the system Reduce Motion setting", async () => {
    jest.mocked(AccessibilityInfo.isReduceMotionEnabled).mockResolvedValueOnce(true);

    const { result } = await renderHook(() => useReducedMotion());

    await waitFor(() => expect(result.current).toBe(true));
  });

  it("stops listening when unmounted", async () => {
    const remove = jest.fn();
    jest.mocked(AccessibilityInfo.addEventListener).mockReturnValueOnce({ remove });

    const { unmount } = await renderHook(() => useReducedMotion());
    await unmount();

    expect(remove).toHaveBeenCalledTimes(1);
  });
});
