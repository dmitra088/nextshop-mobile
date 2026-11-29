import { useRouter, useSegments, type Href } from "expo-router";

import { isTabPath, type NextRoute } from "@/lib/next";

export function useOpenRoute() {
  const router = useRouter();
  const inTabs = useSegments()[0] === "(tabs)";

  return (route: NextRoute) => {
    const href = route as Href;
    if (!isTabPath(route)) router.push(href);
    else if (inTabs) router.navigate(href, { withAnchor: true });
    else router.dismissTo(href, { withAnchor: true });
  };
}
