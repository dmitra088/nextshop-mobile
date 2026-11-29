import type { Department, DepartmentMatch, Product, ProductPage, ProductQuery } from "@/domain/types";

export type CallOptions = { signal?: AbortSignal };

export type CatalogSource = {
  getDepartments(options?: CallOptions): Promise<Department[]>;
  listProducts(query: ProductQuery, options?: CallOptions): Promise<ProductPage>;
  getProduct(id: string, options?: CallOptions): Promise<Product | null>;
  getProducts(ids: readonly string[], options?: CallOptions): Promise<Product[]>;
  refineSearch(q: string, options?: CallOptions): Promise<DepartmentMatch[]>;
};
