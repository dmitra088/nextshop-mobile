import { useNavigationContainerRef, useRouter, useSegments, type Href } from "expo-router";
import { StackActions } from "expo-router/react-navigation";

import { isTabPath, tabOf, type NextRoute } from "@/lib/next";

type NavigatorState = { key?: string; routes: readonly RouteState[] };

type RouteState = { name: string; state?: NavigatorState };

const TABS_ROUTE = "(tabs)";

function findRoute(navigator: NavigatorState | undefined, name: string): RouteState | undefined {
  for (const route of navigator?.routes ?? []) {
    if (route.name === name) return route;
    const nested = findRoute(route.state, name);
    if (nested) return nested;
  }
  return undefined;
}

const tabStack = (root: NavigatorState, tab: string) =>
  findRoute(root, TABS_ROUTE)?.state?.routes.find((route) => route.name === tab)?.state;

export function useOpenRoute() {
  const router = useRouter();
  const navigation = useNavigationContainerRef();
  const inTabs = useSegments()[0] === TABS_ROUTE;

  const popTabToRoot = (route: NextRoute) => {
    const root = navigation.current;
    const tab = tabOf(route);
    if (!root?.isReady() || tab === undefined) return;
    const stack = tabStack(root.getRootState(), tab);
    if (stack?.key === undefined || stack.routes.length < 2) return;
    root.dispatchSync({ ...StackActions.popToTop(), target: stack.key });
  };

  return (route: NextRoute) => {
    const href = route as Href;
    if (!isTabPath(route)) router.push(href);
    else if (inTabs) {
      popTabToRoot(route);
      router.navigate(href, { withAnchor: true });
    } else router.dismissTo(href, { withAnchor: true });
  };
}
