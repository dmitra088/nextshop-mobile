export type NextRoute = `/${string}`;

const AUTH_ROUTES = ["/login", "/register", "/forgot-password"] as const;

const UNSAFE_CHARACTERS = /[\\\s\u0000-\u001f\u007f]/;

export function isAuthRoute(path: string) {
  return AUTH_ROUTES.some((route) => path === route || path.startsWith(`${route}?`) || path.startsWith(`${route}/`));
}

export function safeNext(raw: unknown, fallback: NextRoute = "/account"): NextRoute {
  if (typeof raw !== "string" || !raw.startsWith("/") || raw.startsWith("//")) return fallback;
  if (UNSAFE_CHARACTERS.test(raw)) return fallback;
  if (isAuthRoute(raw)) return fallback;
  return raw as NextRoute;
}

export const isCheckoutNext = (next: string) =>
  next === "/checkout" || next.startsWith("/checkout/") || next.startsWith("/checkout?");

export const pathnameOf = (route: string) => route.split(/[?#]/, 1)[0] ?? route;

const TAB_ROOTS = ["/browse", "/saved", "/cart", "/account"] as const;

export function isTabPath(route: string) {
  const pathname = pathnameOf(route);
  return pathname === "/" || TAB_ROOTS.some((root) => pathname === root || pathname.startsWith(`${root}/`));
}

const PROTECTED_ROUTES = [
  "/checkout",
  "/order",
  "/account/orders",
  "/account/returns",
  "/account/addresses",
  "/account/profile",
] as const;

export function isProtectedPath(path: string) {
  const pathname = pathnameOf(path);
  return PROTECTED_ROUTES.some((route) => pathname === route || pathname.startsWith(`${route}/`));
}
