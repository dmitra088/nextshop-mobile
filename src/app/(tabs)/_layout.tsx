import { Tabs } from "expo-router/js-tabs";

import { TabBar } from "@/components/tab-bar";
import { TAB_TITLES } from "@/features/shell/routes";
import { selectCartCount, useCart } from "@/store/cart";
import { selectSavedCount, useSaved } from "@/store/saved";
import { useTheme } from "@/theme/use-theme";

export default function TabsLayout() {
  const { c } = useTheme();
  const savedCount = useSaved(selectSavedCount);
  const cartUnits = useCart(selectCartCount);

  return (
    <Tabs
      backBehavior="none"
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: c.card } }}
      tabBar={(props) => <TabBar {...props} badges={{ saved: savedCount, cart: cartUnits }} />}
    >
      <Tabs.Screen name="index" options={{ title: TAB_TITLES.index, tabBarButtonTestID: "tab-index" }} />
      <Tabs.Screen name="browse" options={{ title: TAB_TITLES.browse, tabBarButtonTestID: "tab-browse" }} />
      <Tabs.Screen name="saved" options={{ title: TAB_TITLES.saved, tabBarButtonTestID: "tab-saved" }} />
      <Tabs.Screen name="cart" options={{ title: TAB_TITLES.cart, tabBarButtonTestID: "tab-cart" }} />
      <Tabs.Screen name="account" options={{ title: TAB_TITLES.account, tabBarButtonTestID: "tab-account" }} />
    </Tabs>
  );
}
