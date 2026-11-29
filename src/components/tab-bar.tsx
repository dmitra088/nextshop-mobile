import type { BottomTabBarProps } from "expo-router/js-tabs";
import type { LucideIcon } from "lucide-react-native";
import Circle from "lucide-react-native/icons/circle";
import Heart from "lucide-react-native/icons/heart";
import House from "lucide-react-native/icons/house";
import LayoutGrid from "lucide-react-native/icons/layout-grid";
import ShoppingBag from "lucide-react-native/icons/shopping-bag";
import User from "lucide-react-native/icons/user";
import { Pressable, View } from "react-native";

import { useTheme } from "@/theme/use-theme";

import { countLabel } from "./accessibility-labels";
import { CountBadge } from "./count-badge";
import { Icon } from "./icon";
import { Text } from "./text";

export type TabBarProps = BottomTabBarProps & { badges?: Record<string, number> };

type TabItem = { icon: LucideIcon; label: string };

const TAB_ITEMS: Record<string, TabItem> = {
  index: { icon: House, label: "Home" },
  browse: { icon: LayoutGrid, label: "Browse" },
  saved: { icon: Heart, label: "Saved" },
  cart: { icon: ShoppingBag, label: "Cart" },
  account: { icon: User, label: "Account" },
};

export function TabBar({ state, descriptors, emitter, navigateToTab, insets, badges }: TabBarProps) {
  const theme = useTheme();
  const { c } = theme;

  return (
    <View
      accessibilityRole="tablist"
      style={{
        backgroundColor: c.card,
        borderTopWidth: 1,
        borderTopColor: c.line2,
        paddingBottom: insets.bottom,
        paddingLeft: insets.left,
        paddingRight: insets.right,
      }}
    >
      <View style={{ height: theme.size.tabBar, flexDirection: "row" }}>
        {state.routes.map((route, index) => {
          const focused = index === state.index;
          const options = descriptors[route.key]?.options;
          const item = TAB_ITEMS[route.name] ?? { icon: Circle, label: options?.title ?? route.name };
          const badge = badges?.[route.name] ?? 0;
          const tint = focused ? "ink" : "subtle";

          const onPress = () => {
            const event = emitter.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
            if (!focused && !event.defaultPrevented) navigateToTab(route.key);
          };

          const onLongPress = () => {
            emitter.emit({ type: "tabLongPress", target: route.key });
          };

          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityLabel={countLabel(item.label, badge)}
              accessibilityState={{ selected: focused }}
              onPress={onPress}
              onLongPress={onLongPress}
              testID={options?.tabBarButtonTestID}
              style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 3 }}
            >
              <View>
                <Icon icon={item.icon} size={theme.size.tabIcon} color={tint} />
                <CountBadge count={badge} style={{ position: "absolute", top: -5, left: 14 }} />
              </View>
              <Text
                variant="tab"
                color={tint}
                font={focused ? "semibold" : "medium"}
                maxFontSizeMultiplier={1.3}
                numberOfLines={1}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
