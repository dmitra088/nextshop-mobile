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
