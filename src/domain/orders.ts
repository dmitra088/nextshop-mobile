import { fmtShort, fmtWeekday } from "@/lib/format";

import type { Order, OrderItem, OrderStatus } from "./types";

export const ORDER_PROGRESS: Record<OrderStatus, 1 | 2 | 3> = { processing: 1, "in-transit": 2, delivered: 3 };

export const PROGRESS_LABELS = ["Order placed", "Shipped", "Delivered"] as const;

export type StatusTone = "success" | "deal";

export function statusLabel(order: Pick<Order, "status" | "deliveryDate">) {
  if (order.status === "delivered") return `Delivered ${fmtShort(order.deliveryDate)}`;
  const arrives = `arrives ${fmtWeekday(order.deliveryDate)}`;
  return order.status === "in-transit" ? `In transit · ${arrives}` : `Processing · ${arrives}`;
}

export const statusTone = (status: OrderStatus): StatusTone => (status === "delivered" ? "success" : "deal");

export const itemCount = (order: Pick<Order, "items">) => order.items.reduce((sum, item) => sum + item.qty, 0);

export const newestFirst = (a: Order, b: Order) => b.placedAt.localeCompare(a.placedAt) || Number(b.id) - Number(a.id);

export const nextOrderId = (orders: readonly Pick<Order, "id">[]) =>
  String(Math.max(0, ...orders.map((order) => Number(order.id) || 0)) + 1);

export const normalizeOrderId = (raw: string) => raw.trim().replace(/^#/, "");

export const sameEmail = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

export const RETURN_WINDOW_DAYS = 30;

export type ReturnableItem = { order: Order; item: OrderItem };

export function returnableItems(orders: readonly Order[]): ReturnableItem[] {
  return orders
    .filter((order) => order.status === "delivered")
    .flatMap((order) => order.items.map((item) => ({ order, item })));
}

export const returnableCount = (orders: readonly Order[]) =>
  returnableItems(orders).reduce((sum, { item }) => sum + item.qty, 0);

export const RETURN_STEPS = ["Choose an item", "Tell us why", "Choose a refund"] as const;

export const RETURN_REASONS = [
  "Changed my mind",
  "Arrived damaged or faulty",
  "Not as described",
  "Wrong item sent",
  "Doesn't fit",
] as const;

export type ReturnReason = (typeof RETURN_REASONS)[number];

export const REFUND_OPTIONS = [
  { value: "original", label: "Refund to original payment method", note: "3–5 days" },
  { value: "credit", label: "NextShop credit", note: "Instant" },
] as const;

export type RefundMethod = (typeof REFUND_OPTIONS)[number]["value"];

export type ReturnRequest = {
  id: string;
  orderId: string;
  productId: string;
  reason: ReturnReason;
  refund: RefundMethod;
  requestedAt: string;
};
