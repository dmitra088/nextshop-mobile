import { MOCK_PRODUCTS } from "@/data/mock/catalog";
import { MOCK_TAXONOMY, type SeedDepartment } from "@/data/mock/taxonomy";
import { runCatalogQuery, searchTextOf } from "@/domain/catalog-query";
import { isProductId } from "@/domain/product";
import type { Department, DepartmentMatch, Product } from "@/domain/types";
import { matchesTerms, normalizeSearch, searchTerms } from "@/lib/search";

import type { CatalogSource } from "./source";

function countProducts(products: readonly Product[]) {
  const counts = new Map<string, number>();
  for (const product of products) {
    if (product.status !== "active") continue;
    for (let depth = 1; depth <= product.path.length; depth += 1) {
      const key = product.path.slice(0, depth).join("/");
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }
  return counts;
}

export function withCounts(taxonomy: readonly SeedDepartment[], products: readonly Product[]): Department[] {
  const counts = countProducts(products);
  const countOf = (...slugs: string[]) => counts.get(slugs.join("/")) ?? 0;
  return taxonomy.map((department) => ({
    slug: department.slug,
    name: department.name,
    featured: department.featured,
    count: countOf(department.slug),
    categories: department.categories.map((category) => ({
      slug: category.slug,
      name: category.name,
      count: countOf(department.slug, category.slug),
      subcategories: category.subcategories.map((subcategory) => ({
        slug: subcategory.slug,
        name: subcategory.name,
        count: countOf(department.slug, category.slug, subcategory.slug),
      })),
    })),
  }));
}

export function createMockCatalog(
  products: readonly Product[] = MOCK_PRODUCTS,
  taxonomy: readonly SeedDepartment[] = MOCK_TAXONOMY
): CatalogSource {
  const departments = withCounts(taxonomy, products);
  const byId = new Map(products.map((product) => [product.id, product]));

  const refine = (q: string): DepartmentMatch[] => {
    const terms = searchTerms(normalizeSearch(q));
    if (terms.length === 0) return [];
    const matched = products.filter(
      (product) => product.status === "active" && matchesTerms(searchTextOf(product, departments), terms)
    );
    return departments.flatMap((department) => {
      const count = matched.filter((product) => product.path[0] === department.slug).length;
      return count > 0 ? [{ slug: department.slug, name: department.name, count }] : [];
    });
  };

  return {
    getDepartments: async () => departments,
    listProducts: async (query) => runCatalogQuery(products, query, departments),
    getProduct: async (id) => (isProductId(id) ? (byId.get(id) ?? null) : null),
    getProducts: async (ids) => [...new Set(ids)].flatMap((id) => byId.get(id) ?? []),
    refineSearch: async (q) => refine(q),
  };
}

export const mockCatalog = createMockCatalog();
