import { mockCatalog } from "@/data/catalog/mock";
import { MOCK_PRODUCTS } from "@/data/mock/catalog";
import {
  activeFilterCount,
  canonicalQuery,
  decodeFilters,
  emptyFilters,
  encodeFilters,
  filtersToQuery,
  matchesQuery,
  parseSort,
  runCatalogQuery,
  sameFilters,
  SORT_OPTIONS,
  sortLabel,
} from "@/domain/catalog-query";
import type { Department, Product, ProductQuery } from "@/domain/types";

let departments: Department[] = [];

beforeAll(async () => {
  departments = await mockCatalog.getDepartments();
});

const product = (id: string): Product => {
  const found = MOCK_PRODUCTS.find((entry) => entry.id === id);
  if (!found) throw new Error(`No mock product ${id}`);
  return found;
};

const ids = (query: ProductQuery) => runCatalogQuery(MOCK_PRODUCTS, query, departments).items.map((item) => item.id);

describe("sorting options", () => {
  it("lists the five sorts with the web's labels", () => {
    expect(SORT_OPTIONS.map((option) => option.label)).toEqual([
      "Most relevant",
      "Price: low to high",
      "Price: high to low",
      "Customer rating",
      "Newest",
    ]);
    expect(sortLabel("rating")).toBe("Customer rating");
  });

  it("parses the sort route param tolerantly", () => {
    expect(parseSort("price-asc")).toBe("price-asc");
    expect(parseSort(["newest", "rating"])).toBe("newest");
    expect(parseSort("reviews")).toBe("relevance");
    expect(parseSort("constructor")).toBe("relevance");
    expect(parseSort(undefined)).toBe("relevance");
  });
});

describe("filters codec", () => {
  it("encodes filters as one compact param", () => {
    expect(encodeFilters({ types: ["headphones"], min: 50, max: 200, rating: 4, deals: true })).toBe(
      "deals,rating:4,min:50,max:200,type:headphones"
    );
    expect(encodeFilters(emptyFilters())).toBe("");
    expect(encodeFilters({ types: ["speakers", "speakers", "Bad Slug"], deals: false, min: 0 })).toBe("type:speakers");
  });

  it("round-trips through decode", () => {
    const filters = { types: ["headphones", "speakers"], min: 49.99, max: 200, rating: 3, deals: true };
    expect(decodeFilters(encodeFilters(filters))).toEqual(filters);
  });

  it("tolerates junk input", () => {
    expect(decodeFilters(undefined)).toEqual(emptyFilters());
    expect(decodeFilters(42)).toEqual(emptyFilters());
    expect(decodeFilters("")).toEqual(emptyFilters());
    expect(decodeFilters("deals:yes,rating:9,rating:-1,min:abc,max:,type:,type:../x,price:5,,")).toEqual(
      emptyFilters()
    );
    expect(decodeFilters(" DEALS , Type:Headphones,type:headphones,min:10,min:20 ")).toEqual({
      types: ["headphones"],
      min: 20,
      deals: true,
    });
    expect(decodeFilters(["deals", "type:speakers"])).toEqual({ types: ["speakers"], deals: true });
  });

  it("treats filters as the same whatever order the types were ticked in", () => {
    const filters = { types: ["headphones", "speakers"], max: 200, deals: false };
    expect(sameFilters(filters, { types: ["speakers", "headphones"], max: 200, deals: false })).toBe(true);
    expect(sameFilters(emptyFilters(), { types: [], min: 0, deals: false })).toBe(true);
    expect(sameFilters(filters, { ...filters, types: ["headphones"] })).toBe(false);
    expect(sameFilters(filters, { ...filters, max: 150 })).toBe(false);
    expect(sameFilters(filters, { ...filters, deals: true })).toBe(false);
  });

  it("counts active filters and maps them to a query", () => {
    expect(activeFilterCount({ types: ["a", "b"], min: 5, max: 10, rating: 4, deals: true })).toBe(5);
    expect(activeFilterCount(emptyFilters())).toBe(0);
    expect(filtersToQuery({ types: ["headphones"], rating: 4, deals: true })).toEqual({
      types: ["headphones"],
      min: undefined,
      max: undefined,
      rating: 4,
      deals: true,
    });
  });
});

describe("canonicalQuery", () => {
  it("drops defaults, sorts types and clamps paging", () => {
    expect(
      canonicalQuery({
        q: "  lamp ",
        path: [],
        types: ["b", "a", "a"],
        min: 0,
        rating: Number.NaN,
        deals: false,
        sort: "relevance",
        page: 1,
        pageSize: 500,
      })
    ).toEqual({ q: "lamp", types: ["a", "b"], pageSize: 48 });
    expect(canonicalQuery({ page: 2.7, pageSize: 0 })).toEqual({ page: 2, pageSize: 1 });
  });
});

describe("matchesQuery", () => {
  it("needs every term in the name, brand or taxonomy labels", () => {
    const monitor = product("1");
    expect(matchesQuery(monitor, "studio monitor", departments)).toBe(true);
    expect(matchesQuery(monitor, "aurelis", departments)).toBe(true);
    expect(matchesQuery(monitor, "electronics audio", departments)).toBe(true);
    expect(matchesQuery(monitor, "studio speaker", departments)).toBe(false);
  });

  it("treats a trailing s as optional", () => {
    expect(matchesQuery(product("3"), "headphones", departments)).toBe(true);
    expect(matchesQuery(product("27"), "skillets", departments)).toBe(true);
    expect(matchesQuery(product("27"), "SKILLET", departments)).toBe(true);
  });
});

describe("runCatalogQuery", () => {
  it("scopes to a taxonomy path", () => {
    expect(runCatalogQuery(MOCK_PRODUCTS, { path: ["electronics", "audio", "speakers"] }, departments).total).toBe(3);
    expect(runCatalogQuery(MOCK_PRODUCTS, { path: ["electronics"] }, departments).total).toBe(26);
    expect(runCatalogQuery(MOCK_PRODUCTS, { path: ["nope"] }, departments).total).toBe(0);
  });

  it("boosts names containing the whole query when sorting by relevance", () => {
    expect(ids({ q: "headphone" })).toEqual(["3", "7", "14", "1", "2", "4", "5", "6", "8"]);
  });

  it("sorts by price, rating, newest and most reviews", () => {
    const scope = { path: ["electronics", "audio", "headphones"] };
    expect(ids({ ...scope, sort: "price-asc" })).toEqual(["6", "2", "5", "8", "7", "1", "4", "3"]);
    expect(ids({ ...scope, sort: "rating" })).toEqual(["2", "7", "1", "4", "3", "5", "6", "8"]);
    expect(ids({ ...scope, sort: "newest" })).toEqual(["8", "7", "6", "5", "4", "3", "2", "1"]);
    expect(ids({ sort: "reviews", pageSize: 8 })).toEqual(["2", "38", "15", "19", "20", "49", "44", "25"]);
  });

  it("filters by price, rating and deals", () => {
    expect(ids({ path: ["electronics", "audio"], min: 100, max: 200 })).toEqual(["5", "7", "8", "14"]);
    expect(ids({ path: ["electronics", "audio"], rating: 4.7 })).toEqual(["2", "7", "13"]);
    expect(ids({ deals: true, pageSize: 48 })).toEqual(["1", "9", "11", "16", "23", "30", "34", "45", "68"]);
  });

  it("counts types over every filter but type", () => {
    const page = runCatalogQuery(
      MOCK_PRODUCTS,
      { path: ["electronics", "audio"], types: ["speakers"], max: 300 },
      departments
    );
    expect(page.items.map((item) => item.id)).toEqual(["10", "11"]);
    expect(page.total).toBe(2);
    expect(page.typeCounts).toEqual({ headphones: 6, speakers: 2, amplifiers: 1 });
  });

  it("pages twelve at a time and clamps a page past the end", () => {
    const first = runCatalogQuery(MOCK_PRODUCTS, { path: ["electronics"] }, departments);
    expect(first).toMatchObject({ total: 26, page: 1, pageCount: 3 });
    expect(first.items).toHaveLength(12);
    const last = runCatalogQuery(MOCK_PRODUCTS, { path: ["electronics"], page: 3 }, departments);
    expect(last.items.map((item) => item.id)).toEqual(["25", "26"]);
    expect(runCatalogQuery(MOCK_PRODUCTS, { path: ["electronics"], page: 99 }, departments).page).toBe(3);
    expect(runCatalogQuery(MOCK_PRODUCTS, { q: "zzzz" }, departments)).toEqual({
      items: [],
      total: 0,
      page: 1,
      pageCount: 1,
      typeCounts: {},
    });
  });

  it("leaves archived products out", () => {
    const archived = MOCK_PRODUCTS.map((entry) =>
      entry.id === "2" ? { ...entry, status: "archived" as const } : entry
    );
    expect(
      runCatalogQuery(archived, { path: ["electronics", "audio", "headphones"] }, departments).items.map(
        (item) => item.id
      )
    ).not.toContain("2");
  });
});
