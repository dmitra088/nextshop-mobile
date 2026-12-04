import { api } from "@/data/api";
import type { Product } from "@/domain/types";

export function changeProducts(changes: Readonly<Record<string, Partial<Product>>>) {
  const getProducts = api.getProducts;
  return jest
    .spyOn(api, "getProducts")
    .mockImplementation(async (ids, options) =>
      (await getProducts(ids, options)).map((product) => ({ ...product, ...changes[product.id] }))
    );
}
