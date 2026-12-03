import { z } from "zod";

import { normalizeEmail } from "@/lib/email";
import { fmtShort, fmtWeekday, money, pluralize } from "@/lib/format";

import { addressSchema } from "./checkout";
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

export const ORDER_NOT_FOUND = "We couldn't find that order.";

export const itemMeta = (item: Pick<OrderItem, "colour" | "qty">) =>
  item.colour ? `${item.colour} · Qty ${item.qty}` : `Qty ${item.qty}`;

export const itemMetaEach = (item: Pick<OrderItem, "colour" | "qty" | "price">) =>
  `${itemMeta(item)} · ${money(item.price)} each`;

export function firstItemMeta(order: Pick<Order, "items">) {
  const [first, ...rest] = order.items;
  if (!first) return "";
  const more = rest.length > 0 ? ` · +${pluralize(rest.length, "more item")}` : "";
  return `${itemMeta(first)} · ${money(first.price)}${more}`;
}

export const newestFirst = (a: Order, b: Order) => b.placedAt.localeCompare(a.placedAt) || Number(b.id) - Number(a.id);

export const nextOrderId = (orders: readonly Pick<Order, "id">[]) =>
  String(Math.max(0, ...orders.map((order) => Number(order.id) || 0)) + 1);

export const normalizeOrderId = (raw: string) => raw.trim().replace(/^#/, "");

export const sameEmail = (a: string, b: string) => normalizeEmail(a) === normalizeEmail(b);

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

export const RETURN_REASON_ERROR = "Choose a reason so we can route the return.";

export const REFUND_METHODS = REFUND_OPTIONS.map((option) => option.value);

export const isReturnReason = (value: unknown): value is ReturnReason =>
  RETURN_REASONS.some((reason) => reason === value);

export const isRefundMethod = (value: unknown): value is RefundMethod =>
  REFUND_OPTIONS.some((option) => option.value === value);

export const hasReturnRequest = (
  requests: readonly Pick<ReturnRequest, "orderId" | "productId">[],
  orderId: string,
  productId: string
) => requests.some((request) => request.orderId === orderId && request.productId === productId);

export const eligibleReturnItems = (orders: readonly Order[], requests: readonly ReturnRequest[]) =>
  returnableItems(orders).filter(({ order, item }) => !hasReturnRequest(requests, order.id, item.productId));

export const eligibleReturnCount = (orders: readonly Order[], requests: readonly ReturnRequest[]) =>
  eligibleReturnItems(orders, requests).reduce((sum, { item }) => sum + item.qty, 0);

export const ORDER_STATUSES = ["processing", "in-transit", "delivered"] as const satisfies readonly OrderStatus[];

export const ORDER_ID = /^\d{1,12}$/;

const dateText = z
  .string()
  .max(40)
  .refine((value) => !Number.isNaN(Date.parse(value)));

const orderItemSchema = z.object({
  productId: z.string().min(1).max(64),
  name: z.string().min(1).max(300),
  colour: z.string().min(1).max(64).optional().catch(undefined),
  qty: z.number().int().min(1),
  price: z.number().min(0),
});

const orderSchema = z.object({
  id: z.string().regex(ORDER_ID),
  email: z.string().trim().min(1).max(320),
  placedAt: dateText,
  status: z.enum(ORDER_STATUSES),
  deliveryDate: dateText,
  items: z.array(orderItemSchema).min(1),
  subtotal: z.number(),
  tax: z.number(),
  total: z.number(),
  payment: z.string().min(1).max(100),
  shipTo: addressSchema,
});

export function parseOrder(value: unknown): Order | undefined {
  const parsed = orderSchema.safeParse(value);
  return parsed.success ? parsed.data : undefined;
}

export function parseOrders(value: unknown): Order[] {
  if (!Array.isArray(value)) return [];
  return value.reduce<Order[]>((orders, raw) => {
    const order = parseOrder(raw);
    return order && !orders.some((other) => other.id === order.id) ? [...orders, order] : orders;
  }, []);
}

const returnRequestSchema = z.object({
  id: z.string().min(1).max(64),
  orderId: z.string().regex(ORDER_ID),
  productId: z.string().min(1).max(64),
  reason: z.enum(RETURN_REASONS),
  refund: z.enum(REFUND_METHODS),
  requestedAt: dateText,
});

export const newestRequestFirst = (a: ReturnRequest, b: ReturnRequest) =>
  Date.parse(b.requestedAt) - Date.parse(a.requestedAt);

export function parseReturnRequests(value: unknown): ReturnRequest[] {
  if (!Array.isArray(value)) return [];
  return value
    .reduce<ReturnRequest[]>((requests, raw) => {
      const parsed = returnRequestSchema.safeParse(raw);
      if (!parsed.success || hasReturnRequest(requests, parsed.data.orderId, parsed.data.productId)) return requests;
      return [...requests, parsed.data];
    }, [])
    .sort(newestRequestFirst);
}
