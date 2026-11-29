import { matchesTerms, searchTerms } from "@/lib/search";

import type { Category, Department, Subcategory, TaxonomyNode } from "./types";

export const MAX_TAXONOMY_DEPTH = 3;

const SLUG = /^[a-z0-9-]{1,50}$/;

export type TrailNode = { label: string; slugs: string[] };

export type ResolvedTrail = {
  department: Department;
  category?: Category;
  subcategory?: Subcategory;
  node: TaxonomyNode;
  trail: TrailNode[];
};

export type TaxonomyChild = TaxonomyNode & { slugs: string[] };

export type CategoryMatch = { name: string; slugs: string[]; context: string; count: number };

export const DEPARTMENT_CONTEXT = "Department";

export const isTaxonomyPath = (slugs: readonly string[]) =>
  slugs.length >= 1 && slugs.length <= MAX_TAXONOMY_DEPTH && slugs.every((slug) => SLUG.test(slug));

export const findDepartment = (departments: readonly Department[], slug: string | undefined) =>
  slug === undefined ? undefined : departments.find((department) => department.slug === slug);

export const featuredDepartments = (departments: readonly Department[]) =>
  departments.filter((department) => department.featured);

export function resolveTrail(departments: readonly Department[], slugs: readonly string[]): ResolvedTrail | undefined {
  const [departmentSlug, categorySlug, subcategorySlug, ...rest] = slugs;
  if (rest.length > 0) return undefined;
  const department = findDepartment(departments, departmentSlug);
  if (!department) return undefined;
  const trail: TrailNode[] = [{ label: department.name, slugs: [department.slug] }];
  if (categorySlug === undefined) return { department, node: department, trail };

  const category = department.categories.find((node) => node.slug === categorySlug);
  if (!category) return undefined;
  trail.push({ label: category.name, slugs: [department.slug, category.slug] });
  if (subcategorySlug === undefined) return { department, category, node: category, trail };

  const subcategory = category.subcategories.find((node) => node.slug === subcategorySlug);
  if (!subcategory) return undefined;
  trail.push({ label: subcategory.name, slugs: [department.slug, category.slug, subcategory.slug] });
  return { department, category, subcategory, node: subcategory, trail };
}

const child = (node: TaxonomyNode, parent: readonly string[]): TaxonomyChild => ({
  slug: node.slug,
  name: node.name,
  count: node.count,
  slugs: [...parent, node.slug],
});

export function childNodes(departments: readonly Department[], slugs: readonly string[]): TaxonomyChild[] {
  if (slugs.length === 0) return departments.map((department) => child(department, []));
  const resolved = resolveTrail(departments, slugs);
  if (!resolved || resolved.subcategory) return [];
  const parent = resolved.trail[resolved.trail.length - 1]?.slugs ?? [];
  const nodes: readonly TaxonomyNode[] = resolved.category
    ? resolved.category.subcategories
    : resolved.department.categories;
  return nodes.map((node) => child(node, parent));
}

export function pathLabel(departments: readonly Department[], slugs: readonly string[]) {
  const labels: string[] = [];
  for (let depth = 1; depth <= Math.min(slugs.length, MAX_TAXONOMY_DEPTH); depth += 1) {
    const resolved = resolveTrail(departments, slugs.slice(0, depth));
    if (!resolved) break;
    labels.push(resolved.node.name);
  }
  return labels.join(" / ");
}

type RankedMatch = { match: CategoryMatch; rank: number; order: number };

export function matchCategories(departments: readonly Department[], q: string, limit = 3): CategoryMatch[] {
  const terms = searchTerms(q);
  if (terms.length === 0 || limit <= 0) return [];
  const prefix = q.trim().toLowerCase();
  const ranked: RankedMatch[] = [];
  const consider = (node: TaxonomyNode, slugs: string[], context: string) => {
    const name = node.name.toLowerCase();
    if (node.count === 0 || !matchesTerms(name, terms)) return;
    ranked.push({
      match: { name: node.name, slugs, context, count: node.count },
      rank: name.startsWith(prefix) ? 0 : 1,
      order: ranked.length,
    });
  };
  for (const department of departments) {
    consider(department, [department.slug], DEPARTMENT_CONTEXT);
    for (const category of department.categories) {
      consider(category, [department.slug, category.slug], `in ${department.name}`);
      for (const subcategory of category.subcategories) {
        consider(
          subcategory,
          [department.slug, category.slug, subcategory.slug],
          `in ${department.name} › ${category.name}`
        );
      }
    }
  }
  return ranked
    .sort((a, b) => a.rank - b.rank || a.order - b.order)
    .slice(0, limit)
    .map((entry) => entry.match);
}
