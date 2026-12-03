import {
  keepPreviousData,
  queryOptions,
  useInfiniteQuery,
  useQuery,
  useQueryClient,
  type InfiniteData,
  type QueryClient,
} from "@tanstack/react-query";

import { api } from "@/data/api";
import { withAppError } from "@/data/query-client";
import { PAGE_SIZE } from "@/domain/catalog-query";
import { matchCategories, resolveTrail } from "@/domain/taxonomy";
import type { Product, ProductPage, ProductQuery } from "@/domain/types";
import { normalizeSearch } from "@/lib/search";

import { queryKeys } from "./keys";

export const DEPARTMENTS_STALE_MS = 30 * 60 * 1000;
export const DEALS_LIMIT = 12;
export const POPULAR_LIMIT = 8;
export const SUGGESTION_LIMIT = 4;
export const CATEGORY_SUGGESTION_LIMIT = 3;

export type ProductListing = { items: Product[]; total: number; typeCounts: Record<string, number> };

export const departmentsQueryOptions = () =>
  queryOptions({
    queryKey: queryKeys.departments(),
    queryFn: ({ signal }) => withAppError(() => api.getDepartments({ signal })),
    staleTime: DEPARTMENTS_STALE_MS,
  });

const selectItems = (page: ProductPage) => page.items;

export function toListing(data: InfiniteData<ProductPage, number>): ProductListing {
  const seen = new Set<string>();
  const items: Product[] = [];
  for (const page of data.pages) {
    for (const product of page.items) {
      if (seen.has(product.id)) continue;
      seen.add(product.id);
      items.push(product);
    }
  }
  const first = data.pages[0];
  return { items, total: first?.total ?? 0, typeCounts: first?.typeCounts ?? {} };
}

export const nextPageParam = (lastPage: ProductPage) =>
  lastPage.page < lastPage.pageCount ? lastPage.page + 1 : undefined;

export function cachedProduct(client: QueryClient, id: string): Product | undefined {
  const lists = client
    .getQueriesData<InfiniteData<ProductPage, number>>({ queryKey: queryKeys.productLists() })
    .flatMap(([, data]) => data?.pages.flatMap((page) => page.items) ?? []);
  const pages = [
    ...client.getQueriesData<ProductPage>({ queryKey: queryKeys.productRails() }),
    ...client.getQueriesData<ProductPage>({ queryKey: queryKeys.productSuggestionLists() }),
  ].flatMap(([, data]) => data?.items ?? []);
  const batches = client
    .getQueriesData<Product[]>({ queryKey: queryKeys.productBatches() })
    .flatMap(([, data]) => data ?? []);
  return [...lists, ...pages, ...batches].find((product) => product.id === id);
}

export const useDepartments = () => useQuery(departmentsQueryOptions());

export function useProducts(query: ProductQuery) {
  const base: ProductQuery = { ...query, page: undefined, pageSize: PAGE_SIZE };
  return useInfiniteQuery({
    queryKey: queryKeys.products(base),
    queryFn: ({ pageParam, signal }) => withAppError(() => api.listProducts({ ...base, page: pageParam }, { signal })),
    initialPageParam: 1,
    getNextPageParam: nextPageParam,
    select: toListing,
  });
}

export function useProduct(id: string) {
  const client = useQueryClient();
  return useQuery<Product | null>({
    queryKey: queryKeys.product(id),
    queryFn: ({ signal }) => withAppError(() => api.getProduct(id, { signal })),
    placeholderData: () => cachedProduct(client, id),
  });
}

export const useProductsByIds = (ids: readonly string[]) =>
  useQuery({
    queryKey: queryKeys.productsByIds(ids),
    queryFn: ({ signal }) => withAppError(() => api.getProducts(ids, { signal })),
    placeholderData: keepPreviousData,
  });

const useProductRail = (query: ProductQuery) =>
  useQuery({
    queryKey: queryKeys.productRail(query),
    queryFn: ({ signal }) => withAppError(() => api.listProducts(query, { signal })),
    select: selectItems,
  });

export const useDeals = (limit = DEALS_LIMIT) => useProductRail({ deals: true, pageSize: limit });

export const usePopularProducts = (limit = POPULAR_LIMIT) => useProductRail({ sort: "reviews", pageSize: limit });

export function useProductSuggestions(q: string) {
  const term = normalizeSearch(q);
  return useQuery({
    queryKey: queryKeys.productSuggestions(term),
    queryFn: ({ signal }) => withAppError(() => api.listProducts({ q: term, pageSize: SUGGESTION_LIMIT }, { signal })),
    enabled: term.length > 0,
    select: selectItems,
    placeholderData: term ? keepPreviousData : undefined,
  });
}

export function useCategorySuggestions(q: string, limit = CATEGORY_SUGGESTION_LIMIT) {
  const term = normalizeSearch(q);
  return useQuery({
    ...departmentsQueryOptions(),
    select: (departments) => matchCategories(departments, term, limit),
  });
}

export function useRefine(q: string) {
  const term = normalizeSearch(q);
  return useQuery({
    queryKey: queryKeys.refine(term),
    queryFn: ({ signal }) => withAppError(() => api.refineSearch(term, { signal })),
    enabled: term.length > 0,
  });
}

export function useTaxonomyTrail(slugs: readonly string[]) {
  return useQuery({
    ...departmentsQueryOptions(),
    select: (departments) => resolveTrail(departments, slugs) ?? null,
  });
}
