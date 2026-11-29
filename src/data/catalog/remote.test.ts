import { createRemoteCatalog, productListSearch } from "@/data/catalog/remote";
import { isAppError } from "@/data/errors";

const fetchMock = jest.fn<Promise<Response>, Parameters<typeof fetch>>();

const reply = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

const apiProduct = (id: string, overrides: Record<string, unknown> = {}) => ({
  id,
  name: `Product ${id}`,
  brand: "Harlow",
  priceCents: 24800,
  compareAtCents: 29900,
  currency: "USD",
  rating: 4.4,
  reviewCount: 1284,
  path: ["electronics", "audio", "headphones"],
  colours: [{ name: "Matte black", hex: "#171717" }],
  imageUrl: null,
  status: "active",
  stock: 100,
  ...overrides,
});

const catalog = createRemoteCatalog({ apiUrl: "https://shop.test" });

const requestedUrls = () => fetchMock.mock.calls.map(([input]) => new URL(String(input)));

const lastUrl = () => {
  const urls = requestedUrls();
  const url = urls[urls.length - 1];
  if (!url) throw new Error("fetch was not called");
  return url;
};

async function failure(promise: Promise<unknown>) {
  try {
    await promise;
  } catch (error) {
    if (isAppError(error)) return error;
    throw error;
  }
  throw new Error("Expected the call to fail");
}

beforeEach(() => {
  jest.spyOn(globalThis, "fetch").mockImplementation(fetchMock);
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe("productListSearch", () => {
  it("maps a query exactly like the web client", () => {
    const search = productListSearch({
      q: "  head phones  ",
      path: ["electronics", "audio"],
      types: ["speakers", "headphones", "speakers", ""],
      min: 49.99,
      max: 200,
      rating: 4,
      deals: true,
      sort: "price-asc",
      page: 3,
      pageSize: 60,
    });
    expect(search.get("q")).toBe("head phones");
    expect(search.get("path")).toBe("electronics/audio");
    expect(search.getAll("type")).toEqual(["headphones", "speakers"]);
    expect(search.get("min")).toBe("4999");
    expect(search.get("max")).toBe("20000");
    expect(search.get("rating")).toBe("4");
    expect(search.get("deals")).toBe("1");
    expect(search.get("sort")).toBe("price-asc");
    expect(search.get("page")).toBe("3");
    expect(search.get("pageSize")).toBe("48");
  });

  it("leaves out defaults and values the API would reject", () => {
    const search = productListSearch({ q: " ", min: 0, max: -5, rating: Number.NaN, sort: "relevance", page: 1 });
    expect(search.toString()).toBe("");
    expect(productListSearch({ q: "x".repeat(140) }).get("q")).toHaveLength(100);
    expect(productListSearch({ sort: "reviews", pageSize: 8 }).toString()).toBe("sort=reviews&pageSize=8");
  });
});

describe("remote catalog", () => {
  it("reads the departments with names, featured flags and counts", async () => {
    const departments = [
      {
        slug: "electronics",
        name: "Electronics",
        featured: true,
        count: 26,
        categories: [
          {
            slug: "audio",
            name: "Audio",
            count: 14,
            subcategories: [{ slug: "headphones", name: "Headphones", count: 8 }],
          },
        ],
      },
    ];
    fetchMock.mockResolvedValue(reply(200, { departments }));
    expect(await catalog.getDepartments()).toEqual(departments);
    expect(lastUrl().toString()).toBe("https://shop.test/api/catalog/departments");
  });

  it("lists products in dollars with the type facet counts", async () => {
    fetchMock.mockResolvedValue(
      reply(200, {
        items: [
          apiProduct("1"),
          apiProduct("2", { compareAtCents: null, colours: [], imageUrl: "/images/2.jpg?w=300" }),
        ],
        total: 14,
        page: 1,
        pageCount: 2,
        facets: { types: { headphones: 8, speakers: 3 } },
      })
    );
    const page = await catalog.listProducts({ path: ["electronics", "audio"], types: ["headphones"], pageSize: 12 });
    expect(lastUrl().pathname).toBe("/api/catalog/products");
    expect(lastUrl().searchParams.get("path")).toBe("electronics/audio");
    expect(lastUrl().searchParams.getAll("type")).toEqual(["headphones"]);
    expect(page).toEqual({
      items: [
        {
          id: "1",
          name: "Product 1",
          brand: "Harlow",
          price: 248,
          compareAt: 299,
          rating: 4.4,
          reviews: 1284,
          path: ["electronics", "audio", "headphones"],
          colours: [{ name: "Matte black", hex: "#171717" }],
          status: "active",
          stock: 100,
        },
        {
          id: "2",
          name: "Product 2",
          brand: "Harlow",
          price: 248,
          rating: 4.4,
          reviews: 1284,
          path: ["electronics", "audio", "headphones"],
          colours: [],
          imageUrl: "https://shop.test/images/2.jpg?w=300",
          status: "active",
          stock: 100,
        },
      ],
      total: 14,
      page: 1,
      pageCount: 2,
      typeCounts: { headphones: 8, speakers: 3 },
    });
    expect(page.items[0]).not.toHaveProperty("compareAt", undefined);
    expect(page.items[0]).not.toHaveProperty("imageUrl");
  });

  it("answers an invalid taxonomy path with an empty page and no call", async () => {
    expect(await catalog.listProducts({ path: ["Electronics!", "audio"] })).toEqual({
      items: [],
      total: 0,
      page: 1,
      pageCount: 1,
      typeCounts: {},
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("reads one product, and answers a 404 or a malformed id with null", async () => {
    fetchMock.mockResolvedValue(reply(200, apiProduct("7", { status: "archived", stock: 0 })));
    expect(await catalog.getProduct("7")).toMatchObject({ id: "7", price: 248, status: "archived", stock: 0 });
    expect(lastUrl().pathname).toBe("/api/catalog/products/7");

    fetchMock.mockResolvedValue(reply(404, { error: { code: "not_found", message: "Not found." } }));
    expect(await catalog.getProduct("999")).toBeNull();

    fetchMock.mockClear();
    expect(await catalog.getProduct("../admin")).toBeNull();
    expect(await catalog.getProduct("0")).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("treats a 5xx or a body that breaks the contract as unavailable", async () => {
    fetchMock.mockResolvedValue(reply(503, { error: { code: "db_busy", message: "Busy" } }));
    expect((await failure(catalog.getProduct("1"))).kind).toBe("unavailable");

    const warn = jest.spyOn(console, "warn").mockImplementation(() => undefined);
    fetchMock.mockResolvedValue(reply(200, apiProduct("1", { priceCents: "248" })));
    expect((await failure(catalog.getProduct("1"))).kind).toBe("unavailable");
    fetchMock.mockResolvedValue(reply(200, { items: [], total: 0 }));
    expect((await failure(catalog.listProducts({}))).kind).toBe("unavailable");
    warn.mockRestore();
  });

  it("batches ids by 100, keeps the order asked and drops missing ones", async () => {
    fetchMock.mockImplementation(async (input) => {
      const ids = new URL(String(input)).searchParams.get("ids")?.split(",") ?? [];
      return reply(200, { items: ids.filter((id) => id !== "3").map((id) => apiProduct(id)), missing: ["3"] });
    });
    const ids = ["5", "3", "abc", "1", "5", ...Array.from({ length: 120 }, (_, index) => String(index + 10))];
    const products = await catalog.getProducts(ids);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(requestedUrls().map((url) => url.searchParams.get("ids")?.split(",").length)).toEqual([100, 23]);
    expect(requestedUrls()[0]?.searchParams.get("ids")?.startsWith("5,3,1,10")).toBe(true);
    expect(products.slice(0, 3).map((product) => product.id)).toEqual(["5", "1", "10"]);
    expect(products).toHaveLength(122);
  });

  it("makes no batch call for no ids", async () => {
    expect(await catalog.getProducts([])).toEqual([]);
    expect(await catalog.getProducts(["x", "0"])).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("refines a search by department, and skips blank terms", async () => {
    fetchMock.mockResolvedValue(reply(200, { departments: [{ slug: "electronics", name: "Electronics", count: 12 }] }));
    expect(await catalog.refineSearch("  Head ")).toEqual([{ slug: "electronics", name: "Electronics", count: 12 }]);
    expect(lastUrl().pathname).toBe("/api/catalog/search/refine");
    expect(lastUrl().searchParams.get("q")).toBe("head");

    fetchMock.mockClear();
    expect(await catalog.refineSearch("   ")).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
