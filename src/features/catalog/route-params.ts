import { DEFAULT_SORT, encodeFilters, type CatalogFilters } from "@/domain/catalog-query";
import type { SortKey } from "@/domain/types";

export type ListingState = { sort: SortKey; filters: CatalogFilters };

type ListingParams = { sort: SortKey | undefined; filters: string | undefined };

export function listingParams({ sort, filters }: ListingState): ListingParams {
  const encoded = encodeFilters(filters);
  return { sort: sort === DEFAULT_SORT ? undefined : sort, filters: encoded === "" ? undefined : encoded };
}

export function toSlugs(value: unknown): string[] {
  const parts: unknown[] = Array.isArray(value) ? value : typeof value === "string" ? value.split("/") : [];
  return parts.filter((part): part is string => typeof part === "string" && part.length > 0);
}
