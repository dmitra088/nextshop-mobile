import AsyncStorage from "@react-native-async-storage/async-storage";

import { commerceApi } from "@/data/commerce/api";
import type { PlaceOrderInput } from "@/data/commerce/source";
import { DEMO_ADDRESS, SEED_EMAIL } from "@/data/mock/orders";
import { eligibleReturnItems, RETURN_REASON_ERROR, type ReturnReason } from "@/domain/orders";
import type { Address, OrderItem } from "@/domain/types";

const SHOPPER = "sam.lee@example.com";

const basket: OrderItem[] = [
  { productId: "1", name: "Studio Over-Ear Monitor, matte black", colour: "Matte black", qty: 1, price: 248 },
  { productId: "15", name: "Braided USB-C Cable, 2 m", qty: 1, price: 18 },
];

const office: Address = {
  name: "Sam Lee",
  line1: "12 MG Road",
  city: "Pune",
  postcode: "411001",
  phone: "+91 90000 00000",
};

const NOW = new Date(2026, 8, 15, 9, 30);

const place = (overrides: Partial<PlaceOrderInput> = {}) =>
  commerceApi.placeOrder({
    email: SHOPPER,
    items: basket,
    address: DEMO_ADDRESS,
    payment: { method: "card", last4: "4242" },
    ...overrides,
  });

beforeEach(async () => {
  jest.useFakeTimers({ now: NOW });
  await AsyncStorage.clear();
});

afterEach(() => {
  jest.useRealTimers();
});

describe("orders", () => {
  it("shows the seed history to every shopper, re-addressed to them, newest first", async () => {
    const orders = await commerceApi.listOrders(SHOPPER);
    expect(orders.map((order) => order.id)).toEqual(["1001", "0994"]);
    expect(orders.every((order) => order.email === SHOPPER)).toBe(true);
    expect(orders[0]).toMatchObject({ status: "delivered", subtotal: 266, tax: 21.28, total: 287.28 });
    expect(orders[0]?.items.map((item) => item.name)).toEqual([
      "Studio Over-Ear Monitor, matte black",
      "Braided USB-C Cable, 2 m",
    ]);
    expect(orders[1]).toMatchObject({ status: "in-transit", total: 69.12, payment: "UPI", shipTo: DEMO_ADDRESS });
    expect(orders[1]?.items).toEqual([
      { productId: "6", name: "Sport Clip Earphone, sweatproof", colour: "Slate", qty: 1, price: 64 },
    ]);
    expect(await commerceApi.listOrders(" ")).toEqual([]);
  });

  it("hands out copies so callers can't change the history", async () => {
    const [first] = await commerceApi.listOrders(SHOPPER);
    first?.items.splice(0, 1);
    const [again] = await commerceApi.listOrders(SHOPPER);
    expect(again?.items).toHaveLength(2);
  });

  it("finds one order by its number, with or without the #", async () => {
    expect((await commerceApi.getOrder(SHOPPER, "#0994"))?.id).toBe("0994");
    expect((await commerceApi.getOrder(SHOPPER, " 1001 "))?.id).toBe("1001");
    expect(await commerceApi.getOrder(SHOPPER, "1234")).toBeNull();
  });
});

describe("trackOrder", () => {
  it("matches the seed orders only with the demo email, ignoring case and the #", async () => {
    const found = await commerceApi.trackOrder("#0994", " PRIYA@Example.com ");
    expect(found).toMatchObject({ id: "0994", email: SEED_EMAIL, status: "in-transit", placedAt: "2026-08-24" });
    expect(await commerceApi.trackOrder("0994", SHOPPER)).toBeNull();
    expect(await commerceApi.trackOrder("", SEED_EMAIL)).toBeNull();
    expect(await commerceApi.trackOrder("0994", "")).toBeNull();
    expect(await commerceApi.trackOrder("994", SEED_EMAIL)).toBeNull();
  });

  it("matches a placed order with the email it was placed with", async () => {
    const order = await place();
    expect((await commerceApi.trackOrder(`#${order.id}`, "Sam.Lee@Example.com"))?.id).toBe("1002");
    expect(await commerceApi.trackOrder(order.id, SEED_EMAIL)).toBeNull();
  });
});

describe("placeOrder", () => {
  it("numbers orders after the seeds and every placed order, whoever placed it", async () => {
    expect((await place()).id).toBe("1002");
    expect((await place({ email: "other@example.com" })).id).toBe("1003");
    expect((await commerceApi.listOrders(SHOPPER)).map((order) => order.id)).toEqual(["1002", "1001", "0994"]);
    expect((await commerceApi.listOrders("other@example.com")).map((order) => order.id)).toEqual([
      "1003",
      "1001",
      "0994",
    ]);
  });

  it("prices, dates and describes the order", async () => {
    expect(await place()).toEqual({
      id: "1002",
      email: SHOPPER,
      placedAt: "2026-09-15",
      status: "processing",
      deliveryDate: "2026-09-20",
      items: basket,
      subtotal: 266,
      tax: 21.28,
      total: 287.28,
      payment: "Card ending 4242",
      shipTo: DEMO_ADDRESS,
    });
    expect((await place({ payment: { method: "upi" } })).payment).toBe("UPI");
  });

  it("dates the order on the phone's own calendar day, at either end of it", async () => {
    for (const [hour, minute] of [
      [0, 5],
      [23, 55],
    ] as const) {
      jest.setSystemTime(new Date(2026, 8, 15, hour, minute));
      expect(await place()).toMatchObject({ placedAt: "2026-09-15", deliveryDate: "2026-09-20" });
    }
  });

  it("keeps only the payment summary", async () => {
    const entered = { method: "card", last4: "4242", number: "4242424242424242", cvc: "123" } as const;
    await place({ payment: entered });
    const stored = (await AsyncStorage.getItem("nextshop.commerce.orders")) ?? "";
    expect(stored).toContain("Card ending 4242");
    expect(stored).not.toContain("4242424242424242");
    expect(stored).not.toContain("cvc");
  });

  it("rejects an order with no items, an incomplete address or a bad quantity", async () => {
    await expect(place({ items: [] })).rejects.toMatchObject({ kind: "validation" });
    await expect(place({ address: { ...DEMO_ADDRESS, city: "" } })).rejects.toMatchObject({ kind: "validation" });
    await expect(place({ items: [{ productId: "1", name: "Monitor", qty: 0, price: 248 }] })).rejects.toMatchObject({
      kind: "validation",
    });
    expect((await place()).id).toBe("1002");
  });

  it("recovers from unreadable storage", async () => {
    await AsyncStorage.setItem("nextshop.commerce.orders", "{not json");
    expect((await commerceApi.listOrders(SHOPPER)).map((order) => order.id)).toEqual(["1001", "0994"]);
    expect((await place()).id).toBe("1002");
  });
});

describe("returns", () => {
  const changedMind = { email: SHOPPER, orderId: "1001", reason: "Changed my mind", refund: "original" } as const;

  it("requests a return for a delivered item once and stops offering it", async () => {
    const request = await commerceApi.requestReturn({ ...changedMind, productId: "15" });
    expect(request).toEqual({
      id: "1001-15",
      orderId: "1001",
      productId: "15",
      reason: "Changed my mind",
      refund: "original",
      requestedAt: NOW.toISOString(),
    });
    expect(await commerceApi.listReturns(SHOPPER)).toEqual([request]);

    const eligible = eligibleReturnItems(await commerceApi.listOrders(SHOPPER), await commerceApi.listReturns(SHOPPER));
    expect(eligible.map(({ order, item }) => `${order.id}:${item.productId}`)).toEqual(["1001:1"]);

    await expect(commerceApi.requestReturn({ ...changedMind, productId: "15" })).rejects.toMatchObject({
      kind: "validation",
      message: "A return is already in progress for this item.",
    });
  });

  it("refuses items that aren't on a delivered order and reasons it doesn't know", async () => {
    await expect(commerceApi.requestReturn({ ...changedMind, orderId: "0994", productId: "6" })).rejects.toMatchObject({
      kind: "validation",
    });
    await expect(commerceApi.requestReturn({ ...changedMind, productId: "999" })).rejects.toMatchObject({
      kind: "validation",
    });
    const unknownReason: string = "Bored of it";
    await expect(
      commerceApi.requestReturn({ ...changedMind, productId: "1", reason: unknownReason as ReturnReason })
    ).rejects.toMatchObject({ kind: "validation", message: RETURN_REASON_ERROR });
    expect(await commerceApi.listReturns(SHOPPER)).toEqual([]);
  });

  it("keeps each shopper's returns apart", async () => {
    await commerceApi.requestReturn({ ...changedMind, productId: "1" });
    expect(await commerceApi.listReturns("other@example.com")).toEqual([]);
    expect(await commerceApi.listReturns("SAM.LEE@example.com")).toHaveLength(1);
  });
});

describe("addresses", () => {
  it("lists each ship-to address once, most recent first", async () => {
    expect(await commerceApi.listAddresses(SHOPPER)).toEqual([DEMO_ADDRESS]);

    await place({ address: office });
    const shouting = { ...DEMO_ADDRESS, name: "PRIYA NAIR" };
    await place({ address: shouting });
    expect(await commerceApi.listAddresses(SHOPPER)).toEqual([shouting, office]);
  });
});

describe("account saved list", () => {
  it("merges a device list into the account, newest first, per email", async () => {
    await commerceApi.setAccountSaved(SHOPPER, [{ productId: "2", savedAt: "2026-08-01T00:00:00.000Z" }]);
    const union = await commerceApi.mergeAccountSaved("SAM.LEE@example.com", [
      { productId: "3", savedAt: "2026-09-10T00:00:00.000Z" },
      { productId: "2", savedAt: "2026-09-12T00:00:00.000Z" },
    ]);
    expect(union).toEqual([
      { productId: "2", savedAt: "2026-09-12T00:00:00.000Z" },
      { productId: "3", savedAt: "2026-09-10T00:00:00.000Z" },
    ]);
    expect(await commerceApi.getAccountSaved(SHOPPER)).toEqual(union);
    expect(await commerceApi.getAccountSaved("other@example.com")).toEqual([]);
  });
});
