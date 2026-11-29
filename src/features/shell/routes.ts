export const TAB_TITLES = {
  index: "Home",
  browse: "Browse",
  saved: "Saved",
  cart: "Cart",
  account: "Account",
} as const;

const TAB_TITLE_BY_ROUTE: ReadonlyMap<string, string> = new Map(Object.entries(TAB_TITLES));

export const tabTitle = (routeName: string | undefined) =>
  (routeName === undefined ? undefined : TAB_TITLE_BY_ROUTE.get(routeName)) ?? TAB_TITLES.index;
