import { closedRoutePops, closedRoutesFor, type NavigatorNode, type RouteNode } from "./protected-routes";

const stack = (key: string, routes: RouteNode[]): NavigatorNode => ({ key, type: "stack", routes });

const appState = (routes: RouteNode[]) =>
  stack("navigator:root", [{ name: "__root", state: stack("root-stack", routes) }]);

const tabs = (routes: RouteNode[]): NavigatorNode => ({ key: "tabs", type: "tab", routes });

describe("closedRoutesFor", () => {
  it("closes the sign-in sheet to signed-in shoppers", () => {
    expect([...closedRoutesFor("signedIn")]).toEqual(["(auth)"]);
  });

  it("closes checkout, order confirmations and account sub-screens to signed-out shoppers", () => {
    expect([...closedRoutesFor("signedOut")]).toEqual([
      "checkout",
      "order/[id]",
      "orders/index",
      "orders/[id]",
      "returns/index",
      "returns/new",
      "addresses",
      "profile",
    ]);
  });

  it("closes nothing while the session is unknown", () => {
    expect(closedRoutesFor("unknown").size).toBe(0);
  });
});

describe("closedRoutePops", () => {
  it("pops the sign-in sheet off the root stack", () => {
    const state = appState([
      { name: "(tabs)", state: tabs([{ name: "saved" }]) },
      { name: "(auth)", state: stack("auth-stack", [{ name: "login" }, { name: "register" }]) },
    ]);

    expect(closedRoutePops(state, closedRoutesFor("signedIn"))).toEqual([
      { target: "root-stack", count: 1, routes: ["(auth)"] },
    ]);
  });

  it("pops every closed screen on top of a stack, deepest navigators included", () => {
    const account = stack("account-stack", [{ name: "index" }, { name: "orders/index" }, { name: "orders/[id]" }]);
    const state = appState([
      { name: "(tabs)", state: tabs([{ name: "index" }, { name: "account", state: account }]) },
      { name: "track" },
      { name: "checkout", state: stack("checkout-stack", [{ name: "shipping" }, { name: "payment" }]) },
    ]);

    expect(closedRoutePops(state, closedRoutesFor("signedOut"))).toEqual([
      { target: "root-stack", count: 1, routes: ["checkout"] },
      { target: "account-stack", count: 2, routes: ["orders/[id]", "orders/index"] },
    ]);
  });

  it("leaves a stack alone when nothing open would remain under it", () => {
    const state = appState([
      { name: "(tabs)", state: tabs([{ name: "account", state: stack("account-stack", [{ name: "profile" }]) }]) },
    ]);

    expect(closedRoutePops(state, closedRoutesFor("signedOut"))).toEqual([]);
  });

  it("stops at the first open screen from the top", () => {
    const state = appState([{ name: "(tabs)" }, { name: "order/[id]" }, { name: "products/[id]" }]);

    expect(closedRoutePops(state, closedRoutesFor("signedOut"))).toEqual([]);
  });

  it("ignores navigators without a key", () => {
    const state = { routes: [{ name: "(tabs)" }, { name: "(auth)" }], type: "stack" };

    expect(closedRoutePops(state, closedRoutesFor("signedIn"))).toEqual([]);
  });
});
