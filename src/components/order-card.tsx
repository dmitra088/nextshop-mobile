import type { ReactNode } from "react";
import { Pressable, View, type StyleProp, type ViewStyle } from "react-native";

import { statusLabel, statusTone } from "@/domain/orders";
import type { Order } from "@/domain/types";
import { fmtDate, money, shortName } from "@/lib/format";
import { useTheme } from "@/theme/use-theme";

import { OrderItemRow } from "./order-item-row";
import { OrderMetaStrip } from "./order-meta-strip";
import { Text } from "./text";

type OrderCardProps = {
  order: Order;
  variant?: "full" | "compact";
  onPress: () => void;
  actions?: ReactNode;
  imageUrl?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

function firstItemMeta(order: Order) {
  const [first, ...rest] = order.items;
  if (!first) return "";
  const more = rest.length > 0 ? `+${rest.length} more ${rest.length === 1 ? "item" : "items"}` : undefined;
  return [first.colour, `Qty ${first.qty}`, money(first.price), more].filter(Boolean).join(" · ");
}

export function OrderCard({ order, variant = "full", onPress, actions, imageUrl, style, testID }: OrderCardProps) {
  const theme = useTheme();
  const first = order.items[0];
  const name = first ? shortName(first.name) : "";
  const meta = firstItemMeta(order);
  const status = statusLabel(order);
  const tone = statusTone(order.status);
  const card: ViewStyle = {
    borderWidth: 1,
    borderColor: theme.c.line2,
    borderRadius: theme.radius.card,
    overflow: "hidden",
  };

  if (variant === "compact") {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={[
          `Order ${order.id}`,
          `placed ${fmtDate(order.placedAt)}`,
          `total ${money(order.total)}`,
          status,
          name,
          meta,
        ]
          .filter(Boolean)
          .join(", ")}
        onPress={onPress}
        testID={testID}
        style={({ pressed }) => [card, pressed && { opacity: 0.85 }, style]}
      >
        <OrderMetaStrip order={order} accessible={false} />
        <View style={{ gap: theme.space[1], paddingVertical: theme.space[3], paddingHorizontal: theme.space[3.5] }}>
          <Text font="semibold" color={tone} style={{ fontSize: 14, lineHeight: 20 }}>
            {status}
          </Text>
          <Text font="medium" numberOfLines={1} style={{ fontSize: 14, lineHeight: 19 }}>
            {name}
          </Text>
          <Text variant="footnote" color="muted">
            {meta}
          </Text>
        </View>
      </Pressable>
    );
  }

  return (
    <View testID={testID} style={[card, style]}>
      <OrderMetaStrip order={order} />
      <View style={{ gap: theme.space[2.5], padding: theme.space[3.5] }}>
        <Text font="semibold" color={tone} style={{ fontSize: 14, lineHeight: 20 }}>
          {status}
        </Text>
        <OrderItemRow
          name={name}
          meta={meta}
          thumb={56}
          imageUrl={imageUrl}
          onPress={onPress}
          accessibilityLabel={`View order ${order.id}, ${name}, ${meta}`}
        />
        {actions ? (
          <View style={{ flexDirection: "row", gap: theme.space[2.5], marginTop: theme.space[0.5] }}>{actions}</View>
        ) : null}
      </View>
    </View>
  );
}
