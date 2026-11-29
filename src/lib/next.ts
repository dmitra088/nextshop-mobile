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

export const isCheckoutNext = (next: NextRoute) =>
  next === "/checkout" || next.startsWith("/checkout/") || next.startsWith("/checkout?");
