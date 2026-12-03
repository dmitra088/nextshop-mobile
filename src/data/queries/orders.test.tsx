import AsyncStorage from "@react-native-async-storage/async-storage";
import type { QueryClient } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react-native";

import { api } from "@/data/api";
import { AppError, ERROR_MESSAGES } from "@/data/errors";
import { DEMO_ADDRESS } from "@/data/mock/orders";
import { queryKeys } from "@/data/queries/keys";
import { useOrder, useOrders, usePlaceOrder, useTrackOrder } from "@/data/queries/orders";
import type { Order, OrderItem } from "@/domain/types";
import { useSession } from "@/store/session";
import { createQueryWrapper, createTestQueryClient } from "@/test/query";

const priya = { id: "u1", name: "Priya Nair", email: "priya@example.com" };

const basket: OrderItem[] = [
  { productId: "1", name: "Studio Over-Ear Monitor, matte black", colour: "Matte black", qty: 1, price: 248 },
  { productId: "15", name: "Braided USB-C Cable, 2 m", qty: 1, price: 18 },
];

let client: QueryClient;

const render = <T,>(hook: () => T) => renderHook(hook, { wrapper: createQueryWrapper(client) });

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

describe("useOrders", () => {
  it("stays idle while signed out", async () => {
    const { result } = await render(() => useOrders());
    expect(result.current.fetchStatus).toBe("idle");
    expect(result.current.data).toBeUndefined();
  });

  it("lists the signed-in shopper's orders, newest first", async () => {
    await signIn();
    const { result } = await render(() => useOrders());
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.map((order) => order.id)).toEqual(["1001", "0994"]);
    expect(result.current.data?.every((order) => order.email === priya.email)).toBe(true);
  });
});

describe("useOrder", () => {
  it("loads one order by its number", async () => {
    await signIn();
    const { result } = await render(() => useOrder("#0994"));
    await waitFor(() => expect(result.current.data?.id).toBe("0994"));
  });

  it("resolves to null for an order the shopper doesn't have", async () => {
    await signIn();
    const { result } = await render(() => useOrder("4242"));
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toBeNull();
  });

  it.each(["", "  ", "#"])("settles as not found for the blank id %j instead of loading forever", async (id) => {
    await signIn();
    const getOrder = jest.spyOn(api, "getOrder");
    const { result } = await render(() => useOrder(id));

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data).toBeNull();
    expect(getOrder).not.toHaveBeenCalled();
  });

  it("reports a failure as an AppError the screen can show", async () => {
    await signIn();
    jest.spyOn(api, "getOrder").mockRejectedValueOnce(new TypeError("order.items is undefined"));
    const { result } = await render(() => useOrder("1001"));

    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(result.current.error).toBeInstanceOf(AppError);
    expect(result.current.error).toMatchObject({ kind: "unknown", message: ERROR_MESSAGES.unknown });
  });
});

describe("usePlaceOrder", () => {
  it("places the order, caches it and refreshes the list", async () => {
    await signIn();
    const { result } = await render(() => ({ orders: useOrders(), place: usePlaceOrder() }));
    await waitFor(() => expect(result.current.orders.data).toHaveLength(2));

    let placed: Order | undefined;
    await act(async () => {
      placed = await result.current.place.mutateAsync({
        items: basket,
        address: DEMO_ADDRESS,
        payment: { method: "card", last4: "4242" },
      });
    });

    expect(placed).toMatchObject({ id: "1002", email: priya.email, total: 287.28, status: "processing" });
    expect(client.getQueryData(queryKeys.order(priya.email, "1002"))).toEqual(placed);
    await waitFor(() => expect(result.current.orders.data?.map((order) => order.id)).toEqual(["1002", "1001", "0994"]));
  });

  it("refuses while signed out", async () => {
    const { result } = await render(() => usePlaceOrder());
    await act(async () => {
      await expect(
        result.current.mutateAsync({ items: basket, address: DEMO_ADDRESS, payment: { method: "upi" } })
      ).rejects.toMatchObject({ kind: "unauthorized" });
    });
  });
});

describe("useTrackOrder", () => {
  it("finds a guest order by number and email, or nothing", async () => {
    const { result } = await render(() => useTrackOrder());

    let found: Order | null = null;
    let missing: Order | null = null;
    await act(async () => {
      found = await result.current.mutateAsync({ id: "#0994", email: "PRIYA@example.com" });
      missing = await result.current.mutateAsync({ id: "0994", email: "someone@example.com" });
    });

    expect(found).toMatchObject({ id: "0994", status: "in-transit" });
    expect(missing).toBeNull();
  });
});
