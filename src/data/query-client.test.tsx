import { focusManager, onlineManager } from "@tanstack/react-query";
import { renderHook } from "@testing-library/react-native";
import * as Network from "expo-network";
import { AppState } from "react-native";

import { AppError, ERROR_MESSAGES } from "@/data/errors";
import { createQueryClient, shouldRetry, useQueryClientLifecycle, withAppError } from "@/data/query-client";

type NetworkListener = (state: Network.NetworkState) => void;

const mockNetwork: { listener?: NetworkListener; remove: jest.Mock } = { remove: jest.fn() };

jest.mock("expo-network", () => ({
  getNetworkStateAsync: jest.fn(async () => ({ isConnected: true, isInternetReachable: true })),
  addNetworkStateListener: jest.fn((listener: NetworkListener) => {
    mockNetwork.listener = listener;
    return { remove: mockNetwork.remove };
  }),
}));

describe("shouldRetry", () => {
  it("retries network failures, timeouts and server outages twice", () => {
    for (const error of [
      new AppError("network"),
      new AppError("timeout"),
      new AppError("unavailable", { status: 503 }),
    ]) {
      expect(shouldRetry(0, error)).toBe(true);
      expect(shouldRetry(1, error)).toBe(true);
      expect(shouldRetry(2, error)).toBe(false);
    }
  });

  it("never retries client errors, broken bodies or programming errors", () => {
    for (const error of [
      new AppError("not_found", { status: 404 }),
      new AppError("validation", { status: 400 }),
      new AppError("unauthorized", { status: 401 }),
      new AppError("rate_limited", { status: 429 }),
      new AppError("unavailable", { status: 200 }),
      new AppError("cancelled"),
      new TypeError("undefined is not a function"),
    ]) {
      expect(shouldRetry(0, error)).toBe(false);
    }
  });
});

describe("withAppError", () => {
  it("passes results and AppErrors through untouched", async () => {
    const notFound = new AppError("not_found");

    await expect(withAppError(async () => "orders")).resolves.toBe("orders");
    await expect(
      withAppError(async () => {
        throw notFound;
      })
    ).rejects.toBe(notFound);
  });

  it("turns anything else into an unknown AppError with copy a screen can show", async () => {
    const bug = new TypeError("undefined is not a function");

    const failure = withAppError(async () => {
      throw bug;
    });

    await expect(failure).rejects.toBeInstanceOf(AppError);
    await expect(failure).rejects.toMatchObject({ kind: "unknown", message: ERROR_MESSAGES.unknown, cause: bug });
  });
});

describe("createQueryClient", () => {
  const clients: ReturnType<typeof createQueryClient>[] = [];

  const newClient = () => {
    const client = createQueryClient();
    clients.push(client);
    return client;
  };

  afterEach(() => {
    for (const client of clients.splice(0)) client.clear();
    onlineManager.setOnline(true);
  });

  it("keeps catalog data fresh for about thirty seconds and never retries mutations", () => {
    const client = newClient();
    const defaults = client.getDefaultOptions();
    expect(defaults.queries?.staleTime).toBe(30_000);
    expect(defaults.queries?.retry).toBe(shouldRetry);
    expect(defaults.mutations?.retry).toBe(false);
  });

  it("still runs on-device queries while offline", async () => {
    onlineManager.setOnline(false);
    const client = newClient();

    await expect(client.fetchQuery({ queryKey: ["local"], queryFn: async () => "mock orders" })).resolves.toBe(
      "mock orders"
    );
  });

  it("settles a request that can't reach NextShop as an error instead of pausing it while offline", async () => {
    onlineManager.setOnline(false);
    const client = newClient();
    const queryFn = jest.fn(async () => {
      throw new AppError("network");
    });

    await expect(client.fetchQuery({ queryKey: ["remote"], queryFn, retryDelay: 0 })).rejects.toMatchObject({
      kind: "network",
    });
    expect(queryFn).toHaveBeenCalledTimes(3);
  });
});

describe("useQueryClientLifecycle", () => {
  afterEach(() => {
    onlineManager.setOnline(true);
    focusManager.setFocused(undefined);
  });

  it("follows the app state for focus and the network for online status", async () => {
    const { unmount } = await renderHook(() => useQueryClientLifecycle());
    const appStateListener = jest.mocked(AppState.addEventListener).mock.calls[0]?.[1];
    expect(jest.mocked(AppState.addEventListener).mock.calls[0]?.[0]).toBe("change");

    appStateListener?.("background");
    expect(focusManager.isFocused()).toBe(false);
    appStateListener?.("active");
    expect(focusManager.isFocused()).toBe(true);

    mockNetwork.listener?.({ isConnected: false });
    expect(onlineManager.isOnline()).toBe(false);
    mockNetwork.listener?.({ isConnected: true });
    expect(onlineManager.isOnline()).toBe(true);

    await unmount();
    expect(mockNetwork.remove).toHaveBeenCalled();
    const subscription = jest.mocked(AppState.addEventListener).mock.results[0]?.value;
    expect(subscription?.remove).toHaveBeenCalled();
  });
});
