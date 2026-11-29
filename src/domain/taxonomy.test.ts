import { mockCatalog } from "@/data/catalog/mock";
import {
  childNodes,
  featuredDepartments,
  findDepartment,
  isTaxonomyPath,
  matchCategories,
  pathLabel,
  resolveTrail,
} from "@/domain/taxonomy";
import type { Department } from "@/domain/types";

let departments: Department[] = [];

beforeAll(async () => {
  departments = await mockCatalog.getDepartments();
});

describe("findDepartment", () => {
  it("finds a department by slug", () => {
    expect(findDepartment(departments, "home")?.name).toBe("Home");
    expect(findDepartment(departments, "nope")).toBeUndefined();
    expect(findDepartment(departments, undefined)).toBeUndefined();
  });

  it("lists the featured departments in taxonomy order", () => {
    expect(featuredDepartments(departments).map((department) => department.slug)).toEqual([
      "electronics",
      "home",
      "apparel",
      "beauty",
      "sports",
      "grocery",
    ]);
  });
});

describe("resolveTrail", () => {
  it("resolves one, two and three levels with a breadcrumb trail", () => {
    expect(resolveTrail(departments, ["electronics"])).toMatchObject({
      department: { slug: "electronics" },
      node: { name: "Electronics", count: 26 },
      trail: [{ label: "Electronics", slugs: ["electronics"] }],
    });
    const audio = resolveTrail(departments, ["electronics", "audio"]);
    expect(audio?.category?.name).toBe("Audio");
    expect(audio?.subcategory).toBeUndefined();
    expect(resolveTrail(departments, ["electronics", "audio", "headphones"])).toMatchObject({
      node: { name: "Headphones", count: 8 },
      trail: [
        { label: "Electronics", slugs: ["electronics"] },
        { label: "Audio", slugs: ["electronics", "audio"] },
        { label: "Headphones", slugs: ["electronics", "audio", "headphones"] },
      ],
    });
  });

  it("rejects unknown slugs, empty paths and paths deeper than three", () => {
    expect(resolveTrail(departments, [])).toBeUndefined();
    expect(resolveTrail(departments, ["electronics", "nope"])).toBeUndefined();
    expect(resolveTrail(departments, ["electronics", "audio", "nope"])).toBeUndefined();
    expect(resolveTrail(departments, ["electronics", "audio", "headphones", "extra"])).toBeUndefined();
    expect(resolveTrail(departments, ["home", "kitchen", "pans"])).toBeUndefined();
  });
});

describe("childNodes", () => {
  it("returns the next level with full slug paths", () => {
    expect(childNodes(departments, []).map((node) => node.slug)).toHaveLength(12);
    expect(childNodes(departments, ["electronics", "audio"])).toEqual([
      { slug: "headphones", name: "Headphones", count: 8, slugs: ["electronics", "audio", "headphones"] },
      { slug: "speakers", name: "Speakers", count: 3, slugs: ["electronics", "audio", "speakers"] },
      { slug: "turntables", name: "Turntables", count: 1, slugs: ["electronics", "audio", "turntables"] },
      { slug: "amplifiers", name: "Amplifiers", count: 2, slugs: ["electronics", "audio", "amplifiers"] },
    ]);
    expect(childNodes(departments, ["home"]).map((node) => node.name)).toEqual([
      "Kitchen",
      "Furniture",
      "Bedding",
      "Lighting",
      "Storage",
    ]);
  });

  it("has nothing below a leaf or an unknown node", () => {
    expect(childNodes(departments, ["electronics", "audio", "headphones"])).toEqual([]);
    expect(childNodes(departments, ["electronics", "cameras"])).toEqual([]);
    expect(childNodes(departments, ["nope"])).toEqual([]);
  });
});

describe("pathLabel", () => {
  it("joins the names along a product's path", () => {
    expect(pathLabel(departments, ["electronics", "audio", "headphones"])).toBe("Electronics / Audio / Headphones");
    expect(pathLabel(departments, ["garden", "plants"])).toBe("Garden / Plants & seeds");
  });

  it("stops at the first unknown slug", () => {
    expect(pathLabel(departments, ["electronics", "audio", "nope"])).toBe("Electronics / Audio");
    expect(pathLabel(departments, ["nope"])).toBe("");
  });
});

describe("matchCategories", () => {
  it("finds categories for the search suggestions with their context and count", () => {
    expect(matchCategories(departments, "head", 3)).toEqual([
      {
        name: "Headphones",
        slugs: ["electronics", "audio", "headphones"],
        context: "in Electronics › Audio",
        count: 8,
      },
    ]);
  });

  it("lists every level, prefix matches first, then taxonomy order", () => {
    expect(matchCategories(departments, "accessories", 5)).toEqual([
      {
        name: "Accessories",
        slugs: ["electronics", "computers", "accessories"],
        context: "in Electronics › Computers",
        count: 1,
      },
      { name: "Accessories", slugs: ["apparel", "accessories"], context: "in Apparel", count: 1 },
      { name: "Desk accessories", slugs: ["office", "desk"], context: "in Office", count: 1 },
    ]);
    expect(matchCategories(departments, "home", 3)[0]).toEqual({
      name: "Home",
      slugs: ["home"],
      context: "Department",
      count: 6,
    });
  });

  it("treats a trailing s as optional and every term as required", () => {
    expect(matchCategories(departments, "kitchens").map((match) => match.name)).toEqual(["Kitchen"]);
    expect(matchCategories(departments, "outdoor furniture").map((match) => match.name)).toEqual(["Outdoor furniture"]);
  });

  it("respects the limit and skips blank queries and empty nodes", () => {
    expect(matchCategories(departments, "o", 2)).toHaveLength(2);
    expect(matchCategories(departments, "   ")).toEqual([]);
    expect(matchCategories(departments, "head", 0)).toEqual([]);
    const empty = departments.map((department) => ({ ...department, count: 0 }));
    expect(matchCategories(empty, "home")).toEqual([]);
  });
});

describe("isTaxonomyPath", () => {
  it("accepts one to three slug segments", () => {
    expect(isTaxonomyPath(["electronics", "audio", "headphones"])).toBe(true);
    expect(isTaxonomyPath([])).toBe(false);
    expect(isTaxonomyPath(["a", "b", "c", "d"])).toBe(false);
    expect(isTaxonomyPath(["Electronics"])).toBe(false);
    expect(isTaxonomyPath(["a/b"])).toBe(false);
  });
});
