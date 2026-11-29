import { z } from "zod";

import { isAppError } from "@/data/errors";
import { request } from "@/data/http";
import { canonicalQuery } from "@/domain/catalog-query";
import { isProductId, PRODUCT_ID } from "@/domain/product";
import { isTaxonomyPath } from "@/domain/taxonomy";
import type { Product, ProductPage, ProductQuery } from "@/domain/types";
import { fromCents, toCents } from "@/lib/format";
import { normalizeSearch } from "@/lib/search";
import { joinUrl } from "@/lib/url";

import type { CatalogSource } from "./source";

export type RemoteCatalogConfig = { apiUrl: string };

export const MAX_BATCH_IDS = 100;

const count = z.number().int().nonnegative();

const cents = z.number().int().nonnegative();

const productSchema = z.object({
  id: z.string().regex(PRODUCT_ID),
  name: z.string(),
  brand: z.string(),
  priceCents: cents,
  compareAtCents: cents.nullable(),
  rating: z.number().min(0).max(5),
  reviewCount: count,
  path: z.array(z.string()).min(2).max(3),
  colours: z.array(z.object({ name: z.string(), hex: z.string() })),
  imageUrl: z.string().nullish(),
  status: z.enum(["active", "archived"]),
  stock: count,
});

type ApiProduct = z.infer<typeof productSchema>;

const productListSchema = z.object({
  items: z.array(productSchema),
  total: count,
  page: z.number().int().positive(),
  pageCount: z.number().int().positive(),
  facets: z.object({ types: z.record(z.string(), count) }),
});

const batchSchema = z.object({ items: z.array(productSchema) });

const nodeSchema = z.object({ slug: z.string(), name: z.string(), count });

const departmentsSchema = z.object({
  departments: z.array(
    nodeSchema.extend({
      featured: z.boolean(),
      categories: z.array(nodeSchema.extend({ subcategories: z.array(nodeSchema) })),
    })
  ),
});

const refineSchema = z.object({ departments: z.array(nodeSchema) });

const emptyPage = (): ProductPage => ({ items: [], total: 0, page: 1, pageCount: 1, typeCounts: {} });

export function productListSearch(query: ProductQuery) {
  const { q, path, types, min, max, rating, deals, sort, page, pageSize } = canonicalQuery(query);
  const search = new URLSearchParams();
  if (q) search.set("q", q);
  if (path) search.set("path", path.join("/"));
  for (const type of types ?? []) search.append("type", type);
  if (min !== undefined) search.set("min", String(toCents(min)));
  if (max !== undefined) search.set("max", String(toCents(max)));
  if (rating !== undefined) search.set("rating", String(rating));
  if (deals) search.set("deals", "1");
  if (sort) search.set("sort", sort);
  if (page !== undefined) search.set("page", String(page));
  if (pageSize !== undefined) search.set("pageSize", String(pageSize));
  return search;
}

const chunks = <T>(items: readonly T[], size: number) =>
  Array.from({ length: Math.ceil(items.length / size) }, (_, index) => items.slice(index * size, (index + 1) * size));

function resolveImageUrl(raw: string | null | undefined, apiUrl: string) {
  if (!raw?.trim()) return undefined;
  try {
    const url = new URL(raw.trim(), `${apiUrl}/`);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : undefined;
  } catch {
    return undefined;
  }
}

export function createRemoteCatalog({ apiUrl }: RemoteCatalogConfig): CatalogSource {
  const endpoint = (path: string) => joinUrl(apiUrl, `/api/catalog${path}`);

  const toProduct = (product: ApiProduct): Product => {
    const image = resolveImageUrl(product.imageUrl, apiUrl);
    return {
      id: product.id,
      name: product.name,
      brand: product.brand,
      price: fromCents(product.priceCents),
      ...(product.compareAtCents === null ? {} : { compareAt: fromCents(product.compareAtCents) }),
      rating: product.rating,
      reviews: product.reviewCount,
      path: product.path,
      colours: product.colours,
      ...(image ? { imageUrl: image } : {}),
      status: product.status,
      stock: product.stock,
    };
  };

  return {
    async getDepartments(options) {
      const { data } = await request({
        url: endpoint("/departments"),
        schema: departmentsSchema,
        signal: options?.signal,
      });
      return data.departments;
    },

    async listProducts(query, options) {
      if (query.path && query.path.length > 0 && !isTaxonomyPath(query.path)) return emptyPage();
      const { data } = await request({
        url: endpoint("/products"),
        query: productListSearch(query),
        schema: productListSchema,
        signal: options?.signal,
      });
      return {
        items: data.items.map(toProduct),
        total: data.total,
        page: data.page,
        pageCount: data.pageCount,
        typeCounts: data.facets.types,
      };
    },

    async getProduct(id, options) {
      if (!isProductId(id)) return null;
      try {
        const { data } = await request({
          url: endpoint(`/products/${encodeURIComponent(id)}`),
          schema: productSchema,
          signal: options?.signal,
        });
        return toProduct(data);
      } catch (error) {
        if (isAppError(error, "not_found")) return null;
        throw error;
      }
    },

    async getProducts(ids, options) {
      const unique = [...new Set(ids)].filter(isProductId);
      const answers = await Promise.all(
        chunks(unique, MAX_BATCH_IDS).map((batch) =>
          request({
            url: endpoint("/products/batch"),
            query: new URLSearchParams({ ids: batch.join(",") }),
            schema: batchSchema,
            signal: options?.signal,
          })
        )
      );
      const found = new Map(answers.flatMap(({ data }) => data.items).map((item) => [item.id, toProduct(item)]));
      return unique.flatMap((id) => found.get(id) ?? []);
    },

    async refineSearch(q, options) {
      const term = normalizeSearch(q);
      if (!term) return [];
      const { data } = await request({
        url: endpoint("/search/refine"),
        query: new URLSearchParams({ q: term }),
        schema: refineSchema,
        signal: options?.signal,
      });
      return data.departments;
    },
  };
}
