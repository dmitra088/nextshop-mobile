import { TOAST_DURATION_MS, useToast } from "@/store/toast";

beforeEach(() => {
  jest.useFakeTimers();
  useToast.getState().hide();
  useToast.getState().setOffset(0);
});

afterEach(() => {
  jest.useRealTimers();
});

describe("toast store", () => {
  it("shows a toast and hides it after 2.8 seconds", () => {
    useToast
      .getState()
      .show({ text: "Studio Over-Ear Monitor added to cart", actionLabel: "View cart", href: "/cart" });
    expect(useToast.getState().current).toMatchObject({
      text: "Studio Over-Ear Monitor added to cart",
      actionLabel: "View cart",
      href: "/cart",
    });

    jest.advanceTimersByTime(TOAST_DURATION_MS - 1);
    expect(useToast.getState().current).toBeDefined();
    jest.advanceTimersByTime(1);
    expect(useToast.getState().current).toBeUndefined();
  });

  it("replaces an older toast and gives the newer one its full time", () => {
    const { show } = useToast.getState();
    show({ text: "Saved" });
    const first = useToast.getState().current?.id;
    jest.advanceTimersByTime(2000);
    show({ text: "Removed from Saved" });
    expect(useToast.getState().current?.id).not.toBe(first);

    jest.advanceTimersByTime(2000);
    expect(useToast.getState().current?.text).toBe("Removed from Saved");
    jest.advanceTimersByTime(TOAST_DURATION_MS - 2000);
    expect(useToast.getState().current).toBeUndefined();
  });

  it("hides on demand and keeps a non-negative offset", () => {
    useToast.getState().show({ text: "Saved" });
    useToast.getState().hide();
    expect(useToast.getState().current).toBeUndefined();

    useToast.getState().setOffset(76);
    expect(useToast.getState().offset).toBe(76);
    useToast.getState().setOffset(-5);
    expect(useToast.getState().offset).toBe(0);
  });
});
