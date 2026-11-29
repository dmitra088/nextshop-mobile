import AsyncStorage from "@react-native-async-storage/async-storage";

import { MAX_CART_LINES, MAX_QTY } from "@/domain/cart";
import { selectCartCount, useCart } from "@/store/cart";

const storedCart = async (): Promise<unknown> => JSON.parse((await AsyncStorage.getItem("nextshop.cart")) ?? "null");

beforeEach(async () => {
  await useCart.persist.rehydrate();
  useCart.setState({ lines: [] });
  await AsyncStorage.clear();
});

describe("cart store", () => {
  it("merges the same product and colour and keeps colours apart", () => {
    const { add } = useCart.getState();
    expect(add("1", "Matte black")).toBe("added");
    expect(add("1", "Matte black", 2)).toBe("added");
    expect(add("1", "Sand")).toBe("added");
    expect(add("15")).toBe("added");

    expect(useCart.getState().lines).toEqual([
      { productId: "1", colour: "Matte black", qty: 3 },
      { productId: "1", colour: "Sand", qty: 1 },
      { productId: "15", qty: 1 },
    ]);
    expect(selectCartCount(useCart.getState())).toBe(5);
  });

  it("clamps quantities to the maximum and reports a line that cannot grow", () => {
    const { add, setQty } = useCart.getState();
    add("6", "Slate", 8);
    add("6", "Slate", 8);
    expect(useCart.getState().lines).toEqual([{ productId: "6", colour: "Slate", qty: MAX_QTY }]);
    expect(add("6", "Slate")).toBe("limit");

    setQty("6", "Slate", 0);
    expect(useCart.getState().lines[0]?.qty).toBe(1);
    setQty("6", "Slate", 42);
    expect(useCart.getState().lines[0]?.qty).toBe(MAX_QTY);
  });

  it("caps the cart at the maximum number of lines", () => {
    const { add } = useCart.getState();
    for (let id = 1; id <= MAX_CART_LINES; id += 1) add(String(id));
    expect(add("99")).toBe("full");
    expect(useCart.getState().lines).toHaveLength(MAX_CART_LINES);
    expect(add("1")).toBe("added");
  });

  it("removes one line and clears the rest", () => {
    const { add, remove, clear } = useCart.getState();
    add("1", "Matte black");
    add("1", "Sand");
    remove("1", "Sand");
    expect(useCart.getState().lines).toEqual([{ productId: "1", colour: "Matte black", qty: 1 }]);
    clear();
    expect(useCart.getState().lines).toEqual([]);
  });

  it("persists the lines under a versioned key", async () => {
    useCart.getState().add("2", undefined, 2);
    expect(await storedCart()).toEqual({ state: { lines: [{ productId: "2", qty: 2 }] }, version: 1 });
  });

  it("drops malformed lines when it rehydrates", async () => {
    await AsyncStorage.setItem(
      "nextshop.cart",
      JSON.stringify({
        state: {
          lines: [{ productId: "3", qty: 4 }, { productId: "x", qty: 1 }, { qty: 2 }, { productId: "5", qty: 25 }],
        },
        version: 1,
      })
    );
    await useCart.persist.rehydrate();
    expect(useCart.getState().lines).toEqual([
      { productId: "3", qty: 4 },
      { productId: "5", qty: MAX_QTY },
    ]);
  });

  it("finishes hydrating with an empty cart when storage holds junk", async () => {
    await AsyncStorage.setItem("nextshop.cart", "{not json");
    await useCart.persist.rehydrate();
    expect(useCart.persist.hasHydrated()).toBe(true);
    expect(useCart.getState().lines).toEqual([]);
  });
});
