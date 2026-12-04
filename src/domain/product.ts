import type { Product } from "./types";

export const PRODUCT_ID = /^[1-9]\d{0,8}$/;

export const isProductId = (value: unknown): value is string => typeof value === "string" && PRODUCT_ID.test(value);

export function discountPercent(product: Pick<Product, "price" | "compareAt">) {
  const { price, compareAt } = product;
  if (!compareAt || compareAt <= price) return 0;
  return Math.round((1 - price / compareAt) * 100);
}

export const isOnSale = (product: Pick<Product, "price" | "compareAt">) => discountPercent(product) > 0;

export const itemNumber = (id: string) => `NS-${id.padStart(5, "0")}`;

export const defaultColour = (product: Pick<Product, "colours">) => product.colours[0]?.name;

export const hasColourChoice = (product: Pick<Product, "colours">) => product.colours.length > 1;

export const LOW_STOCK_MAX = 5;

export const UNAVAILABLE_PRODUCT = "This product is no longer available.";

export const NO_LONGER_AVAILABLE = "No longer available";

export const OUT_OF_STOCK = "Out of stock";

export type Availability =
  { kind: "available" } | { kind: "low_stock"; left: number } | { kind: "sold_out" } | { kind: "archived" };

export function availability(product: Pick<Product, "status" | "stock">): Availability {
  if (product.status !== "active") return { kind: "archived" };
  if (product.stock <= 0) return { kind: "sold_out" };
  if (product.stock <= LOW_STOCK_MAX) return { kind: "low_stock", left: product.stock };
  return { kind: "available" };
}

export const isBuyable = (product: Pick<Product, "status" | "stock">) => {
  const { kind } = availability(product);
  return kind === "available" || kind === "low_stock";
};

export const unavailableLabel = (product: Pick<Product, "status" | "stock">) =>
  availability(product).kind === "archived" ? NO_LONGER_AVAILABLE : OUT_OF_STOCK;
