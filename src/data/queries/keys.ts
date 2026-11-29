import { canonicalQuery } from "@/domain/catalog-query";
import type { ProductQuery } from "@/domain/types";
import { normalizeEmail as emailKey } from "@/lib/email";
import { normalizeSearch } from "@/lib/search";

export const queryKeys = {
  catalog: () => ["catalog"] as const,
  departments: () => ["catalog", "departments"] as const,
  productLists: () => ["catalog", "products"] as const,
  products: (query: ProductQuery) => ["catalog", "products", canonicalQuery({ ...query, page: undefined })] as const,
  productRails: () => ["catalog", "product-rail"] as const,
  productRail: (query: ProductQuery) => ["catalog", "product-rail", canonicalQuery(query)] as const,
  productDetails: () => ["catalog", "product"] as const,
  product: (id: string) => ["catalog", "product", id] as const,
  productBatches: () => ["catalog", "products-by-ids"] as const,
  productsByIds: (ids: readonly string[]) => ["catalog", "products-by-ids", [...ids]] as const,
  refine: (q: string) => ["catalog", "refine", normalizeSearch(q)] as const,
  productSuggestionLists: () => ["catalog", "product-suggestions"] as const,
  productSuggestions: (q: string) => ["catalog", "product-suggestions", normalizeSearch(q)] as const,
  account: (email: string) => ["account", emailKey(email)] as const,
  orders: (email: string) => ["account", emailKey(email), "orders"] as const,
  order: (email: string, id: string) => ["account", emailKey(email), "orders", id] as const,
  returns: (email: string) => ["account", emailKey(email), "returns"] as const,
  addresses: (email: string) => ["account", emailKey(email), "addresses"] as const,
  connectedAccounts: (email: string) => ["account", emailKey(email), "connected-accounts"] as const,
};
