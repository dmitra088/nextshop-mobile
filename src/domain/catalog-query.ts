import { toCents } from "@/lib/format";
import { firstParam } from "@/lib/params";
import { matchesTerms, MAX_SEARCH_LENGTH, searchTerms } from "@/lib/search";

import type { Department, Product, ProductPage, ProductQuery, ProductSort, SortKey } from "./types";

export const PAGE_SIZE = 12;
export const MAX_PAGE_SIZE = 48;
export const MAX_TYPES = 20;
export const MAX_TYPE_LENGTH = 50;
export const MAX_RATING = 5;

export const SORT_OPTIONS = [
  { value: "relevance", label: "Most relevant" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "rating", label: "Customer rating" },
  { value: "newest", label: "Newest" },
] as const satisfies readonly { value: SortKey; label: string }[];

export const DEFAULT_SORT: SortKey = "relevance";

const PRODUCT_SORTS: readonly ProductSort[] = [...SORT_OPTIONS.map((option) => option.value), "reviews"];

export function parseSort(raw: unknown): SortKey {
  const value = firstParam(raw);
  return SORT_OPTIONS.find((option) => option.value === value)?.value ?? DEFAULT_SORT;
}

export const sortLabel = (sort: SortKey) =>
  SORT_OPTIONS.find((option) => option.value === sort)?.label ?? SORT_OPTIONS[0].label;

export type CatalogFilters = { types: string[]; min?: number; max?: number; rating?: number; deals: boolean };

export const emptyFilters = (): CatalogFilters => ({ types: [], deals: false });

const TYPE_SLUG = /^[a-z0-9-]{1,50}$/;

const isTypeSlug = (value: string) => TYPE_SLUG.test(value);

const positive = (value: number | undefined) =>
  value !== undefined && Number.isFinite(value) && value > 0 ? value : undefined;

const priceFilter = (dollars: number | undefined) => {
  const value = positive(dollars);
  if (value === undefined) return undefined;
  const cents = toCents(value);
  return Number.isSafeInteger(cents) && cents >= 1 ? value : undefined;
};

const ratingFilter = (rating: number | undefined) => {
  const value = positive(rating);
  return value !== undefined && value <= MAX_RATING ? value : undefined;
};

export const uniqueTypes = (types: readonly string[]) =>
  [...new Set(types.filter((type) => type.length > 0 && type.length <= MAX_TYPE_LENGTH))].slice(0, MAX_TYPES);

const numberToken = (raw: string) => (raw.trim() === "" ? undefined : Number(raw));

export function encodeFilters(filters: CatalogFilters): string {
  const tokens: string[] = [];
  if (filters.deals) tokens.push("deals");
  const rating = ratingFilter(filters.rating);
  if (rating !== undefined) tokens.push(`rating:${rating}`);
  const min = priceFilter(filters.min);
  if (min !== undefined) tokens.push(`min:${min}`);
  const max = priceFilter(filters.max);
  if (max !== undefined) tokens.push(`max:${max}`);
  for (const type of uniqueTypes(filters.types.filter(isTypeSlug))) tokens.push(`type:${type}`);
  return tokens.join(",");
}

const canonicalFilters = (filters: CatalogFilters) => encodeFilters({ ...filters, types: [...filters.types].sort() });

export const sameFilters = (a: CatalogFilters, b: CatalogFilters) => canonicalFilters(a) === canonicalFilters(b);

export function decodeFilters(raw: unknown): CatalogFilters {
  const filters = emptyFilters();
  const value = Array.isArray(raw) ? raw.filter((part) => typeof part === "string").join(",") : raw;
  if (typeof value !== "string") return filters;
  const types: string[] = [];
  for (const token of value.split(",")) {
    const separator = token.indexOf(":");
    const key = (separator === -1 ? token : token.slice(0, separator)).trim().toLowerCase();
    const argument = separator === -1 ? "" : token.slice(separator + 1).trim();
    if (key === "deals" && argument === "") filters.deals = true;
    else if (key === "rating") filters.rating = ratingFilter(numberToken(argument)) ?? filters.rating;
    else if (key === "min") filters.min = priceFilter(numberToken(argument)) ?? filters.min;
    else if (key === "max") filters.max = priceFilter(numberToken(argument)) ?? filters.max;
    else if (key === "type" && isTypeSlug(argument.toLowerCase())) types.push(argument.toLowerCase());
  }
  filters.types = uniqueTypes(types);
  return filters;
}

export const activeFilterCount = (filters: CatalogFilters) =>
  filters.types.length +
  (filters.min !== undefined || filters.max !== undefined ? 1 : 0) +
  (filters.rating !== undefined ? 1 : 0) +
  (filters.deals ? 1 : 0);

export const filtersToQuery = (filters: CatalogFilters): ProductQuery => ({
  types: filters.types,
  min: filters.min,
  max: filters.max,
  rating: filters.rating,
  deals: filters.deals,
});

const clampInteger = (value: number | undefined, min: number, max: number) => {
  if (value === undefined || !Number.isFinite(value)) return undefined;
  return Math.min(max, Math.max(min, Math.floor(value)));
};

export function canonicalQuery(query: ProductQuery): ProductQuery {
  const q = query.q?.trim().slice(0, MAX_SEARCH_LENGTH).trim();
  const types = uniqueTypes(query.types ?? []).sort();
  const min = priceFilter(query.min);
  const max = priceFilter(query.max);
  const rating = positive(query.rating);
  const page = clampInteger(query.page, 1, Number.MAX_SAFE_INTEGER);
  const pageSize = clampInteger(query.pageSize, 1, MAX_PAGE_SIZE);
  const sort = query.sort && PRODUCT_SORTS.includes(query.sort) && query.sort !== DEFAULT_SORT ? query.sort : undefined;
  return {
    ...(q ? { q } : {}),
    ...(query.path && query.path.length > 0 ? { path: [...query.path] } : {}),
    ...(types.length > 0 ? { types } : {}),
    ...(min !== undefined ? { min } : {}),
    ...(max !== undefined ? { max } : {}),
    ...(rating !== undefined ? { rating } : {}),
    ...(query.deals ? { deals: true } : {}),
    ...(sort ? { sort } : {}),
    ...(page !== undefined && page > 1 ? { page } : {}),
    ...(pageSize !== undefined ? { pageSize } : {}),
  };
}

export function searchTextOf(product: Pick<Product, "name" | "brand" | "path">, departments: readonly Department[]) {
  const [departmentSlug, categorySlug, subcategorySlug] = product.path;
  const department = departments.find((node) => node.slug === departmentSlug);
  const category = department?.categories.find((node) => node.slug === categorySlug);
  const subcategory = category?.subcategories.find((node) => node.slug === subcategorySlug);
  return [product.name, product.brand, department?.name, category?.name, subcategory?.name]
    .filter((part): part is string => !!part)
    .join(" ")
    .toLowerCase();
}

export const matchesQuery = (
  product: Pick<Product, "name" | "brand" | "path">,
  q: string,
  departments: readonly Department[]
) => matchesTerms(searchTextOf(product, departments), searchTerms(q));

const byId = (a: Product, b: Product) => Number(a.id) - Number(b.id);

const COMPARATORS: Record<ProductSort, (a: Product, b: Product) => number> = {
  relevance: byId,
  "price-asc": (a, b) => toCents(a.price) - toCents(b.price) || byId(a, b),
  "price-desc": (a, b) => toCents(b.price) - toCents(a.price) || byId(a, b),
  rating: (a, b) => b.rating - a.rating || b.reviews - a.reviews || byId(a, b),
  newest: (a, b) => byId(b, a),
  reviews: (a, b) => b.reviews - a.reviews || byId(a, b),
};

function comparatorFor(sort: ProductSort, q: string | undefined) {
  if (sort !== "relevance" || !q) return COMPARATORS[sort];
  const needle = q.toLowerCase();
  const boost = (product: Product) => (product.name.toLowerCase().includes(needle) ? 1 : 0);
  return (a: Product, b: Product) => boost(b) - boost(a) || byId(a, b);
}

const underPath = (product: Product, path: readonly string[]) =>
  path.every((slug, index) => product.path[index] === slug);

function typeCountsOf(products: readonly Product[]) {
  const counts: Record<string, number> = {};
  for (const product of products) {
    const type = product.path[2];
    if (type !== undefined) counts[type] = (counts[type] ?? 0) + 1;
  }
  return counts;
}

export function runCatalogQuery(
  products: readonly Product[],
  query: ProductQuery,
  departments: readonly Department[]
): ProductPage {
  const {
    q,
    path = [],
    types,
    min,
    max,
    rating,
    deals,
    sort = DEFAULT_SORT,
    page = 1,
    pageSize = PAGE_SIZE,
  } = canonicalQuery(query);
  const terms = searchTerms(q ?? "");
  const base = products.filter(
    (product) =>
      product.status === "active" &&
      underPath(product, path) &&
      matchesTerms(searchTextOf(product, departments), terms) &&
      (min === undefined || toCents(product.price) >= toCents(min)) &&
      (max === undefined || toCents(product.price) <= toCents(max)) &&
      (rating === undefined || product.rating >= rating) &&
      (!deals || product.compareAt !== undefined)
  );
  const listed = types
    ? base.filter((product) => {
        const type = product.path[2];
        return type !== undefined && types.includes(type);
      })
    : base;
  const sorted = [...listed].sort(comparatorFor(sort, q));
  const pageCount = Math.max(1, Math.ceil(sorted.length / pageSize));
  const current = Math.min(page, pageCount);
  return {
    items: sorted.slice((current - 1) * pageSize, current * pageSize),
    total: sorted.length,
    page: current,
    pageCount,
    typeCounts: typeCountsOf(base),
  };
}
