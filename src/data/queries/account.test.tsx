import AsyncStorage from "@react-native-async-storage/async-storage";
import type { QueryClient } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react-native";

import { api } from "@/data/api";
import { DEMO_ADDRESS } from "@/data/mock/orders";
import {
  useAccountCacheCleanup,
  useAddresses,
  useConnectedAccounts,
  useRequestReturn,
  useReturnableItems,
  useReturns,
  useUpdateProfile,
} from "@/data/queries/account";
import { queryKeys } from "@/data/queries/keys";
import { useOrders } from "@/data/queries/orders";
import { useSession } from "@/store/session";
import { createQueryWrapper, createTestQueryClient } from "@/test/query";

const priya = { id: "u1", name: "Priya Nair", email: "priya@example.com" };

let client: QueryClient;

const render = <T,>(hook: () => T) => renderHook(hook, { wrapper: createQueryWrapper(client) });

const cachedAccountQueries = () => client.getQueryCache().findAll({ queryKey: queryKeys.account(priya.email) });

async function signIn() {
  jest.spyOn(api, "signInWithEmail").mockResolvedValue({ token: "token-1", user: priya });
  await useSession.getState().signInWithEmail(priya.email, "hunter22");
}

beforeEach(async () => {
  client = createTestQueryClient();
  await useSession.getState().signOut();
  useSession.setState({ status: "signedOut" });
  await AsyncStorage.clear();
});

afterEach(() => {
  client.clear();
});

describe("returns", () => {
  it("offers delivered items until a return is requested", async () => {
    await signIn();
    const { result } = await render(() => ({
      eligible: useReturnableItems(),
      returns: useReturns(),
      request: useRequestReturn(),
    }));
    await waitFor(() =>
      expect(result.current.eligible.data?.map(({ order, item }) => `${order.id}:${item.productId}`)).toEqual([
        "1001:1",
        "1001:15",
      ])
    );

    await act(async () => {
      await result.current.request.mutateAsync({
        orderId: "1001",
        productId: "15",
        reason: "Doesn't fit",
        refund: "credit",
      });
    });

    await waitFor(() => expect(result.current.returns.data).toHaveLength(1));
    await waitFor(() => expect(result.current.eligible.data?.map(({ item }) => item.productId)).toEqual(["1"]));
    expect(result.current.returns.data?.[0]).toMatchObject({ orderId: "1001", productId: "15", refund: "credit" });
  });

  it("waits without fetching while signed out", async () => {
    const listOrders = jest.spyOn(api, "listOrders");
    const listReturns = jest.spyOn(api, "listReturns");
    const { result } = await render(() => useReturnableItems());
    expect(result.current.data).toBeUndefined();
    expect(result.current.isPending).toBe(true);
    expect(listOrders).not.toHaveBeenCalled();
    expect(listReturns).not.toHaveBeenCalled();
  });
});

describe("addresses and profile", () => {
  it("lists the addresses the shopper has shipped to", async () => {
    await signIn();
    const { result } = await render(() => useAddresses());
    await waitFor(() => expect(result.current.data).toEqual([DEMO_ADDRESS]));
  });

  it("loads connected accounts with the session token", async () => {
    await signIn();
    const listAccounts = jest.spyOn(api, "listConnectedAccounts").mockResolvedValue(["credential", "google"]);
    const { result } = await render(() => useConnectedAccounts());
    await waitFor(() => expect(result.current.data).toEqual(["credential", "google"]));
    expect(listAccounts).toHaveBeenCalledWith("token-1");
  });

  it("updates the name on the account and in the session", async () => {
    await signIn();
    jest.spyOn(api, "updateProfile").mockResolvedValue({ ...priya, name: "Priya Raman" });
    const { result } = await render(() => useUpdateProfile());

    await act(async () => {
      await result.current.mutateAsync({ name: "Priya Raman" });
    });

    expect(useSession.getState().user).toMatchObject({ name: "Priya Raman", firstName: "Priya" });
  });
});

describe("useAccountCacheCleanup", () => {
  it("drops the previous account's cached data when the session ends", async () => {
    await signIn();
    const { result } = await render(() => {
      useAccountCacheCleanup();
      return useOrders();
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(cachedAccountQueries()).not.toHaveLength(0);

    await act(() => useSession.getState().signOut());

    expect(cachedAccountQueries()).toHaveLength(0);
  });
});
