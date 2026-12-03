import CircleCheck from "lucide-react-native/icons/circle-check";
import { View } from "react-native";

import { Button } from "@/components/button";
import { Icon } from "@/components/icon";
import { OrderItemRow } from "@/components/order-item-row";
import { Text } from "@/components/text";
import { lineKey } from "@/domain/cart";
import { itemCount, itemMetaEach, statusLabel } from "@/domain/orders";
import type { Order, Product } from "@/domain/types";
import { productIdsOf, useProductLookup, type ProductLookup } from "@/features/orders/use-product-lookup";
import { useOpenRoute } from "@/hooks/use-open-route";
import { money, roundMoney } from "@/lib/format";
import type { NextRoute } from "@/lib/next";
import { useTheme } from "@/theme/use-theme";

function categoryRoute(product: Product | undefined): NextRoute {
  const slugs = product?.path.slice(0, 2) ?? [];
  return slugs.length > 0 ? `/browse/${slugs.join("/")}` : "/browse";
}

type OrderItemsCardProps = { order: Order; products: ProductLookup | undefined };

function OrderItemsCard({ order, products }: OrderItemsCardProps) {
  const theme = useTheme();
  return (
    <View
      style={{
        gap: theme.space[3],
        padding: theme.space[4],
        borderWidth: 1,
        borderColor: theme.c.line2,
        borderRadius: theme.radius.card,
      }}
    >
      <Text variant="overline" color="subtle" accessibilityRole="header">
        {`Items · ${itemCount(order)}`}
      </Text>
      {order.items.map((item) => (
        <OrderItemRow
          key={lineKey(item)}
          name={item.name}
          meta={itemMetaEach(item)}
          total={roundMoney(item.price * item.qty)}
          imageUrl={products?.get(item.productId)?.imageUrl}
          thumb={52}
        />
      ))}
      <View
        accessible
        accessibilityLabel={`Total, ${money(order.total)}`}
        style={{
          flexDirection: "row",
          alignItems: "baseline",
          paddingTop: theme.space[3],
          borderTopWidth: 1,
          borderTopColor: theme.c.line3,
        }}
      >
        <Text font="semibold" style={{ flex: 1, fontSize: 15, lineHeight: 20 }}>
          Total
        </Text>
        <Text font="semibold" style={{ fontSize: 19, lineHeight: 24, letterSpacing: -0.38 }}>
          {money(order.total)}
        </Text>
      </View>
    </View>
  );
}

export function OrderConfirmation({ order }: { order: Order }) {
  const theme = useTheme();
  const openRoute = useOpenRoute();
  const products = useProductLookup(productIdsOf(order.items));
  const firstProduct = products?.get(order.items[0]?.productId ?? "");

  return (
    <View style={{ gap: 22 }}>
      <View style={{ gap: theme.space[2] }}>
        <Icon icon={CircleCheck} size={44} color="success" style={{ marginBottom: theme.space[2] }} />
        <Text variant="display" accessibilityRole="header">
          Order confirmed
        </Text>
        <Text font="medium" style={{ fontSize: 17, lineHeight: 24 }}>
          {`Thank you — order ${order.id} is placed.`}
        </Text>
        <Text variant="callout" color="muted" style={{ lineHeight: 21 }}>
          {`A confirmation is on its way to ${order.email}. ${statusLabel(order)}.`}
        </Text>
      </View>
      <View style={{ gap: theme.space[2.5] }}>
        <Button label="Track this order" onPress={() => openRoute(`/account/orders/${order.id}`)} />
        <Button label="Continue shopping" variant="secondary" onPress={() => openRoute(categoryRoute(firstProduct))} />
      </View>
      <OrderItemsCard order={order} products={products} />
    </View>
  );
}
