import type { Address, Order } from "@/domain/types";

export const DEMO_ADDRESS: Address = {
  name: "Priya Nair",
  line1: "41 Residency Rd",
  city: "Bengaluru",
  postcode: "560025",
  phone: "+91 98450 01234",
};

export const SEED_EMAIL = "priya@example.com";

export const SEED_ORDERS: readonly Order[] = [
  {
    id: "1001",
    email: SEED_EMAIL,
    placedAt: "2026-09-02",
    status: "delivered",
    deliveryDate: "2026-09-06",
    items: [
      { productId: "1", name: "Studio Over-Ear Monitor, matte black", colour: "Matte black", qty: 1, price: 248 },
      { productId: "15", name: "Braided USB-C Cable, 2 m", qty: 1, price: 18 },
    ],
    subtotal: 266,
    tax: 21.28,
    total: 287.28,
    payment: "Card ending 4242",
    shipTo: DEMO_ADDRESS,
  },
  {
    id: "0994",
    email: SEED_EMAIL,
    placedAt: "2026-08-24",
    status: "in-transit",
    deliveryDate: "2026-09-17",
    items: [{ productId: "6", name: "Sport Clip Earphone, sweatproof", colour: "Slate", qty: 1, price: 64 }],
    subtotal: 64,
    tax: 5.12,
    total: 69.12,
    payment: "UPI",
    shipTo: DEMO_ADDRESS,
  },
];

export const copyOrder = (order: Order, email = order.email): Order => ({
  ...order,
  email,
  items: order.items.map((item) => ({ ...item })),
  shipTo: { ...order.shipTo },
});

export const seedOrdersFor = (email: string): Order[] => SEED_ORDERS.map((order) => copyOrder(order, email));
