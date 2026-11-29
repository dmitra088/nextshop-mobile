import { View, type StyleProp, type ViewStyle } from "react-native";

import type { Order } from "@/domain/types";
import { fmtDate, money } from "@/lib/format";
import { useTheme } from "@/theme/use-theme";

import { Text } from "./text";

type OrderMetaStripProps = {
  order: Pick<Order, "id" | "placedAt" | "total">;
  accessible?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function OrderMetaStrip({ order, accessible = true, style }: OrderMetaStripProps) {
  const theme = useTheme();
  const placed = fmtDate(order.placedAt);
  const total = money(order.total);
  const facts = [
    { key: "Order", value: order.id },
    { key: "Placed", value: placed },
    { key: "Total", value: total },
  ];

  return (
    <View
      accessible={accessible}
      accessibilityLabel={accessible ? `Order ${order.id}, placed ${placed}, total ${total}` : undefined}
      style={[
        {
          flexDirection: "row",
          gap: theme.space[2.5],
          paddingVertical: theme.space[2.5],
          paddingHorizontal: theme.space[3.5],
          backgroundColor: theme.c.canvas,
          borderBottomWidth: 1,
          borderBottomColor: theme.c.line1,
        },
        style,
      ]}
    >
      {facts.map((fact) => (
        <View key={fact.key} style={{ flex: 1, minWidth: 0, gap: theme.space[1] }}>
          <Text variant="overline" color="subtle" style={{ fontSize: 10, lineHeight: 12, letterSpacing: 1.2 }}>
            {fact.key}
          </Text>
          <Text font="medium" numberOfLines={1} style={{ fontSize: 13, lineHeight: 17 }}>
            {fact.value}
          </Text>
        </View>
      ))}
    </View>
  );
}
