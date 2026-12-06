import * as Linking from "expo-linking";
import { router, type Href, type NativeIntent } from "expo-router";
import * as WebBrowser from "expo-web-browser";

import { WEB_PAGES, webPage } from "@/data/config";
import { isAuthRoute, isCheckoutNext, isProtectedPath, safeNext } from "@/lib/next";
import { sessionReady, useSession } from "@/store/session";

import { CHECKOUT_ENTRY } from "./checkout-flow";

export const SESSION_WAIT_MS = 3000;

type SystemPathEvent = Parameters<NonNullable<NativeIntent["redirectSystemPath"]>>[0];

type Location = { pathname: string; search: string };

type SettledStatus = "signedIn" | "signedOut";

const HOME = "/";

const APP_SCHEMES: ReadonlySet<string> = new Set(["nextshop:", "exp+nextshop:"]);

const WEB_SCHEMES: ReadonlySet<string> = new Set(["http:", "https:"]);

const HAS_SCHEME = /^[a-z][a-z\d+.-]*:/i;

const PATH_BASE = "https://nextshop.invalid";

const DEV_SERVER_SEGMENT = "--";

export const RUNNING_APP_LINK = { withAnchor: true, __internal__popToNavigator: true };

const PREFIX_ALIASES = [
  ["/c", "/browse"],
  ["/category", "/browse"],
] as const;

const EXACT_ALIASES: ReadonlyMap<string, string> = new Map([
  ["/products", "/browse"],
  ["/account/wishlist", "/saved"],
]);

function joinSegments(parts: readonly string[], dropDevSegment: boolean) {
  const segments = parts.flatMap((part) => part.split("/")).filter(Boolean);
  const visible = dropDevSegment && segments[0] === DEV_SERVER_SEGMENT ? segments.slice(1) : segments;
  return `/${visible.join("/")}`;
}

function parseUrl(value: string) {
  try {
    return HAS_SCHEME.test(value) ? new URL(value) : new URL(value.startsWith("/") ? value : `/${value}`, PATH_BASE);
  } catch {
    return undefined;
  }
}

function appPathname(url: URL) {
  if (APP_SCHEMES.has(url.protocol)) return joinSegments([url.host, url.pathname], false);
  if (WEB_SCHEMES.has(url.protocol)) return joinSegments([url.pathname], true);
  return undefined;
}

function locate(path: string): Location | undefined {
  const value = Linking.unwrapDevLaunchURL(path.trim()).trim();
  const url = value ? parseUrl(value) : undefined;
  const pathname = url && appPathname(url);
  return url && pathname !== undefined ? { pathname, search: url.search } : undefined;
}

export function rewriteWebPath(pathname: string) {
  const exact = EXACT_ALIASES.get(pathname);
  if (exact !== undefined) return exact;
  const alias = PREFIX_ALIASES.find(([from]) => pathname === from || pathname.startsWith(`${from}/`));
  return alias ? `${alias[1]}${pathname.slice(alias[0].length)}` : pathname;
}

const currentStatus = (): SettledStatus => (useSession.getState().status === "signedIn" ? "signedIn" : "signedOut");

function settledSession() {
  return new Promise<SettledStatus>((resolve) => {
    const timer = setTimeout(() => resolve(currentStatus()), SESSION_WAIT_MS);
    sessionReady()
      .then(resolve, () => resolve(currentStatus()))
      .finally(() => clearTimeout(timer));
  });
}

function openResetPasswordPage(search: string) {
  WebBrowser.openBrowserAsync(webPage(`${WEB_PAGES.resetPassword}${search}`)).catch(() => undefined);
}

function signedInRoute(route: string, search: string) {
  const target = isAuthRoute(route) ? safeNext(new URLSearchParams(search).get("next")) : route;
  return isCheckoutNext(target) ? CHECKOUT_ENTRY : target;
}

async function systemRoute({ path, initial }: SystemPathEvent): Promise<string | null> {
  const stay = initial ? HOME : null;
  try {
    const location = locate(path);
    if (!location) return stay;
    if (location.pathname === WEB_PAGES.resetPassword) {
      openResetPasswordPage(location.search);
      return stay;
    }
    const pathname = rewriteWebPath(location.pathname);
    const route = `${pathname}${location.search}`;
    if ((await settledSession()) === "signedIn") return signedInRoute(route, location.search);
    return isProtectedPath(pathname) ? `/login?next=${encodeURIComponent(route)}` : route;
  } catch {
    return stay;
  }
}

export async function redirectSystemPath(event: SystemPathEvent): Promise<string | null> {
  const route = await systemRoute(event);
  if (event.initial || route === null) return route;
  try {
    router.navigate(route as Href, RUNNING_APP_LINK);
    return null;
  } catch {
    return route;
  }
}
