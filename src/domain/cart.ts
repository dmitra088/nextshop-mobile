import { roundMoney } from "@/lib/format";

import type { CartLine, Product } from "./types";

export const MIN_QTY = 1;
export const MAX_QTY = 10;
export const TAX_RATE = 0.08;
export const MAX_CART_LINES = 50;

export type Totals = { subtotal: number; tax: number; total: number };

export type PricedLine = CartLine & { product: Product; lineTotal: number };

export type PricedCart = Totals & { lines: PricedLine[]; count: number };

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
  return {
    lines: priced,
    count: priced.reduce((sum, line) => sum + line.qty, 0),
    ...totalsFor(priced.reduce((sum, line) => sum + line.lineTotal, 0)),
  };
}

export const unitCount = (lines: readonly CartLine[]) => lines.reduce((sum, line) => sum + line.qty, 0);
