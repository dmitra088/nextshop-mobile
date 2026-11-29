import { useRouter, type Href } from "expo-router";

import type { NextRoute } from "@/lib/next";
import { selectIsSignedIn, useSession } from "@/store/session";

import { useOpenRoute } from "./use-open-route";

export const signInHref = (next: NextRoute): Href => ({ pathname: "/login", params: { next } });

export function useRequireAccount() {
  const router = useRouter();
  const openRoute = useOpenRoute();
  const isSignedIn = useSession(selectIsSignedIn);
  return (next: NextRoute) => {
    if (isSignedIn) openRoute(next);
    else router.push(signInHref(next));
  };
}
