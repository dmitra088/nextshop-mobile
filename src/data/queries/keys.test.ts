import { queryKeys } from "@/data/queries/keys";

describe("queryKeys", () => {
  it("gives equal product queries one key", () => {
    expect(queryKeys.products({ types: ["b", "a"], q: " lamp ", deals: false, sort: "relevance" })).toEqual(
      queryKeys.products({ q: "lamp", types: ["a", "b"] })
    );
    expect(queryKeys.products({ path: ["home"], page: 3 })).toEqual(queryKeys.products({ path: ["home"] }));
    expect(queryKeys.products({ deals: true })).not.toEqual(queryKeys.products({}));
  });

  it("keeps listings, rails and suggestions apart", () => {
    const query = { deals: true, pageSize: 12 };
    expect(queryKeys.products(query)).not.toEqual(queryKeys.productRail(query));
    expect(queryKeys.productRail(query).slice(0, 2)).toEqual(queryKeys.productRails());
    expect(queryKeys.products(query).slice(0, 2)).toEqual(queryKeys.productLists());
    expect(queryKeys.productSuggestions(" Head ")).toEqual(queryKeys.productSuggestions("head"));
    expect(queryKeys.refine("HEAD")).toEqual(["catalog", "refine", "head"]);
  });

  it("nests every catalog key under catalog()", () => {
    for (const key of [
      queryKeys.departments(),
      queryKeys.product("1"),
      queryKeys.productsByIds(["2", "1"]),
      queryKeys.productDetails(),
      queryKeys.productBatches(),
    ]) {
      expect(key[0]).toBe(queryKeys.catalog()[0]);
    }
    expect(queryKeys.productsByIds(["2", "1"])).toEqual(["catalog", "products-by-ids", ["2", "1"]]);
  });

  it("scopes account keys to one email, case-insensitively", () => {
    const email = " Priya@Example.com ";
    expect(queryKeys.orders(email)).toEqual(["account", "priya@example.com", "orders"]);
    expect(queryKeys.order(email, "0994")).toEqual(["account", "priya@example.com", "orders", "0994"]);
    expect(queryKeys.order(email, "0994").slice(0, 3)).toEqual(queryKeys.orders(email));
    for (const key of [
      queryKeys.returns(email),
      queryKeys.addresses(email),
      queryKeys.connectedAccounts(email),
      queryKeys.orders(email),
    ]) {
      expect(key.slice(0, 2)).toEqual(queryKeys.account("priya@example.com"));
    }
  });
});
