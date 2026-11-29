import { useNavigationContainerRef, usePathname, useRouter, useSegments } from "expo-router";
import { StackActions } from "expo-router/react-navigation";
import { useEffect } from "react";

import { useOpenRoute } from "@/hooks/use-open-route";
import { isCheckoutNext, pathnameOf } from "@/lib/next";
import { useSession, type SessionStatus } from "@/store/session";

import { CHECKOUT_ENTRY } from "./checkout-flow";
import { CHECKOUT_ROUTE, closedRoutePops, closedRoutesFor } from "./protected-routes";

type RootNavigation = ReturnType<typeof useNavigationContainerRef>;

function leaveClosedRoutes(navigation: RootNavigation, status: SessionStatus) {
  const root = navigation.current;
  if (!root?.isReady()) return [];
  const pops = closedRoutePops(root.getRootState(), closedRoutesFor(status));
  pops.forEach(({ target, count }) => root.dispatchSync({ ...StackActions.pop(count), target }));
  return pops;
}

export function AuthRedirector() {
  const navigation = useNavigationContainerRef();
  const router = useRouter();
  const openRoute = useOpenRoute();
  const pathname = usePathname();
  const sheetOpen = useSegments()[0] === "(auth)";
  const status = useSession((state) => state.status);
  const pendingNext = useSession((state) => state.pendingNext);
  const consumePendingNext = useSession((state) => state.consumePendingNext);
  const setPendingNext = useSession((state) => state.setPendingNext);

  useEffect(
    () =>
      useSession.subscribe((state, previous) => {
        if (state.status === previous.status) return;
        const pops = leaveClosedRoutes(navigation, state.status);
        if (pops.some(({ routes }) => routes.includes(CHECKOUT_ROUTE))) router.navigate("/cart");
      }),
    [navigation, router]
  );

  useEffect(() => {
    if (sheetOpen || pendingNext === undefined) return;
    if (status === "signedOut") {
      setPendingNext(undefined);
      return;
    }
    if (status !== "signedIn") return;
    const next = consumePendingNext();
    if (next === undefined) return;
    if (isCheckoutNext(next)) router.push(CHECKOUT_ENTRY);
    else if (pathnameOf(next) !== pathname) openRoute(next);
  }, [sheetOpen, pendingNext, status, pathname, router, openRoute, consumePendingNext, setPendingNext]);

  return null;
}
