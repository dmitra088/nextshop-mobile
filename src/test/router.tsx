import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import { router, type Href } from "expo-router";
import { act, renderRouter, screen, waitFor, type RenderRouterResult } from "expo-router/testing-library";

import { queryClient } from "@/data/query-client";
import { useCart } from "@/store/cart";
import { useCheckout } from "@/store/checkout";
import { useRecent } from "@/store/recent";
import { expireSession, SESSION_KEY, useSession, type SessionUser } from "@/store/session";
import { useSaved } from "@/store/saved";
import { useSettings } from "@/store/settings";
import { useToast } from "@/store/toast";

const APP_DIRECTORY = "src/app";

const FIRST_RENDER_TIMEOUT_MS = 10_000;

export const PRIYA: SessionUser = {
  id: "user-priya",
  name: "Priya Nair",
  email: "priya@example.com",
  firstName: "Priya",
};

export const PRIYA_PASSWORD = "secret-password";

type RouteSummary = { name: string; state?: NavigatorSummary };

type NavigatorSummary = { routes: readonly RouteSummary[] };

export async function resetApp() {
  useToast.getState().hide();
  useToast.getState().setOffset(0);
  await expireSession();
  useSession.setState({ status: "unknown", user: undefined, pendingNext: undefined });
  useCart.setState({ lines: [] });
  useCheckout.setState({ draft: {}, addressInput: undefined });
  useSaved.setState({ items: [], accountEmail: undefined });
  useRecent.setState({ searches: [], viewed: [] });
  useSettings.setState({ appearance: "system" });
  queryClient.clear();
  await AsyncStorage.clear();
  await SecureStore.deleteItemAsync(SESSION_KEY);
}

export function signInLocally(user: SessionUser = PRIYA) {
  useSession.setState({ status: "signedIn", user, pendingNext: undefined });
}

export async function signInWithMockAuth(email: string = PRIYA.email, password: string = PRIYA_PASSWORD) {
  await act(() => useSession.getState().signInWithEmail(email, password));
}

export async function renderApp({ initialUrl = "/" }: { initialUrl?: string } = {}): Promise<RenderRouterResult> {
  const result = await renderRouter(APP_DIRECTORY, { initialUrl });
  await waitFor(() => expect(screen.queryAllByTestId(/^screen-/).length).toBeGreaterThan(0), {
    timeout: FIRST_RENDER_TIMEOUT_MS,
  });
  return result;
}

export async function settle() {
  await act(async () => {
    await jest.runOnlyPendingTimersAsync();
  });
}

export async function navigate(href: Href, method: "push" | "navigate" | "replace" = "push") {
  await act(() => router[method](href));
  await settle();
}

export async function goBack() {
  await act(() => router.back());
  await settle();
}

export function visibleScreen(code: string) {
  return screen.getByTestId(`screen-${code}`);
}

function stackSummary(navigator: NavigatorSummary): string {
  return navigator.routes
    .map((route) => (route.state ? `${route.name}{${stackSummary(route.state)}}` : route.name))
    .join(",");
}

export function routeTree(result: RenderRouterResult) {
  const root: NavigatorSummary | undefined = result.getRouterState();
  const app = root?.routes[0]?.state;
  return app ? stackSummary(app) : "";
}
