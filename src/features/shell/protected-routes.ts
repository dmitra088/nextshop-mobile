import type { SessionStatus } from "@/store/session";

export const ACCOUNT_SCREENS = [
  { name: "orders/index", title: "Orders" },
  { name: "orders/[id]", title: "Order" },
  { name: "returns/index", title: "Returns" },
  { name: "returns/new", title: "Start a return" },
  { name: "addresses", title: "Addresses" },
  { name: "profile", title: "Profile & security" },
] as const;

export const CHECKOUT_ROUTE = "checkout";

const SIGNED_IN_ROUTES = [CHECKOUT_ROUTE, "order/[id]", ...ACCOUNT_SCREENS.map(({ name }) => name)];

const SIGNED_OUT_ROUTES = ["(auth)"];

const CLOSED_ROUTES: Record<SessionStatus, ReadonlySet<string>> = {
  unknown: new Set(),
  signedIn: new Set(SIGNED_OUT_ROUTES),
  signedOut: new Set(SIGNED_IN_ROUTES),
};

export const closedRoutesFor = (status: SessionStatus) => CLOSED_ROUTES[status];

export type NavigatorNode = { key?: string; type?: string; routes: readonly RouteNode[] };

export type RouteNode = { name: string; state?: NavigatorNode };

export type StackPop = { target: string; count: number; routes: string[] };

function closedTop(routes: readonly RouteNode[], closed: ReadonlySet<string>) {
  const names: string[] = [];
  for (let index = routes.length - 1; index > 0; index -= 1) {
    const route = routes[index];
    if (!route || !closed.has(route.name)) break;
    names.push(route.name);
  }
  return names;
}

export function closedRoutePops(root: NavigatorNode, closed: ReadonlySet<string>): StackPop[] {
  const pops: StackPop[] = [];
  const visit = (navigator: NavigatorNode) => {
    const popped = navigator.type === "stack" && navigator.key !== undefined ? closedTop(navigator.routes, closed) : [];
    if (navigator.key !== undefined && popped.length > 0) {
      pops.push({ target: navigator.key, count: popped.length, routes: popped });
    }
    navigator.routes.slice(0, navigator.routes.length - popped.length).forEach((route) => {
      if (route.state) visit(route.state);
    });
  };
  visit(root);
  return pops;
}
