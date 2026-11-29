import { act, renderHook } from "@testing-library/react-native";

import { useToggleSaved } from "@/hooks/use-toggle-saved";
import { useSaved } from "@/store/saved";
import { useToast } from "@/store/toast";

beforeEach(async () => {
  await useSaved.persist.rehydrate();
  useSaved.setState({ items: [], accountEmail: undefined });
  useToast.getState().hide();
});

afterEach(() => {
  useToast.getState().hide();
});

describe("useToggleSaved", () => {
  it("saves with a toast that links to Saved, then removes", async () => {
    const { result } = await renderHook(() => useToggleSaved());
    expect(result.current.isSaved("1")).toBe(false);

    await act(() => result.current.toggle({ id: "1" }));
    expect(result.current.isSaved("1")).toBe(true);
    expect(useToast.getState().current).toMatchObject({ text: "Saved", actionLabel: "View saved", href: "/saved" });

    await act(() => result.current.toggle({ id: "1" }));
    expect(result.current.isSaved("1")).toBe(false);
    expect(useToast.getState().current).toMatchObject({ text: "Removed from Saved" });
    expect(useToast.getState().current?.actionLabel).toBeUndefined();
  });
});
