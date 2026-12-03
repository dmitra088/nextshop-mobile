import { useProductsByIds } from "@/data/queries/catalog";
import type { OrderItem, Product } from "@/domain/types";

export type ProductLookup = ReadonlyMap<string, Product>;

export const productIdsOf = (items: readonly Pick<OrderItem, "productId">[]) => [
  ...new Set(items.map((item) => item.productId)),
];

export function useProductLookup(ids: readonly string[]): ProductLookup | undefined {
  const { data } = useProductsByIds(ids);
  return data ? new Map(data.map((product) => [product.id, product])) : undefined;
}
