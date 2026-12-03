import { View } from "react-native";

import { OrderItemRow } from "@/components/order-item-row";
import { OrderProgress } from "@/components/order-progress";
import { Text } from "@/components/text";
import { useProduct } from "@/data/queries/catalog";
import { firstItemMeta, statusLabel, statusTone } from "@/domain/orders";
import type { Order, OrderItem } from "@/domain/types";
import { fmtDate } from "@/lib/format";
import { useTheme } from "@/theme/use-theme";

function TrackedItem({ item, meta }: { item: OrderItem; meta: string }) {
  const theme = useTheme();
  const product = useProduct(item.productId);

  return (
    <View style={{ paddingTop: theme.space[3], borderTopWidth: 1, borderTopColor: theme.c.line1 }}>
      <OrderItemRow name={item.name} meta={meta} thumb={theme.size.thumbS} imageUrl={product.data?.imageUrl} />
    </View>
  );
}

export function TrackResult({ order }: { order: Order }) {
  const theme = useTheme();
  const first = order.items[0];

  return (
    <View
      testID="track-result"
      style={{
        gap: theme.space[3.5],
        padding: theme.space[4],
        borderWidth: 1,
        borderColor: theme.c.line2,
        borderRadius: theme.radius.card,
      }}
    >
      <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "baseline", columnGap: theme.space[2.5] }}>
        <Text variant="headline" accessibilityRole="header">
          {`Order ${order.id}`}
        </Text>
        <Text variant="footnote" color="muted" style={{ marginLeft: "auto" }}>
          {`Placed ${fmtDate(order.placedAt)}`}
        </Text>
      </View>
      <Text font="semibold" color={statusTone(order.status)} style={{ fontSize: 14, lineHeight: 20 }}>
        {statusLabel(order)}
      </Text>
      <OrderProgress order={order} />
      {first ? <TrackedItem item={first} meta={firstItemMeta(order)} /> : null}
    </View>
  );
}
