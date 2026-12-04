import { z } from "zod";

import { AppError, toAppError } from "@/data/errors";
import { SEED_EMAIL, SEED_ORDERS, seedOrdersFor } from "@/data/mock/orders";
import { MAX_QTY, MIN_QTY, parseSavedItems, totalsFor, unionSaved } from "@/domain/cart";
import { deliveryDateFor, parseAddress, parsePayment, paymentSummary, uniqueAddresses } from "@/domain/checkout";
import {
  hasReturnRequest,
  isRefundMethod,
  isReturnReason,
  newestFirst,
  nextOrderId,
  normalizeOrderId,
  parseOrders,
  parseReturnRequests,
  RETURN_REASON_ERROR,
  sameEmail,
  type ReturnRequest,
} from "@/domain/orders";
import type { Address, Order, OrderItem, SavedItem } from "@/domain/types";
import { normalizeEmail } from "@/lib/email";
import { isoDate, localToday, roundMoney } from "@/lib/format";

import type { CommerceSource, PlaceOrderInput, ReturnInput } from "./source";
import { readCollection, transact } from "./storage";

const NOT_RETURNABLE = "This item isn't eligible for return.";
const ALREADY_REQUESTED = "A return is already in progress for this item.";

const invalid = (message?: string) => new AppError("validation", { message });

const emailRecord = z.record(z.string(), z.unknown());

function byEmail<T>(parseList: (value: unknown) => T[]) {
  return (value: unknown): Record<string, T[]> => {
    const parsed = emailRecord.safeParse(value);
    if (!parsed.success) return {};
    return Object.fromEntries(Object.entries(parsed.data).map(([email, list]) => [email, parseList(list)]));
  };
}

const parseReturnsByEmail = byEmail(parseReturnRequests);
const parseSavedByEmail = byEmail(parseSavedItems);

const placedOrders = () => readCollection("orders", parseOrders);

async function listOrders(email: string): Promise<Order[]> {
  if (!email.trim()) return [];
  const placed = (await placedOrders()).filter((order) => sameEmail(order.email, email));
  const samples = seedOrdersFor(email).filter((sample) => !placed.some((order) => order.id === sample.id));
  return [...placed, ...samples].sort(newestFirst);
}

async function getOrder(email: string, id: string): Promise<Order | null> {
  const wanted = normalizeOrderId(id);
  return (await listOrders(email)).find((order) => order.id === wanted) ?? null;
}

async function trackOrder(id: string, email: string): Promise<Order | null> {
  const wanted = normalizeOrderId(id);
  if (!wanted || !email.trim()) return null;
  const orders = [...(await placedOrders()), ...seedOrdersFor(SEED_EMAIL)];
  return orders.find((order) => order.id === wanted && sameEmail(order.email, email)) ?? null;
}

const isValidItem = (item: OrderItem) =>
  item.productId.length > 0 &&
  item.name.length > 0 &&
  Number.isInteger(item.qty) &&
  item.qty >= MIN_QTY &&
  item.qty <= MAX_QTY &&
  Number.isFinite(item.price) &&
  item.price >= 0;

const copyItem = ({ productId, name, colour, qty, price }: OrderItem): OrderItem =>
  colour ? { productId, name, colour, qty, price } : { productId, name, qty, price };

async function placeOrder(input: PlaceOrderInput): Promise<Order> {
  const email = input.email.trim();
  const address = parseAddress(input.address);
  const payment = parsePayment(input.payment);
  const items = input.items.map(copyItem);
  if (!email || !address || !payment || items.length === 0 || !items.every(isValidItem)) throw invalid();
  return transact("orders", parseOrders, (placed) => {
    const placedAt = isoDate(localToday());
    const order: Order = {
      id: nextOrderId([...SEED_ORDERS, ...placed]),
      email,
      placedAt,
      status: "processing",
      deliveryDate: deliveryDateFor(placedAt),
      items,
      ...totalsFor(items.reduce((sum, item) => sum + roundMoney(item.price * item.qty), 0)),
      payment: paymentSummary(payment),
      shipTo: address,
    };
    return [[order, ...placed], order];
  });
}

async function listReturns(email: string): Promise<ReturnRequest[]> {
  return (await readCollection("returns", parseReturnsByEmail))[normalizeEmail(email)] ?? [];
}

async function requestReturn(input: ReturnInput): Promise<ReturnRequest> {
  if (!isReturnReason(input.reason)) throw invalid(RETURN_REASON_ERROR);
  if (!isRefundMethod(input.refund)) throw invalid();
  const order = await getOrder(input.email, input.orderId);
  const item = order?.items.find((candidate) => candidate.productId === input.productId);
  if (!order || !item || order.status !== "delivered") throw invalid(NOT_RETURNABLE);
  const key = normalizeEmail(input.email);
  return transact("returns", parseReturnsByEmail, (all) => {
    const requests = all[key] ?? [];
    if (hasReturnRequest(requests, order.id, item.productId)) throw invalid(ALREADY_REQUESTED);
    const request: ReturnRequest = {
      id: `${order.id}-${item.productId}`,
      orderId: order.id,
      productId: item.productId,
      reason: input.reason,
      refund: input.refund,
      requestedAt: new Date().toISOString(),
    };
    return [{ ...all, [key]: [request, ...requests] }, request];
  });
}

async function listAddresses(email: string): Promise<Address[]> {
  return uniqueAddresses((await listOrders(email)).map((order) => order.shipTo));
}

async function getAccountSaved(email: string): Promise<SavedItem[]> {
  return (await readCollection("saved", parseSavedByEmail))[normalizeEmail(email)] ?? [];
}

async function mergeAccountSaved(email: string, items: readonly SavedItem[]): Promise<SavedItem[]> {
  const key = normalizeEmail(email);
  if (!key) return parseSavedItems(items);
  return transact("saved", parseSavedByEmail, (all) => {
    const union = unionSaved(all[key] ?? [], parseSavedItems(items));
    return [{ ...all, [key]: union }, union];
  });
}

async function setAccountSaved(email: string, items: readonly SavedItem[]): Promise<void> {
  const key = normalizeEmail(email);
  if (!key) return;
  await transact("saved", parseSavedByEmail, (all) => [{ ...all, [key]: parseSavedItems(items) }, undefined]);
}

function normalized<A extends unknown[], R>(task: (...args: A) => Promise<R>) {
  return async (...args: A): Promise<R> => {
    try {
      return await task(...args);
    } catch (error) {
      throw toAppError(error);
    }
  };
}

export const mockCommerce: CommerceSource = {
  listOrders: normalized(listOrders),
  getOrder: normalized(getOrder),
  trackOrder: normalized(trackOrder),
  placeOrder: normalized(placeOrder),
  listReturns: normalized(listReturns),
  requestReturn: normalized(requestReturn),
  listAddresses: normalized(listAddresses),
  getAccountSaved: normalized(getAccountSaved),
  mergeAccountSaved: normalized(mergeAccountSaved),
  setAccountSaved: normalized(setAccountSaved),
};
