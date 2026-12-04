import { z } from "zod";

import { roundMoney } from "@/lib/format";

import { isBuyable, PRODUCT_ID } from "./product";
import type { CartLine, Product, SavedItem } from "./types";

export const MIN_QTY = 1;
export const MAX_QTY = 10;
export const TAX_RATE = 0.08;
export const MAX_CART_LINES = 50;

export const CART_EMPTY = "Your cart is empty.";

export const CART_BLOCKED = "Some items can't be ordered right now. Remove them to check out.";

export type Totals = { subtotal: number; tax: number; total: number };

export type PricedLine = CartLine & { product: Product; lineTotal: number };

export type PricedCart = Totals & { lines: PricedLine[]; blocked: PricedLine[]; missing: CartLine[]; count: number };

export const clampQty = (value: unknown) => Math.min(MAX_QTY, Math.max(MIN_QTY, Math.floor(Number(value)) || MIN_QTY));

export const sameLine = (a: Omit<CartLine, "qty">, b: Omit<CartLine, "qty">) =>
  a.productId === b.productId && (a.colour ?? null) === (b.colour ?? null);

export const lineKey = (line: Omit<CartLine, "qty">) => `${line.productId}:${line.colour ?? ""}`;

export function totalsFor(subtotal: number): Totals {
  const tax = roundMoney(subtotal * TAX_RATE);
  return { subtotal: roundMoney(subtotal), tax, total: roundMoney(subtotal + tax) };
}

export function priceCart(lines: readonly CartLine[], products: ReadonlyMap<string, Product>): PricedCart {
  const priced = lines.flatMap((line): PricedLine[] => {
    const product = products.get(line.productId);
    return product ? [{ ...line, product, lineTotal: roundMoney(product.price * line.qty) }] : [];
  });
  const orderable = priced.filter((line) => isBuyable(line.product));
  return {
    lines: orderable,
    blocked: priced.filter((line) => !isBuyable(line.product)),
    missing: lines.filter((line) => !products.has(line.productId)),
    count: orderable.reduce((sum, line) => sum + line.qty, 0),
    ...totalsFor(orderable.reduce((sum, line) => sum + line.lineTotal, 0)),
  };
}

export const canCheckout = (cart: Pick<PricedCart, "lines" | "blocked" | "missing">) =>
  cart.lines.length > 0 && cart.blocked.length === 0 && cart.missing.length === 0;

export const unitCount = (lines: readonly CartLine[]) => lines.reduce((sum, line) => sum + line.qty, 0);

export type AddOutcome = "added" | "limit" | "full";

export type AddResult = { outcome: "added"; lines: CartLine[] } | { outcome: Exclude<AddOutcome, "added"> };

export const cartLine = (productId: string, colour: string | undefined, qty: number): CartLine =>
  colour ? { productId, colour, qty } : { productId, qty };

export function addLine(lines: readonly CartLine[], line: CartLine): AddResult {
  const existing = lines.find((other) => sameLine(other, line));
  if (existing && existing.qty >= MAX_QTY) return { outcome: "limit" };
  if (!existing && lines.length >= MAX_CART_LINES) return { outcome: "full" };
  const qty = clampQty(line.qty);
  if (!existing) return { outcome: "added", lines: [...lines, cartLine(line.productId, line.colour, qty)] };
  return {
    outcome: "added",
    lines: lines.map((other) => (other === existing ? { ...other, qty: Math.min(MAX_QTY, other.qty + qty) } : other)),
  };
}

const storedLine = z.object({
  productId: z.string().regex(PRODUCT_ID),
  colour: z.string().trim().min(1).max(64).optional().catch(undefined),
  qty: z.number().transform(clampQty),
});

export function parseCartLines(value: unknown): CartLine[] {
  if (!Array.isArray(value)) return [];
  return value.reduce<CartLine[]>((lines, raw) => {
    const parsed = storedLine.safeParse(raw);
    if (!parsed.success) return lines;
    const result = addLine(lines, cartLine(parsed.data.productId, parsed.data.colour, parsed.data.qty));
    return result.outcome === "added" ? result.lines : lines;
  }, []);
}

const savedTime = (item: SavedItem) => Date.parse(item.savedAt);

export function unionSaved(...lists: readonly (readonly SavedItem[])[]): SavedItem[] {
  const latest = new Map<string, SavedItem>();
  for (const item of lists.flat()) {
    const known = latest.get(item.productId);
    if (!known || savedTime(item) > savedTime(known)) latest.set(item.productId, item);
  }
  return [...latest.values()].sort((a, b) => savedTime(b) - savedTime(a));
}

const storedSaved = z.object({
  productId: z.string().regex(PRODUCT_ID),
  savedAt: z
    .string()
    .max(40)
    .refine((value) => !Number.isNaN(Date.parse(value))),
});

export function parseSavedItems(value: unknown): SavedItem[] {
  if (!Array.isArray(value)) return [];
  return unionSaved(
    value.flatMap((raw) => {
      const parsed = storedSaved.safeParse(raw);
      return parsed.success ? [parsed.data] : [];
    })
  );
}
