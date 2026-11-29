import { catalogSourceFor } from "@/data/catalog/api";
import { createMockCatalog, mockCatalog } from "@/data/catalog/mock";
import { readConfig } from "@/data/config";
import { MOCK_PRODUCTS } from "@/data/mock/catalog";
import { MOCK_TAXONOMY } from "@/data/mock/taxonomy";

describe("mock catalog data", () => {
  it("ports all 72 products with ids in row order", () => {
    expect(MOCK_PRODUCTS).toHaveLength(72);
    expect(MOCK_PRODUCTS.map((product) => product.id)).toEqual(Array.from({ length: 72 }, (_, i) => String(i + 1)));
    expect(MOCK_PRODUCTS[0]).toEqual({
      id: "1",
      name: "Studio Over-Ear Monitor, matte black",
      brand: "Aurelis Audio",
      price: 248,
      compareAt: 299,
      rating: 4.4,
      reviews: 1284,
      path: ["electronics", "audio", "headphones"],
      colours: [
        { name: "Matte black", hex: "#171717" },
        { name: "Sand", hex: "#c9c5bd" },
        { name: "Slate", hex: "#5c6470" },
      ],
      status: "active",
      stock: 100,
    });
    expect(MOCK_PRODUCTS.find((product) => product.id === "15")?.name).toBe("Braided USB-C Cable, 2 m");
    expect(MOCK_PRODUCTS.find((product) => product.id === "6")?.colours[0]?.name).toBe("Slate");
    expect(MOCK_PRODUCTS.every((product) => product.status === "active" && product.stock > 0)).toBe(true);
    expect(MOCK_PRODUCTS.find((product) => product.id === "13")?.stock).toBe(2);
  });

  it("has 12 departments and 6 featured ones in order", () => {
    expect(MOCK_TAXONOMY).toHaveLength(12);
    expect(MOCK_TAXONOMY.filter((department) => department.featured).map((department) => department.name)).toEqual([
      "Electronics",
      "Home",
      "Apparel",
      "Beauty",
      "Sports",
      "Grocery",
    ]);
  });

  it("files every product under a known taxonomy node", async () => {
    const departments = await mockCatalog.getDepartments();
    for (const product of MOCK_PRODUCTS) {
      const [d, c, s] = product.path;
      const category = departments.find((node) => node.slug === d)?.categories.find((node) => node.slug === c);
      expect(category).toBeDefined();
      if (s !== undefined) expect(category?.subcategories.some((node) => node.slug === s)).toBe(true);
    }
  });
});

describe("mock catalog source", () => {
  it("counts products at every taxonomy level", async () => {
    const departments = await mockCatalog.getDepartments();
    const electronics = departments.find((department) => department.slug === "electronics");
    expect(electronics?.count).toBe(26);
    const audio = electronics?.categories.find((category) => category.slug === "audio");
    expect(audio?.count).toBe(14);
    expect(audio?.subcategories.find((subcategory) => subcategory.slug === "headphones")?.count).toBe(8);
    expect(departments.reduce((sum, department) => sum + department.count, 0)).toBe(72);
  });

  it("lists products with the web catalog's query rules", async () => {
    const page = await mockCatalog.listProducts({ path: ["electronics", "audio"], sort: "price-desc", pageSize: 5 });
    expect(page.total).toBe(14);
    expect(page.pageCount).toBe(3);
    expect(page.items.map((product) => product.id)).toEqual(["13", "3", "9", "12", "4"]);
    expect(page.typeCounts).toEqual({ headphones: 8, speakers: 3, turntables: 1, amplifiers: 2 });
  });

  it("finds products by id, in the order asked, dropping unknown and malformed ids", async () => {
    expect((await mockCatalog.getProduct("1"))?.name).toBe("Studio Over-Ear Monitor, matte black");
    expect(await mockCatalog.getProduct("999")).toBeNull();
    expect(await mockCatalog.getProduct("01")).toBeNull();
    const products = await mockCatalog.getProducts(["15", "x", "1", "15", "404"]);
    expect(products.map((product) => product.id)).toEqual(["15", "1"]);
  });

  it("counts a search's matches per department in taxonomy order", async () => {
    expect(await mockCatalog.refineSearch("Lumen")).toEqual([
      { slug: "electronics", name: "Electronics", count: 4 },
      { slug: "home", name: "Home", count: 1 },
      { slug: "health", name: "Health", count: 1 },
    ]);
    expect(await mockCatalog.refineSearch("  ")).toEqual([]);
    expect(await mockCatalog.refineSearch("zzzz")).toEqual([]);
  });

  it("keeps archived products reachable by id but out of listings and counts", async () => {
    const products = MOCK_PRODUCTS.map((product) =>
      product.id === "1" ? { ...product, status: "archived" as const } : product
    );
    const source = createMockCatalog(products);
    expect((await source.getProduct("1"))?.status).toBe("archived");
    expect((await source.getProducts(["1"])).map((product) => product.id)).toEqual(["1"]);
    const listing = await source.listProducts({ path: ["electronics", "audio", "headphones"] });
    expect(listing.items.map((product) => product.id)).not.toContain("1");
    const departments = await source.getDepartments();
    expect(departments.find((department) => department.slug === "electronics")?.count).toBe(25);
  });
});

describe("catalogSourceFor", () => {
  it("uses the bundled catalog without an API URL", () => {
    expect(catalogSourceFor(readConfig({}))).toBe(mockCatalog);
  });

  it("uses catalog-service when an API URL is set", () => {
    expect(catalogSourceFor(readConfig({ EXPO_PUBLIC_API_URL: "https://shop.test" }))).not.toBe(mockCatalog);
  });
});
