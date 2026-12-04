import { act, renderHook } from "@testing-library/react-native";

import { MAX_QTY } from "@/domain/cart";
import type { Product } from "@/domain/types";
import { CART_FULL, CART_LINE_LIMIT, useAddToCart } from "@/hooks/use-add-to-cart";
import { useCart } from "@/store/cart";
import { useToast } from "@/store/toast";

const monitor: Product = {
  id: "1",
  name: "Studio Over-Ear Monitor, matte black",
  brand: "Aurelis Audio",
  price: 248,
  compareAt: 299,
  rating: 4.4,
  reviews: 1284,
  path: ["electronics", "audio", "headphones"],
  colours: [
    { name: "Matte black", hex: "#171717" },
    { name: "Sand", hex: "#c9c5bd" },
  ],
  status: "active",
  stock: 12,
};

const cable: Product = { ...monitor, id: "15", name: "Braided USB-C Cable, 2 m", colours: [] };

beforeEach(async () => {
  await useCart.persist.rehydrate();
  useCart.setState({ lines: [] });
  useToast.getState().hide();
});

afterEach(() => {
  useToast.getState().hide();
});

describe("useAddToCart", () => {
  it("adds the first colourway by default and confirms with a toast", async () => {
    const { result } = await renderHook(() => useAddToCart());

    await act(() => result.current(monitor));

    expect(useCart.getState().lines).toEqual([{ productId: "1", colour: "Matte black", qty: 1 }]);
    expect(useToast.getState().current).toMatchObject({
      text: "Studio Over-Ear Monitor added to cart",
      actionLabel: "View cart",
      href: "/cart",
    });
  });

  it("uses the chosen colour and quantity, ignoring a colour the product doesn't come in", async () => {
    const { result } = await renderHook(() => useAddToCart());

    await act(() => result.current(monitor, { colour: "Sand", qty: 2 }));
    await act(() => result.current(monitor, { colour: "Neon" }));
    await act(() => result.current(cable));

    expect(useCart.getState().lines).toEqual([
      { productId: "1", colour: "Sand", qty: 2 },
      { productId: "1", colour: "Matte black", qty: 1 },
      { productId: "15", qty: 1 },
    ]);
    expect(useToast.getState().current?.text).toBe("Braided USB-C Cable added to cart");
  });

  it("explains when a line is at the maximum or the cart is full", async () => {
    const { result } = await renderHook(() => useAddToCart());

    await act(() => result.current(monitor, { qty: MAX_QTY }));
    await act(() => result.current(monitor));
    expect(useToast.getState().current?.text).toBe(CART_LINE_LIMIT);

    useCart.setState({ lines: Array.from({ length: 50 }, (_, index) => ({ productId: String(index + 100), qty: 1 })) });
    await act(() => result.current(cable));
    expect(useToast.getState().current?.text).toBe(CART_FULL);
  });

  it("refuses a product that can't be bought and says why", async () => {
    const { result } = await renderHook(() => useAddToCart());

    await act(() => result.current({ ...monitor, status: "archived" }));
    expect(useToast.getState().current?.text).toBe("This product is no longer available.");
    expect(useToast.getState().current?.href).toBeUndefined();

    await act(() => result.current({ ...cable, stock: 0 }));
    expect(useToast.getState().current?.text).toBe("Out of stock");
    expect(useCart.getState().lines).toEqual([]);
  });
});
