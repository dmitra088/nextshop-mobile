import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { FlatList, View } from "react-native";

import { Button } from "@/components/button";
import { ErrorState } from "@/components/error-state";
import { FactRows } from "@/components/fact-rows";
import { RowGap } from "@/components/list-gaps";
import { LoadingState } from "@/components/loading-state";
import { OrderItemRow } from "@/components/order-item-row";
import { OrderProgress } from "@/components/order-progress";
import { Screen } from "@/components/screen";
import { Text } from "@/components/text";
import { Totals } from "@/components/totals";
import { useOrder } from "@/data/queries/orders";
import { lineKey } from "@/domain/cart";
import { formatAddress } from "@/domain/checkout";
import { itemCount, itemMetaEach, normalizeOrderId, statusLabel, statusTone } from "@/domain/orders";
import type { Order } from "@/domain/types";
import { fmtDate, money, roundMoney } from "@/lib/format";
import { firstParam } from "@/lib/params";
import { useTheme } from "@/theme/use-theme";

import { OrderNotFound } from "./order-not-found";
import { useBuyAgain } from "./use-buy-again";
import { productIdsOf, useProductLookup } from "./use-product-lookup";

const SECTION_GAP = 18;

function OrderSummary({ order }: { order: Order }) {
  const theme = useTheme();

  return (
    <View style={{ gap: SECTION_GAP, marginBottom: theme.space[2.5] }}>
      <View style={{ gap: theme.space[3.5] }}>
        <View style={{ gap: theme.space[1] }}>
          <Text
            font="semibold"
            color={statusTone(order.status)}
            accessibilityRole="header"
            style={{ fontSize: 17, lineHeight: 22 }}
          >
            {statusLabel(order)}
          </Text>
          <Text color="muted" style={{ fontSize: 13, lineHeight: 18 }}>
            {`Placed ${fmtDate(order.placedAt)} · Total ${money(order.total)}`}
          </Text>
        </View>
        <OrderProgress order={order} />
      </View>
      <Text variant="overline" color="subtle" accessibilityRole="header">
        {`Items · ${itemCount(order)}`}
      </Text>
    </View>
  );
}

type OrderFooterProps = { order: Order; onBuyAgain: () => void; onStartReturn: () => void };

function OrderFooter({ order, onBuyAgain, onStartReturn }: OrderFooterProps) {
  const theme = useTheme();
  const { shipTo } = order;

  return (
    <View style={{ gap: SECTION_GAP, marginTop: SECTION_GAP }}>
      <FactRows
        rows={[
          { label: "Ship to", value: shipTo.name, sub: `${formatAddress(shipTo)}, ${shipTo.phone}` },
          { label: "Payment", value: order.payment },
        ]}
      />
      <Totals subtotal={order.subtotal} tax={order.tax} total={order.total} />
      <View style={{ gap: theme.space[2.5] }}>
        <Button
          variant="secondary"
          label="Buy again"
          accessibilityHint="Adds every item in this order to your cart"
          onPress={onBuyAgain}
        />
        {order.status === "delivered" ? (
          <Button variant="secondary" label="Start a return" onPress={onStartReturn} />
        ) : null}
      </View>
    </View>
  );
}

export function OrderDetailScreen() {
  const theme = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const id = normalizeOrderId(firstParam(params.id) ?? "");
  const query = useOrder(id);
  const order = query.data ?? undefined;
  const products = useProductLookup(order ? productIdsOf(order.items) : []);
  const buyAgain = useBuyAgain(products);

  const placeholder = query.isPending ? (
    <LoadingState label="Loading order" />
  ) : query.isError ? (
    <ErrorState message={query.error.message} retrying={query.isRefetching} onRetry={() => query.refetch()} />
  ) : (
    <OrderNotFound onShowOrders={() => router.dismissTo("/account/orders")} />
  );

  return (
    <Screen edges={[]} testID="screen-E3">
      {order ? <Stack.Screen options={{ title: `Order ${order.id}` }} /> : null}
      <FlatList
        data={order?.items ?? []}
        extraData={products}
        keyExtractor={lineKey}
        renderItem={({ item }) => (
          <OrderItemRow
            name={item.name}
            meta={itemMetaEach(item)}
            total={roundMoney(item.price * item.qty)}
            thumb={56}
            imageUrl={products?.get(item.productId)?.imageUrl}
          />
        )}
        ItemSeparatorComponent={RowGap}
        ListHeaderComponent={order ? <OrderSummary order={order} /> : undefined}
        ListFooterComponent={
          order ? (
            <OrderFooter
              order={order}
              onBuyAgain={() => buyAgain(order)}
              onStartReturn={() => router.push({ pathname: "/account/returns/new", params: { order: order.id } })}
            />
          ) : undefined
        }
        ListEmptyComponent={order ? undefined : placeholder}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{
          flexGrow: 1,
          paddingTop: theme.space[4],
          paddingHorizontal: theme.size.screenX,
          paddingBottom: theme.space[8],
        }}
      />
    </Screen>
  );
}
