import { DEFAULT_SORT, encodeFilters, type CatalogFilters } from "@/domain/catalog-query";
import type { SortKey } from "@/domain/types";

export type ListingState = { sort: SortKey; filters: CatalogFilters };

type ListingParams = { sort?: SortKey; filters?: string };

export function listingParams({ sort, filters }: ListingState): ListingParams {
  const encoded = encodeFilters(filters);
  return { ...(sort === DEFAULT_SORT ? {} : { sort }), ...(encoded ? { filters: encoded } : {}) };
}

export function toSlugs(value: unknown): string[] {
  const parts: unknown[] = Array.isArray(value) ? value : typeof value === "string" ? value.split("/") : [];
  return parts.filter((part): part is string => typeof part === "string" && part.length > 0);
}

export const sameSlugs = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((slug, index) => slug === b[index]);
