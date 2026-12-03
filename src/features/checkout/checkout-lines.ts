import type { SummaryLine } from "@/components/summary-toggle";
import { lineKey, type PricedCart } from "@/domain/cart";
import { itemMeta } from "@/domain/orders";
import type { OrderItem } from "@/domain/types";
import { shortName } from "@/lib/format";

export const summaryLines = (cart: PricedCart): SummaryLine[] =>
  cart.lines.map((line) => ({
    key: lineKey(line),
    name: shortName(line.product.name),
    meta: itemMeta(line),
    total: line.lineTotal,
    imageUrl: line.product.imageUrl,
  }));

export const orderItems = (cart: PricedCart): OrderItem[] =>
  cart.lines.map(({ product, colour, qty }) => ({
    productId: product.id,
    name: product.name,
    ...(colour ? { colour } : {}),
    qty,
    price: product.price,
  }));
