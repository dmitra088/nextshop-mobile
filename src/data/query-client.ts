import { focusManager, onlineManager, QueryClient } from "@tanstack/react-query";
import * as Network from "expo-network";
import { useEffect } from "react";
import { AppState, type AppStateStatus } from "react-native";

import { isAppError, toAppError, type AppError } from "@/data/errors";

declare module "@tanstack/react-query" {
  interface Register {
    defaultError: AppError;
  }
}

export const DEFAULT_STALE_MS = 30 * 1000;
export const MAX_RETRIES = 2;

export function shouldRetry(failureCount: number, error: unknown) {
  if (failureCount >= MAX_RETRIES || !isAppError(error)) return false;
  if (error.kind === "network" || error.kind === "timeout") return true;
  return error.kind === "unavailable" && (error.status === undefined || error.status >= 500);
}

export async function withAppError<T>(work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } catch (error) {
    throw toAppError(error);
  }
}

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { staleTime: DEFAULT_STALE_MS, retry: shouldRetry, networkMode: "always" },
      mutations: { retry: false, networkMode: "always" },
    },
  });
}

export const queryClient = createQueryClient();

const isOnline = (state: Network.NetworkState) => state.isConnected !== false;

function subscribeToNetwork(setOnline: (online: boolean) => void) {
  Network.getNetworkStateAsync()
    .then((state) => setOnline(isOnline(state)))
    .catch(() => undefined);
  const subscription = Network.addNetworkStateListener((state) => setOnline(isOnline(state)));
  return () => subscription?.remove();
}

const onAppStateChange = (status: AppStateStatus) => focusManager.setFocused(status === "active");

export function useQueryClientLifecycle() {
  useEffect(() => {
    const appState = AppState.addEventListener("change", onAppStateChange);
    onlineManager.setEventListener(subscribeToNetwork);
    return () => {
      appState.remove();
      onlineManager.setEventListener(() => undefined);
    };
  }, []);
}
