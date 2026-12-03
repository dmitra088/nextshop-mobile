import { act, renderHook, waitFor } from "@testing-library/react-native";

import { api } from "@/data/api";
import { AppError, ERROR_MESSAGES } from "@/data/errors";
import {
  useCategorySuggestions,
  useDeals,
  useDepartments,
  usePopularProducts,
  useProduct,
  useProducts,
  useProductsByIds,
  useProductSuggestions,
  useRefine,
  useTaxonomyTrail,
} from "@/data/queries/catalog";
import { createQueryWrapper, createTestQueryClient } from "@/test/query";

const ids = (products: readonly { id: string }[] | undefined) => products?.map((product) => product.id);

describe("useProducts", () => {
  it("loads twelve products a page until the listing runs out", async () => {
    const { result } = await renderHook(() => useProducts({ path: ["electronics"] }), {
      wrapper: createQueryWrapper(),
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.items).toHaveLength(12);
    expect(result.current.data?.total).toBe(26);
    expect(result.current.data?.typeCounts).toMatchObject({ headphones: 8, speakers: 3 });
    expect(result.current.hasNextPage).toBe(true);

    await act(() => result.current.fetchNextPage());
    await waitFor(() => expect(result.current.data?.items).toHaveLength(24));
    expect(result.current.hasNextPage).toBe(true);

    await act(() => result.current.fetchNextPage());
    await waitFor(() => expect(result.current.data?.items).toHaveLength(26));
    expect(result.current.hasNextPage).toBe(false);
    expect(new Set(ids(result.current.data?.items)).size).toBe(26);
  });

  it("applies filters and sorting from the query", async () => {
    const { result } = await renderHook(
      () => useProducts({ path: ["electronics", "audio"], types: ["speakers"], sort: "price-asc" }),
      { wrapper: createQueryWrapper() }
    );
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(ids(result.current.data?.items)).toEqual(["11", "10", "9"]);
    expect(result.current.hasNextPage).toBe(false);
  });
});

describe("product hooks", () => {
  it("loads one product, and null for an unknown id", async () => {
    const wrapper = createQueryWrapper();
    const { result } = await renderHook(() => useProduct("1"), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.name).toBe("Studio Over-Ear Monitor, matte black");

    const missing = await renderHook(() => useProduct("999"), { wrapper });
    await waitFor(() => expect(missing.result.current.isSuccess).toBe(true));
    expect(missing.result.current.data).toBeNull();
  });

  it("shows a product already in a listing while its own request runs", async () => {
    const client = createTestQueryClient();
    const wrapper = createQueryWrapper(client);
    const listing = await renderHook(() => useProducts({ path: ["home"] }), { wrapper });
    await waitFor(() => expect(listing.result.current.isSuccess).toBe(true));

    const getProduct = api.getProduct;
    let respond: () => void = () => undefined;
    jest.spyOn(api, "getProduct").mockImplementationOnce(
      (id, options) =>
        new Promise((resolve) => {
          respond = () => resolve(getProduct(id, options));
        })
    );

    const { result } = await renderHook(() => useProduct("29"), { wrapper });
    expect(result.current.data?.name).toBe("Oak Side Table");
    expect(result.current.isPlaceholderData).toBe(true);

    await act(async () => respond());

    await waitFor(() => expect(result.current.isPlaceholderData).toBe(false));
    expect(result.current.data?.id).toBe("29");
  });

  it("reports a failed request as an AppError the screen can show", async () => {
    jest.spyOn(api, "getDepartments").mockRejectedValueOnce(new Error("socket hang up"));
    const { result } = await renderHook(() => useDepartments(), { wrapper: createQueryWrapper() });

    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(result.current.error).toBeInstanceOf(AppError);
    expect(result.current.error?.message).toBe(ERROR_MESSAGES.unknown);
  });

  it("loads products by id in the order asked", async () => {
    const { result } = await renderHook(() => useProductsByIds(["15", "1", "404"]), {
      wrapper: createQueryWrapper(),
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(ids(result.current.data)).toEqual(["15", "1"]);
  });

  it("loads the home rails", async () => {
    const wrapper = createQueryWrapper();
    const deals = await renderHook(() => useDeals(), { wrapper });
    const popular = await renderHook(() => usePopularProducts(), { wrapper });
    await waitFor(() => expect(deals.result.current.isSuccess && popular.result.current.isSuccess).toBe(true));
    expect(ids(deals.result.current.data)).toEqual(["1", "9", "11", "16", "23", "30", "34", "45", "68"]);
    expect(ids(popular.result.current.data)).toEqual(["2", "38", "15", "19", "20", "49", "44", "25"]);
  });
});

describe("search hooks", () => {
  it("suggests up to four products once there is a term", async () => {
    const wrapper = createQueryWrapper();
    const { result } = await renderHook(() => useProductSuggestions("head"), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(ids(result.current.data)).toEqual(["3", "7", "14", "1"]);

    const blank = await renderHook(() => useProductSuggestions("   "), { wrapper });
    expect(blank.result.current.fetchStatus).toBe("idle");
    expect(blank.result.current.data).toBeUndefined();
  });

  it("suggests matching categories from the taxonomy", async () => {
    const { result } = await renderHook(() => useCategorySuggestions("Head"), { wrapper: createQueryWrapper() });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual([
      {
        name: "Headphones",
        slugs: ["electronics", "audio", "headphones"],
        context: "in Electronics › Audio",
        count: 8,
      },
    ]);
  });

  it("refines a search by department", async () => {
    const { result } = await renderHook(() => useRefine("lumen"), { wrapper: createQueryWrapper() });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.map((department) => department.slug)).toEqual(["electronics", "home", "health"]);
  });
});

describe("taxonomy hooks", () => {
  it("loads the departments", async () => {
    const { result } = await renderHook(() => useDepartments(), { wrapper: createQueryWrapper() });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toHaveLength(12);
  });

  it("resolves a category trail, and null for an unknown one", async () => {
    const wrapper = createQueryWrapper();
    const { result } = await renderHook(() => useTaxonomyTrail(["electronics", "audio"]), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.trail.map((node) => node.label)).toEqual(["Electronics", "Audio"]);
    expect(result.current.data?.node.count).toBe(14);

    const unknown = await renderHook(() => useTaxonomyTrail(["electronics", "nope"]), { wrapper });
    await waitFor(() => expect(unknown.result.current.isSuccess).toBe(true));
    expect(unknown.result.current.data).toBeNull();
  });
});
