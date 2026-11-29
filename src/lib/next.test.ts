import { isAuthRoute, isCheckoutNext, isProtectedPath, isTabPath, pathnameOf, safeNext } from "@/lib/next";

describe("safeNext", () => {
  it("accepts internal paths", () => {
    expect(safeNext("/checkout/shipping")).toBe("/checkout/shipping");
    expect(safeNext("/account/orders/0994")).toBe("/account/orders/0994");
    expect(safeNext("/track?id=0994&email=priya%40example.com")).toBe("/track?id=0994&email=priya%40example.com");
  });

  it("rejects other origins and protocol-relative paths", () => {
    expect(safeNext("//evil.com")).toBe("/account");
    expect(safeNext("https://evil.com/checkout")).toBe("/account");
    expect(safeNext("javascript:alert(1)")).toBe("/account");
    expect(safeNext("/\\evil.com")).toBe("/account");
    expect(safeNext("/check out")).toBe("/account");
    expect(safeNext("/a\nb")).toBe("/account");
  });

  it("never loops back into sign-in", () => {
    expect(safeNext("/login?next=/login")).toBe("/account");
    expect(safeNext("/login")).toBe("/account");
    expect(safeNext("/register?next=/checkout")).toBe("/account");
    expect(safeNext("/forgot-password")).toBe("/account");
    expect(safeNext("/loginx")).toBe("/loginx");
  });

  it("falls back for anything that isn't a string path", () => {
    expect(safeNext(undefined)).toBe("/account");
    expect(safeNext(["/checkout"])).toBe("/account");
    expect(safeNext("", "/saved")).toBe("/saved");
    expect(safeNext("saved", "/saved")).toBe("/saved");
  });
});

describe("route helpers", () => {
  it("recognises auth routes", () => {
    expect(isAuthRoute("/login")).toBe(true);
    expect(isAuthRoute("/register?next=%2Fsaved")).toBe(true);
    expect(isAuthRoute("/forgot-password/sent")).toBe(true);
    expect(isAuthRoute("/account")).toBe(false);
  });

  it("recognises checkout destinations for the gate copy", () => {
    expect(isCheckoutNext("/checkout/shipping")).toBe(true);
    expect(isCheckoutNext("/checkout")).toBe(true);
    expect(isCheckoutNext("/checkout?from=cart")).toBe(true);
    expect(isCheckoutNext("/checkouts")).toBe(false);
    expect(isCheckoutNext("/account")).toBe(false);
  });

  it("recognises the routes that need an account", () => {
    expect(isProtectedPath("/checkout")).toBe(true);
    expect(isProtectedPath("/checkout/review")).toBe(true);
    expect(isProtectedPath("/order/1002")).toBe(true);
    expect(isProtectedPath("/account/orders")).toBe(true);
    expect(isProtectedPath("/account/orders/0994?from=email")).toBe(true);
    expect(isProtectedPath("/account/returns/new?order=1001")).toBe(true);
    expect(isProtectedPath("/account/addresses")).toBe(true);
    expect(isProtectedPath("/account/profile#security")).toBe(true);
  });

  it("recognises routes that live in a tab", () => {
    expect(isTabPath("/")).toBe(true);
    expect(isTabPath("/?ref=email")).toBe(true);
    expect(isTabPath("/browse")).toBe(true);
    expect(isTabPath("/browse/electronics/audio?sort=rating")).toBe(true);
    expect(isTabPath("/saved")).toBe(true);
    expect(isTabPath("/cart")).toBe(true);
    expect(isTabPath("/account")).toBe(true);
    expect(isTabPath("/account/orders/0994")).toBe(true);
  });

  it("leaves the root stack screens out of the tabs", () => {
    expect(isTabPath("/products/1")).toBe(false);
    expect(isTabPath("/search?q=lamp")).toBe(false);
    expect(isTabPath("/track")).toBe(false);
    expect(isTabPath("/order/1002")).toBe(false);
    expect(isTabPath("/checkout/shipping")).toBe(false);
    expect(isTabPath("/login")).toBe(false);
    expect(isTabPath("/cartography")).toBe(false);
  });

  it("reads the pathname without the query and fragment", () => {
    expect(pathnameOf("/track?id=0994#top")).toBe("/track");
    expect(pathnameOf("/saved")).toBe("/saved");
  });

  it("leaves public routes open", () => {
    expect(isProtectedPath("/")).toBe(false);
    expect(isProtectedPath("/account")).toBe(false);
    expect(isProtectedPath("/account?tab=1")).toBe(false);
    expect(isProtectedPath("/accounts/orders")).toBe(false);
    expect(isProtectedPath("/orders")).toBe(false);
    expect(isProtectedPath("/cart")).toBe(false);
    expect(isProtectedPath("/track?id=0994")).toBe(false);
    expect(isProtectedPath("/products/1")).toBe(false);
  });
});
