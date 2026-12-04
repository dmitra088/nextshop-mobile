import { canCheckout, clampQty, lineKey, priceCart, sameLine, totalsFor, unitCount } from "@/domain/cart";
import {
  cardLast4,
  firstIncompleteStep,
  formatAddress,
  isCardComplete,
  isCompleteAddress,
  paymentSummary,
  stepNumber,
} from "@/domain/checkout";
import {
  firstItemMeta,
  itemCount,
  itemMeta,
  itemMetaEach,
  newestFirst,
  nextOrderId,
  normalizeOrderId,
  returnableCount,
  returnableItems,
  sameEmail,
  statusLabel,
  statusTone,
} from "@/domain/orders";
import {
  availability,
  defaultColour,
  discountPercent,
  hasColourChoice,
  isBuyable,
  isOnSale,
  isProductId,
  itemNumber,
  unavailableLabel,
} from "@/domain/product";
import type { Address, Order, Product } from "@/domain/types";

const DEMO_ADDRESS: Address = {
  name: "Priya Nair",
  line1: "41 Residency Rd",
  city: "Bengaluru",
  postcode: "560025",
  phone: "+91 98450 01234",
};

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
  stock: 100,
};

const cable: Product = {
  ...monitor,
  id: "15",
  name: "Braided USB-C Cable, 2 m",
  price: 18,
  compareAt: undefined,
  colours: [],
};

const order = (overrides: Partial<Order>): Order => ({
  id: "1001",
  email: "priya@example.com",
  placedAt: "2026-09-02",
  status: "delivered",
  deliveryDate: "2026-09-06",
  items: [
    { productId: "1", name: monitor.name, colour: "Matte black", qty: 1, price: 248 },
    { productId: "15", name: cable.name, qty: 1, price: 18 },
  ],
  subtotal: 266,
  tax: 21.28,
  total: 287.28,
  payment: "Card ending 4242",
  shipTo: DEMO_ADDRESS,
  ...overrides,
});

describe("product rules", () => {
  it("computes the discount as round((1 - price / compareAt) * 100)", () => {
    expect(discountPercent(monitor)).toBe(17);
    expect(isOnSale(monitor)).toBe(true);
    expect(discountPercent(cable)).toBe(0);
    expect(discountPercent({ price: 50, compareAt: 40 })).toBe(0);
    expect(isOnSale({ price: 50, compareAt: 50 })).toBe(false);
  });

  it("formats item numbers and reads colourways", () => {
    expect(itemNumber("1")).toBe("NS-00001");
    expect(itemNumber("72")).toBe("NS-00072");
    expect(defaultColour(monitor)).toBe("Matte black");
    expect(defaultColour(cable)).toBeUndefined();
    expect(hasColourChoice(monitor)).toBe(true);
    expect(hasColourChoice({ colours: [{ name: "Slate", hex: "#5c6470" }] })).toBe(false);
  });

  it("accepts only catalog ids", () => {
    expect(isProductId("1")).toBe(true);
    expect(isProductId("999999999")).toBe(true);
    for (const value of ["0", "01", "1000000000", "1a", "", 1, null]) expect(isProductId(value)).toBe(false);
  });

  it("derives availability from status and stock", () => {
    expect(availability({ status: "active", stock: 100 })).toEqual({ kind: "available" });
    expect(availability({ status: "active", stock: 5 })).toEqual({ kind: "low_stock", left: 5 });
    expect(availability({ status: "active", stock: 0 })).toEqual({ kind: "sold_out" });
    expect(availability({ status: "archived", stock: 9 })).toEqual({ kind: "archived" });
    expect(isBuyable({ status: "active", stock: 1 })).toBe(true);
    expect(isBuyable({ status: "active", stock: 0 })).toBe(false);
    expect(isBuyable({ status: "archived", stock: 9 })).toBe(false);
    expect(unavailableLabel({ status: "active", stock: 0 })).toBe("Out of stock");
    expect(unavailableLabel({ status: "archived", stock: 9 })).toBe("No longer available");
  });
});

describe("cart rules", () => {
  it("clamps quantities to 1–10", () => {
    expect(clampQty(0)).toBe(1);
    expect(clampQty(4.7)).toBe(4);
    expect(clampQty(11)).toBe(10);
    expect(clampQty("3")).toBe(3);
    expect(clampQty("junk")).toBe(1);
  });

  it("identifies lines by product and colour", () => {
    expect(sameLine({ productId: "1", colour: "Sand" }, { productId: "1", colour: "Sand" })).toBe(true);
    expect(sameLine({ productId: "1", colour: "Sand" }, { productId: "1" })).toBe(false);
    expect(sameLine({ productId: "15" }, { productId: "15", colour: undefined })).toBe(true);
    expect(lineKey({ productId: "1", colour: "Sand" })).toBe("1:Sand");
    expect(lineKey({ productId: "15" })).toBe("15:");
  });

  it("taxes 8% and keeps delivery free", () => {
    expect(totalsFor(266)).toEqual({ subtotal: 266, tax: 21.28, total: 287.28 });
    expect(totalsFor(64)).toEqual({ subtotal: 64, tax: 5.12, total: 69.12 });
  });

  it("prices a cart and skips lines whose product is gone", () => {
    const products = new Map([
      ["1", monitor],
      ["15", cable],
    ]);
    const lines = [
      { productId: "1", colour: "Matte black", qty: 1 },
      { productId: "15", qty: 1 },
      { productId: "999", qty: 3 },
    ];
    const priced = priceCart(lines, products);
    expect(priced).toMatchObject({ count: 2, subtotal: 266, tax: 21.28, total: 287.28 });
    expect(priced.lines.map((line) => line.lineTotal)).toEqual([248, 18]);
    expect(priced.missing).toEqual([{ productId: "999", qty: 3 }]);
    expect(unitCount(lines)).toBe(5);
    expect(canCheckout(priced)).toBe(false);
    expect(canCheckout(priceCart(lines.slice(0, 2), products))).toBe(true);
    expect(canCheckout(priceCart([], products))).toBe(false);
  });

  it("keeps archived and sold-out lines out of the totals and out of checkout", () => {
    const products = new Map<string, Product>([
      ["1", { ...monitor, status: "archived" }],
      ["15", cable],
      ["3", { ...cable, id: "3", stock: 0 }],
    ]);
    const lines = [
      { productId: "1", colour: "Matte black", qty: 1 },
      { productId: "15", qty: 2 },
      { productId: "3", qty: 1 },
    ];
    const priced = priceCart(lines, products);
    expect(priced).toMatchObject({ count: 2, subtotal: 36, tax: 2.88, total: 38.88, missing: [] });
    expect(priced.lines.map((line) => line.productId)).toEqual(["15"]);
    expect(priced.blocked.map((line) => line.productId)).toEqual(["1", "3"]);
    expect(canCheckout(priced)).toBe(false);
  });
});

describe("checkout rules", () => {
  it("requires every address field", () => {
    expect(isCompleteAddress(DEMO_ADDRESS)).toBe(true);
    expect(isCompleteAddress({ ...DEMO_ADDRESS, phone: "  " })).toBe(false);
    expect(isCompleteAddress(undefined)).toBe(false);
  });

  it("resumes at the first incomplete step", () => {
    expect(firstIncompleteStep({})).toBe("/checkout/shipping");
    expect(firstIncompleteStep({ address: DEMO_ADDRESS })).toBe("/checkout/payment");
    expect(firstIncompleteStep({ address: DEMO_ADDRESS, payment: { method: "upi" } })).toBe("/checkout/review");
    expect(stepNumber("/checkout/shipping")).toBe(1);
    expect(stepNumber("/checkout/review")).toBe(3);
  });

  it("summarises the address and payment like the design", () => {
    expect(formatAddress(DEMO_ADDRESS)).toBe("41 Residency Rd, Bengaluru 560025");
    expect(paymentSummary({ method: "card", last4: "4242" })).toBe("Card ending 4242");
    expect(paymentSummary({ method: "card" })).toBe("Card");
    expect(paymentSummary({ method: "netbanking" })).toBe("Net banking");
  });

  it("checks card entry and keeps only the last four digits", () => {
    expect(isCardComplete({ number: "4242 4242 4242 4242", expiry: "12 / 28", cvc: "123" })).toBe(true);
    expect(isCardComplete({ number: "4242", expiry: "12/28", cvc: "123" })).toBe(false);
    expect(isCardComplete({ number: "4242424242424242", expiry: "13/28", cvc: "123" })).toBe(false);
    expect(isCardComplete({ number: "4242424242424242", expiry: "12/28", cvc: "12" })).toBe(false);
    expect(cardLast4("4242 4242 4242 4242")).toBe("4242");
  });
});

describe("order rules", () => {
  it("labels each status like the web", () => {
    expect(statusLabel(order({}))).toBe("Delivered 6 Sep");
    expect(statusLabel(order({ status: "in-transit", deliveryDate: "2026-09-17" }))).toBe(
      "In transit · arrives Thu 17 Sep"
    );
    expect(statusLabel(order({ status: "processing", deliveryDate: "2026-09-20" }))).toBe(
      "Processing · arrives Sun 20 Sep"
    );
    expect(statusTone("delivered")).toBe("success");
    expect(statusTone("in-transit")).toBe("deal");
  });

  it("counts items, sorts newest first and numbers the next order", () => {
    const delivered = order({});
    const inTransit = order({ id: "0994", placedAt: "2026-08-24", status: "in-transit" });
    expect(itemCount(delivered)).toBe(2);
    expect([inTransit, delivered].sort(newestFirst).map((entry) => entry.id)).toEqual(["1001", "0994"]);
    expect(nextOrderId([delivered, inTransit])).toBe("1002");
    expect(nextOrderId([])).toBe("1");
  });

  it("describes order items like the design", () => {
    const [headphones, usbCable] = order({}).items;
    const earphone = { productId: "3", name: "Sport Clip Earphone", colour: "Slate", qty: 1, price: 64 };

    expect(headphones && itemMeta(headphones)).toBe("Matte black · Qty 1");
    expect(usbCable && itemMeta({ ...usbCable, qty: 3 })).toBe("Qty 3");
    expect(headphones && itemMetaEach(headphones)).toBe("Matte black · Qty 1 · $248.00 each");
    expect(firstItemMeta(order({}))).toBe("Matte black · Qty 1 · $248.00 · +1 more item");
    expect(firstItemMeta(order({ items: [earphone] }))).toBe("Slate · Qty 1 · $64.00");
    expect(firstItemMeta(order({ items: [earphone, earphone, earphone] }))).toBe(
      "Slate · Qty 1 · $64.00 · +2 more items"
    );
  });

  it("matches tracking input loosely", () => {
    expect(normalizeOrderId(" #0994 ")).toBe("0994");
    expect(sameEmail(" Priya@Example.com", "priya@example.com ")).toBe(true);
    expect(sameEmail("priya@example.com", "sam@example.com")).toBe(false);
  });

  it("offers delivered items for return", () => {
    const orders = [order({}), order({ id: "0994", status: "in-transit" })];
    expect(returnableItems(orders).map(({ order: entry, item }) => `${entry.id}:${item.productId}`)).toEqual([
      "1001:1",
      "1001:15",
    ]);
    expect(returnableCount(orders)).toBe(2);
  });
});
