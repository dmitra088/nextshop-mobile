import { act, renderHook } from "@testing-library/react-native";

import { useDebouncedValue } from "@/hooks/use-debounced-value";

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe("useDebouncedValue", () => {
  it("settles on the latest value once it stops changing for 200 ms", async () => {
    const { result, rerender } = await renderHook(({ value }: { value: string }) => useDebouncedValue(value), {
      initialProps: { value: "h" },
    });

    await rerender({ value: "he" });
    await act(() => jest.advanceTimersByTime(150));
    await rerender({ value: "head" });
    await act(() => jest.advanceTimersByTime(150));
    expect(result.current).toBe("h");

    await act(() => jest.advanceTimersByTime(50));
    expect(result.current).toBe("head");
  });

  it("takes a custom delay", async () => {
    const { result, rerender } = await renderHook(({ value }: { value: number }) => useDebouncedValue(value, 500), {
      initialProps: { value: 1 },
    });
    await rerender({ value: 2 });
    await act(() => jest.advanceTimersByTime(499));
    expect(result.current).toBe(1);
    await act(() => jest.advanceTimersByTime(1));
    expect(result.current).toBe(2);
  });
});
