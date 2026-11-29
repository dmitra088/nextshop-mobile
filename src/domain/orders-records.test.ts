import {
  eligibleReturnCount,
  eligibleReturnItems,
  isRefundMethod,
  isReturnReason,
  parseOrder,
  parseOrders,
  parseReturnRequests,
  type ReturnRequest,
} from "@/domain/orders";
import type { Order } from "@/domain/types";

const delivered: Order = {
  id: "1001",
  email: "priya@example.com",
  placedAt: "2026-09-02",
  status: "delivered",
  deliveryDate: "2026-09-06",
  items: [
    { productId: "1", name: "Studio Over-Ear Monitor, matte black", colour: "Matte black", qty: 1, price: 248 },
    { productId: "15", name: "Braided USB-C Cable, 2 m", qty: 2, price: 18 },
  ],
  subtotal: 284,
  tax: 22.72,
  total: 306.72,
  payment: "Card ending 4242",
  shipTo: { name: "Priya Nair", line1: "41 Residency Rd", city: "Bengaluru", postcode: "560025", phone: "+91 1" },
};

const inTransit: Order = { ...delivered, id: "0994", status: "in-transit" };

const request = (overrides: Partial<ReturnRequest> = {}): ReturnRequest => ({
  id: "1001-15",
  orderId: "1001",
  productId: "15",
  reason: "Changed my mind",
  refund: "credit",
  requestedAt: "2026-09-10T09:00:00.000Z",
  ...overrides,
});

describe("parseOrder", () => {
  it("accepts a complete order", () => {
    expect(parseOrder(delivered)).toEqual(delivered);
  });

  it("rejects orders with a bad id, status, date, address or no items", () => {
    expect(parseOrder({ ...delivered, id: "#1001" })).toBeUndefined();
    expect(parseOrder({ ...delivered, status: "lost" })).toBeUndefined();
    expect(parseOrder({ ...delivered, placedAt: "someday" })).toBeUndefined();
    expect(parseOrder({ ...delivered, shipTo: { name: "Priya" } })).toBeUndefined();
    expect(parseOrder({ ...delivered, items: [] })).toBeUndefined();
    expect(parseOrder({ ...delivered, items: [{ productId: "1", name: "x", qty: 0, price: 1 }] })).toBeUndefined();
  });

  it("drops invalid and repeated orders from a list", () => {
    expect(parseOrders([delivered, { ...delivered, total: "lots" }, delivered, inTransit]).map((o) => o.id)).toEqual([
      "1001",
      "0994",
    ]);
    expect(parseOrders({})).toEqual([]);
  });
});

describe("returns", () => {
  it("lists delivered items without a return request and counts their units", () => {
    expect(eligibleReturnItems([delivered, inTransit], []).map(({ item }) => item.productId)).toEqual(["1", "15"]);
    expect(eligibleReturnItems([delivered, inTransit], [request()]).map(({ item }) => item.productId)).toEqual(["1"]);
    expect(eligibleReturnCount([delivered], [])).toBe(3);
    expect(eligibleReturnCount([delivered], [request()])).toBe(1);
  });

  it("knows the reasons and refund methods", () => {
    expect(isReturnReason("Doesn't fit")).toBe(true);
    expect(isReturnReason("Something else")).toBe(false);
    expect(isRefundMethod("original")).toBe(true);
    expect(isRefundMethod("cash")).toBe(false);
  });

  it("parses stored requests newest first and drops invalid or repeated ones", () => {
    const older = request({ id: "1001-1", productId: "1", requestedAt: "2026-09-08T09:00:00.000Z" });
    expect(
      parseReturnRequests([older, request(), request({ id: "dup" }), { ...request(), reason: "Bored" }, 5]).map(
        (r) => r.id
      )
    ).toEqual(["1001-15", "1001-1"]);
  });
});
