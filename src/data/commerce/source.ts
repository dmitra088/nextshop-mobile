import type { RefundMethod, ReturnReason, ReturnRequest } from "@/domain/orders";
import type { Address, Order, OrderItem, Payment, SavedItem } from "@/domain/types";

export type PlaceOrderInput = { email: string; items: OrderItem[]; address: Address; payment: Payment };

export type ReturnInput = {
  email: string;
  orderId: string;
  productId: string;
  reason: ReturnReason;
  refund: RefundMethod;
};

export type CommerceSource = {
  listOrders: (email: string) => Promise<Order[]>;
  getOrder: (email: string, id: string) => Promise<Order | null>;
  trackOrder: (id: string, email: string) => Promise<Order | null>;
  placeOrder: (input: PlaceOrderInput) => Promise<Order>;
  listReturns: (email: string) => Promise<ReturnRequest[]>;
  requestReturn: (input: ReturnInput) => Promise<ReturnRequest>;
  listAddresses: (email: string) => Promise<Address[]>;
  getAccountSaved: (email: string) => Promise<SavedItem[]>;
  mergeAccountSaved: (email: string, items: readonly SavedItem[]) => Promise<SavedItem[]>;
  setAccountSaved: (email: string, items: readonly SavedItem[]) => Promise<void>;
};
